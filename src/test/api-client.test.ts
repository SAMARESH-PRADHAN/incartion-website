import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { serverApiFetch } from "@/lib/api/client.server";
import { ApiError } from "@/lib/api/types";

describe("serverApiFetch", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("parses JSON response on 200 OK", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, items: [1, 2] }),
    } as Response);

    const data = await serverApiFetch<{ ok: boolean; items: number[] }>("/api/v1/store/test");
    expect(data).toEqual({ ok: true, items: [1, 2] });
  });

  it("throws ApiError with backend error payload on non-2xx", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({
        error: { code: "NOT_FOUND", message: "Product not found" },
      }),
    } as Response);

    await expect(serverApiFetch("/api/v1/store/missing")).rejects.toThrowError(ApiError);
    await expect(serverApiFetch("/api/v1/store/missing")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Product not found",
    });
  });
});
