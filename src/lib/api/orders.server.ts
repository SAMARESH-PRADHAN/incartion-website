import { createServerFn } from "@tanstack/react-start";
import { serverApiFetch } from "./client.server";

export const presignArtworkFn = createServerFn({ method: "POST" })
  .inputValidator((data: { contentType: string; sizeBytes: number; fileName: string }) => data)
  .handler(async ({ data }) => {
    return serverApiFetch<{ uploadUrl: string; objectKey: string }>(
      "/api/v1/store/orders/artwork/presign",
      {
        method: "POST",
        body: data,
      },
    );
  });

export const createOrderFn = createServerFn({ method: "POST" })
  .inputValidator((data: Record<string, unknown>) => data)
  .handler(async ({ data }) => {
    return serverApiFetch<{ item: Record<string, unknown>; idempotent?: boolean }>(
      "/api/v1/store/orders",
      {
        method: "POST",
        body: data,
      },
    );
  });

export const getOrdersFn = createServerFn({ method: "GET" }).handler(async () => {
  return serverApiFetch<{ items: Record<string, unknown>[] }>("/api/v1/store/orders");
});

export const getOrderFn = createServerFn({ method: "GET" })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    return serverApiFetch<{
      item: Record<string, unknown>;
      items: Record<string, unknown>[];
      history: Record<string, unknown>[];
    }>(`/api/v1/store/orders/${encodeURIComponent(id)}`);
  });

export const cancelOrderFn = createServerFn({ method: "POST" })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    return serverApiFetch<{ ok: boolean; status: string }>(
      `/api/v1/store/orders/${encodeURIComponent(id)}/cancel`,
      {
        method: "POST",
      },
    );
  });

export const createRazorpayOrderFn = createServerFn({ method: "POST" })
  .inputValidator((amount: number) => amount)
  .handler(async ({ data: amount }) => {
    return serverApiFetch<{ razorpayOrderId: string; amount: number; currency: string; keyId: string }>(
      "/api/v1/store/orders/razorpay/order",
      { method: "POST", body: { amount } },
    );
  });

export const verifyRazorpayPaymentFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      orderId: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    return serverApiFetch<{ ok: boolean; paymentId: string }>(
      "/api/v1/store/orders/razorpay/verify",
      {
        method: "POST",
        body: data,
      },
    );
  });

  export const payRestOrderFn = createServerFn({ method: "POST" })
  .inputValidator((data: { orderId: string; razorpayPaymentId: string }) => data)
  .handler(async ({ data }) => {
    return serverApiFetch<{ ok: boolean }>(`/api/v1/store/orders/${encodeURIComponent(data.orderId)}/pay-rest`, {
      method: "POST",
      body: { razorpayPaymentId: data.razorpayPaymentId },
    });
  });