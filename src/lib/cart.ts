import { useMemo } from "react";
import type { Product } from "@/data/products";
import { useDbCart } from "@/lib/api/use-account-data";
import { useStoreCoupons, useStoreProducts } from "@/lib/api/use-store-data";
import { cartBill, lineBill, PRINT_OPTIONS, printUnitCost, validateCoupon, type Line, type PrintOption } from "@/lib/pricing";
import { useCart, useOrders, useSession, type CartItem } from "@/store";

export type CartLine = { item: CartItem; p: Product; line: Line };

export function useCartSummary() {
  const user = useSession((s) => s.user);
  const code = useCart((s) => s.coupon);
  const orderCount = useOrders((s) => (user ? (s.byUser[user.id] ?? []).length : 0));

  const { data: dbCartData, isLoading: cartLoading } = useDbCart(Boolean(user));
  const { data: productsData, isLoading: productsLoading } = useStoreProducts({ pageSize: "100" });
  const { data: couponsData } = useStoreCoupons();

  return useMemo(() => {
    const dbItems: CartItem[] = (dbCartData?.items ?? []).map((it) => ({
      key: String(it.id),
      productId: String(it.productId),
      sizes: it.sizes ?? {},
      note: it.note ?? "",
      printOptions: it.printOptions ?? ["none"],
      artwork: it.artwork ?? null,
    }));

    const liveProducts = (productsData?.items ?? []) as unknown as Product[];
    const productMap = new Map(liveProducts.map((p) => [String(p.id), p]));
    const liveCoupons = couponsData?.items ?? [];

    const lines: CartLine[] = dbItems
      .map((item) => ({ item, p: productMap.get(String(item.productId))! }))
      .filter((x) => Boolean(x.p))
      .map((x) => {
        const liveOpts = (x.p as unknown as { printOptions?: PrintOption[] }).printOptions;
        const opts = liveOpts && liveOpts.length > 0 ? liveOpts : PRINT_OPTIONS;
        return { ...x, line: lineBill(x.p, x.item.sizes, printUnitCost(x.item.printOptions ?? ["none"], opts)) };
      })
      .filter((x) => x.line.qty > 0);

    const base = cartBill(lines.map((l) => l.line));
    const cRes = code
      ? validateCoupon(
          liveCoupons.find((c) => c.code.toUpperCase() === code.toUpperCase()),
          { subtotal: base.subtotal, qty: base.qty, orderCount },
        )
      : null;
    const bill = cartBill(lines.map((l) => l.line), cRes?.ok ? cRes.discount : 0);
    return { lines, bill, code, couponRes: cRes, orderCount, isLoading: cartLoading || productsLoading };
  }, [dbCartData, productsData, couponsData, code, orderCount, cartLoading, productsLoading]);
}
