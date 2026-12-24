import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "./query-keys";
import {
  getStoreConfigFn,
  getStoreCouponsFn,
  getStoreProductFn,
  getStoreProductsFn,
} from "./store.server";

export function useStoreConfig() {
  return useQuery({
    queryKey: queryKeys.store.config(),
    queryFn: () => getStoreConfigFn(),
    staleTime: 60_000,
  });
}

export function useStoreProducts(filters: Record<string, string | undefined> = {}) {
  return useQuery({
    queryKey: queryKeys.products.list(filters),
    queryFn: () => getStoreProductsFn({ data: filters }),
    staleTime: 30_000,
  });
}

export function useStoreProduct(slug: string) {
  return useQuery({
    queryKey: queryKeys.products.detail(slug),
    queryFn: () => getStoreProductFn({ data: slug }),
    enabled: Boolean(slug),
    staleTime: 30_000,
  });
}

export function useStoreCoupons() {
  return useQuery({
    queryKey: queryKeys.coupons.list(),
    queryFn: () => getStoreCouponsFn(),
    staleTime: 60_000,
  });
}
