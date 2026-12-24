import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { getServerEnv } from "@/lib/env.server";
import { ApiError, type ApiErrorPayload } from "./types";

export interface ServerFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  timeoutMs?: number;
}

/**
 * Server-side HTTP client for calling the shared Express backend.
 * Forwards incoming browser cookies and relays Set-Cookie headers back.
 */
export async function serverApiFetch<T>(path: string, options: ServerFetchOptions = {}): Promise<T> {
  const { apiBaseUrl, apiTimeoutMs } = getServerEnv();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${apiBaseUrl}${normalizedPath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? apiTimeoutMs);

  const headers = new Headers(options.headers);
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const incomingCookie = getRequestHeader("cookie");
    if (incomingCookie && !headers.has("cookie")) {
      headers.set("cookie", incomingCookie);
    }
  } catch {
    // Outside request context (e.g. unit tests)
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal ?? controller.signal,
    });

    try {
      const setCookie = res.headers.get("set-cookie");
      if (setCookie) {
        setResponseHeader("set-cookie", setCookie);
      }
    } catch {
      // Outside request context
    }

    if (!res.ok) {
      let payload: ApiErrorPayload = {
        code: "API_ERROR",
        message: `Request failed with status ${res.status}`,
      };
      try {
        const json = (await res.json()) as { error?: ApiErrorPayload };
        if (json?.error?.message) {
          payload = json.error;
        }
      } catch {
        // Non-JSON error body
      }
      throw new ApiError(res.status, payload);
    }

    if (res.status === 204) {
      return undefined as T;
    }

    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}
