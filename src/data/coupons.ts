export type Coupon = {
  code: string;
  type: "flat" | "percent";
  value: number;
  maxDiscount?: number;
  minOrder: number;
  minQty?: number;
  firstOrderOnly?: boolean;
  desc: string;
  expiry: string; // ISO date
  active: boolean;
};

export const coupons: Coupon[] = [];

export const activeCoupons = (now = new Date()) =>
  coupons.filter((c) => c.active && new Date(c.expiry + "T23:59:59") >= now);
