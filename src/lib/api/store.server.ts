import { createServerFn } from "@tanstack/react-start";
import { serverApiFetch } from "./client.server";
import type { PaginatedResponse } from "./types";

export interface StoreSubcategory {
  id: string;
  name: string;
}

export interface StoreCategory {
  id: string;
  name: string;
  shortName: string;
  subcategories: StoreSubcategory[];
}

export interface StoreSettingsData {
  storeName: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  lowStockAlert: number;
}

export interface StorePrintType {
  id: string;
  group: string;
  label: string;
  unitPrice: number;
}

export interface StoreConfigResponse {
  categories: StoreCategory[];
  storeSettings: StoreSettingsData;
  printSettings: {
    categoryId: string;
    subcategoryId: string;
    printTypes: StorePrintType[];
  }[];
  discountConfigs: {
    categoryId: string;
    subcategoryId: string;
    tiers: { minQty: number; discountPercent: number }[];
  }[];
}

export interface StoreProduct {
  id: string;
  kind: "standard" | "exclusive";
  code: string;
  slug: string;
  name: string;
  category: string;
  subCategory: string;
  material: string;
  price: number;
  mrp: number;
  discountPercent: number;
  rating: number;
  ratingCount: number;
  images: string[];
  description: string;
  sizes: string[];
  colors: string[];
    overview: Record<string, string> | { label: string; value: string }[];
  washCare: string[];
  designGuidelines: string[];
  bulkPricing: { minQty: number; price: number }[];
  printOptions: StorePrintType[];
  isNew: boolean;
  isBestSeller: boolean;
  isExclusive: boolean;
  stock: number;
  createdAt: string;
}

export interface StoreCoupon {
  id: string;
  code: string;
  type: "flat" | "percent";
  value: number;
  maxDiscount?: number;
  minOrder: number;
  minQty?: number;
  firstOrderOnly?: boolean;
  desc: string;
  expiry: string;
  active: boolean;
}

export const getStoreConfigFn = createServerFn({ method: "GET" }).handler(async () => {
  return serverApiFetch<StoreConfigResponse>("/api/v1/store/config");
});

export const getStoreProductsFn = createServerFn({ method: "GET" })
  .inputValidator((input?: Record<string, string | undefined>) => input ?? {})
  .handler(async ({ data }) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined && v !== "") params.set(k, v);
    }
    const qs = params.toString();
    return serverApiFetch<PaginatedResponse<StoreProduct>>(`/api/v1/store/products${qs ? `?${qs}` : ""}`);
  });

export const getStoreProductFn = createServerFn({ method: "GET" })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    return serverApiFetch<{ item: StoreProduct }>(`/api/v1/store/products/${encodeURIComponent(slug)}`);
  });

export const getStoreCouponsFn = createServerFn({ method: "GET" }).handler(async () => {
  return serverApiFetch<{ items: StoreCoupon[] }>("/api/v1/store/coupons");
});
