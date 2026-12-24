import { createServerFn } from "@tanstack/react-start";
import { serverApiFetch } from "./client.server";

export const submitQuoteFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      name: string;
      company?: string;
      email: string;
      phone: string;
      category?: string;
      quantity?: number;
      notes?: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    return serverApiFetch<{ item: Record<string, unknown> }>("/api/v1/store/quotes", {
      method: "POST",
      body: data,
    });
  });

export const submitContactFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { name: string; email: string; phone?: string; subject?: string; message: string }) => data,
  )
  .handler(async ({ data }) => {
    return serverApiFetch<{ item: Record<string, unknown> }>("/api/v1/store/contact", {
      method: "POST",
      body: data,
    });
  });

export const getProductReviewsFn = createServerFn({ method: "GET" })
  .inputValidator((productId: string) => productId)
  .handler(async ({ data: productId }) => {
    return serverApiFetch<{
      items: Record<string, unknown>[];
      total: number;
      avgRating: number;
      distribution: Record<number, number>;
    }>(`/api/v1/store/reviews/${encodeURIComponent(productId)}`);
  });

export const submitReviewFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { productId: string; orderId: string; rating: number; title: string; comment: string }) => data,
  )
  .handler(async ({ data }) => {
    return serverApiFetch<{ item: Record<string, unknown> }>("/api/v1/store/reviews", {
      method: "POST",
      body: data,
    });
  });
