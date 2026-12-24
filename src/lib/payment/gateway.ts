export type PaymentMode = "cod" | "invoice" | "upi" | "card" | "net" | "wallet";

export interface PaymentIntentResult {
  status: "pending";
  reference?: string;
  message: string;
}

export interface PaymentGateway {
  initiate(mode: PaymentMode, amount: number): Promise<PaymentIntentResult>;
}

/**
 * Placeholder payment gateway until a real provider (e.g. Razorpay) is integrated.
 * Never marks online payments as paid client-side.
 */
export const pendingPaymentGateway: PaymentGateway = {
  async initiate(mode: PaymentMode) {
    if (mode === "cod" || mode === "invoice") {
      return { status: "pending", message: "Order placed. Payment will be collected on delivery/invoice." };
    }
    return {
      status: "pending",
      message: "Order placed with pending payment. Gateway integration is pending.",
    };
  },
};
