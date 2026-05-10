function trimOrigin(raw: string | undefined): string | undefined {
  const t = raw?.trim();
  if (!t) return undefined;
  const s = t.replace(/\/+$/, "");
  return s || undefined;
}

export function getApiOrigin(): string | undefined {
  return trimOrigin(import.meta.env.VITE_API_URL);
}

export function getSocketOrigin(): string {
  const fromSocketEnv = trimOrigin(import.meta.env.VITE_SOCKET_URL);
  if (fromSocketEnv) return fromSocketEnv;

  const api = getApiOrigin();
  if (api) return api;

  if (import.meta.env.DEV && typeof window !== "undefined") {
    const { hostname } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `http://${hostname}:3000`;
    }
  }

  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return "";
}
