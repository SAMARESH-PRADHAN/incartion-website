/**
 * Server-only environment configuration.
 * Never import this file in client-only modules or expose secrets via VITE_*.
 */

export interface ServerEnv {
  apiBaseUrl: string;
  apiTimeoutMs: number;
}

export function getServerEnv(): ServerEnv {
  const apiBaseUrl = (process.env.API_BASE_URL ?? "http://localhost:3001").replace(/\/+$/, "");
  const rawTimeout = Number(process.env.API_TIMEOUT_MS ?? "10000");
  const apiTimeoutMs = Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : 10000;

  return {
    apiBaseUrl,
    apiTimeoutMs,
  };
}
