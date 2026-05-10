import axios from "axios";
import { getApiOrigin } from "./config.ts";

/** Must match wherever login/signup persist the JWT (Phase 4e). */
export const TOKEN_STORAGE_KEY = "jamoveo_token";

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null): void {
  if (!token) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return;
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

/** Best-effort message from axios/API-shaped errors. */
export function apiErrorMessage(err: unknown, fallback = "Request failed"): string {
  if (err && typeof err === "object" && "response" in err) {
    const ax = err as { response?: { data?: { error?: string } } };
    const msg = ax.response?.data?.error;
    if (typeof msg === "string") return msg;
  }
  return err instanceof Error ? err.message : fallback;
}

const api = axios.create({
  baseURL: getApiOrigin(),
  headers: {
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
