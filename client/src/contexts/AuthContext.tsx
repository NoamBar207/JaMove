/* eslint-disable react-refresh/only-export-components -- Provider + hook */
import axios from "axios";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import api from "../lib/api.ts";
import { getAuthToken, setAuthToken } from "../lib/api.ts";
import type {
  AuthTokenResponse,
  MeResponse,
  SafeUser,
  SignupPayload,
} from "../types/user.ts";

function apiError(err: unknown): string {
  if (!axios.isAxiosError(err)) {
    return err instanceof Error ? err.message : "Something went wrong";
  }
  const body = err.response?.data as { error?: string } | undefined;
  return body?.error ?? err.response?.statusText ?? err.message ?? "Request failed";
}

type AuthContextValue = {
  user: SafeUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  signup: (payload: SignupPayload) => Promise<void>;
  signupAdmin: (
    username: string,
    password: string,
    adminRegisterSecret: string,
    instrument?: string
  ) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [loading, setLoading] = useState(true);

  function saveSession(data: AuthTokenResponse) {
    setAuthToken(data.token);
    setUser(data.user);
  }

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      queueMicrotask(() => setLoading(false));
      return;
    }

    void (async () => {
      try {
        const { data } = await api.get<MeResponse>("/api/auth/me");
        setUser(data.user);
      } catch {
        setAuthToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function login(username: string, password: string) {
    try {
      const { data } = await api.post<AuthTokenResponse>("/api/auth/login", {
        username,
        password,
      });
      saveSession(data);
    } catch (e) {
      throw new Error(apiError(e), { cause: e });
    }
  }

  async function signup(payload: SignupPayload) {
    const base = { username: payload.username, password: payload.password };
    const body =
      payload.role === "player"
        ? { ...base, role: "player" as const, instrument: payload.instrument }
        : { ...base, role: "singer" as const };

    try {
      const { data } = await api.post<AuthTokenResponse>(
        "/api/auth/signup",
        body
      );
      saveSession(data);
    } catch (e) {
      throw new Error(apiError(e), { cause: e });
    }
  }

  async function signupAdmin(
    username: string,
    password: string,
    adminRegisterSecret: string,
    instrument?: string
  ) {
    try {
      const { data } = await api.post<AuthTokenResponse>(
        "/api/auth/signup/admin",
        {
          username,
          password,
          ...(instrument ? { instrument } : {}),
          adminRegisterSecret,
        },
        { headers: { "x-admin-register-secret": adminRegisterSecret } }
      );
      saveSession(data);
    } catch (e) {
      throw new Error(apiError(e), { cause: e });
    }
  }

  function logout() {
    setAuthToken(null);
    setUser(null);
  }

  const value: AuthContextValue = {
    user,
    loading,
    login,
    signup,
    signupAdmin,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
