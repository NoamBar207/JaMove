/* eslint-disable react-refresh/only-export-components -- Provider + hook */
import { io, type Socket } from "socket.io-client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext.tsx";
import api from "../lib/api.ts";
import { getAuthToken } from "../lib/api.ts";
import { getSocketOrigin } from "../lib/config.ts";
import {
  normalizeRehearsalStatePayload,
  type RehearsalStateHttpResponse,
  type RehearsalStatePayload,
} from "../types/rehearsal.ts";

type RehearsalSocketContextValue = {
  rehearsalState: RehearsalStatePayload | null;
  socketConnected: boolean;
  /** No-op until the socket is created; admin-only events are enforced server-side. */
  emitAdminSearch: (query: string) => void;
  emitAdminSelectSong: (songId: string) => void;
  emitAdminQuit: () => void;
  emitAdminToggleAutoScroll: (on: boolean) => void;
};

const RehearsalSocketContext = createContext<RehearsalSocketContextValue | null>(
  null
);

export function RehearsalSocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const [rehearsalState, setRehearsalState] =
    useState<RehearsalStatePayload | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const emitAdminSearch = useCallback((query: string) => {
    socketRef.current?.emit("admin:search", { query });
  }, []);

  const emitAdminSelectSong = useCallback((songId: string) => {
    socketRef.current?.emit("admin:selectSong", { songId });
  }, []);

  const emitAdminQuit = useCallback(() => {
    socketRef.current?.emit("admin:quit");
  }, []);

  const emitAdminToggleAutoScroll = useCallback((on: boolean) => {
    socketRef.current?.emit("admin:toggleAutoScroll", { on });
  }, []);

  useEffect(() => {
    if (!user) {
      queueMicrotask(() => {
        setRehearsalState(null);
        setSocketConnected(false);
      });
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    let cancelled = false;

    void (async () => {
      try {
        const { data } = await api.get<RehearsalStateHttpResponse>(
          "/api/rehearsal/state"
        );
        if (!cancelled)
          setRehearsalState(normalizeRehearsalStatePayload(data.state));
      } catch {
        if (!cancelled) setRehearsalState(null);
      }
    })();

    const socket = io(getSocketOrigin(), {
      auth: { token },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    function onConnect() {
      if (!cancelled) setSocketConnected(true);
    }
    function onDisconnect() {
      if (!cancelled) setSocketConnected(false);
    }
    function onStateUpdate(payload: RehearsalStatePayload) {
      if (!cancelled) setRehearsalState(normalizeRehearsalStatePayload(payload));
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("state:update", onStateUpdate);

    return () => {
      cancelled = true;
      socketRef.current = null;
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("state:update", onStateUpdate);
      socket.disconnect();
      setSocketConnected(false);
    };
  }, [user]);

  const value = useMemo(
    () => ({
      rehearsalState,
      socketConnected,
      emitAdminSearch,
      emitAdminSelectSong,
      emitAdminQuit,
      emitAdminToggleAutoScroll,
    }),
    [
      rehearsalState,
      socketConnected,
      emitAdminSearch,
      emitAdminSelectSong,
      emitAdminQuit,
      emitAdminToggleAutoScroll,
    ]
  );

  return (
    <RehearsalSocketContext.Provider value={value}>
      {children}
    </RehearsalSocketContext.Provider>
  );
}

export function useRehearsalSocket(): RehearsalSocketContextValue {
  const ctx = useContext(RehearsalSocketContext);
  if (!ctx) {
    throw new Error("useRehearsalSocket must be used within RehearsalSocketProvider");
  }
  return ctx;
}
