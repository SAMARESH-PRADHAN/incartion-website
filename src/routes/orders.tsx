const EMPTY: never[] = [];
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Download,
  FastForward,
  PackageOpen,
  RotateCw,
  Star,
  XCircle,
  ChevronRight,
  Camera,
} from "lucide-react";
import { toast } from "sonner";
import { format, addDays } from "date-fns";
import { RequireAuth } from "@/components/common/RequireAuth";
import { Container } from "@/components/common/Reveal";
import { OrderTimeline } from "@/components/order/OrderTimeline";
import { BillRows } from "@/components/product/BillBox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { createRazorpayOrderFn, payRestOrderFn } from "@/lib/api/orders.server";
import { inr, PRINT_OPTIONS } from "@/lib/pricing";
import { ORDER_STEPS, useOrders, useSession, type Order, type OrderItem } from "@/store";
import { useCartMutations, useDbOrders, useOrderMutations } from "@/lib/api/use-account-data";
import { useStoreProducts } from "@/lib/api/use-store-data";
import { submitReviewFn } from "@/lib/api/engagement.server";
import { downloadInvoice } from "@/lib/invoice";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { title: "My Orders — Incarnation" },
      {
        name: "description",
        content: "Track your Incarnation orders, download GST invoices and review products.",
      },
      { property: "og:title", content: "My Orders — Incarnation" },
      { property: "og:description", content: "Track orders, download invoices and leave reviews." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <OrdersPage />
    </RequireAuth>
  ),
});

const advance = (o: Order): Order =>
  o.cancelled || o.status >= ORDER_STEPS.length - 1
    ? o
    : { ...o, status: o.status + 1, history: [...o.history, new Date().toISOString()] };

function ReviewDialog({
  orderId,
  item,
  onClose,
  onDone,
}: {
  orderId: string;
  item: OrderItem;
  onClose: () => void;
  onDone: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const submit = async () => {
    if (!rating) return toast.error("Please select a star rating");
    if (text.trim().length < 10) return toast.error("Please write at least 10 characters");
    setSubmitting(true);
    try {
      await submitReviewFn({
        data: {
          productId: item.productId,
          orderId,
          rating,
          title: title.trim() || ["", "Poor", "Fair", "Good", "Very good", "Excellent"][rating],
          comment: text.trim(),
        },
      });
      toast.success("Thanks! Your review has been submitted.");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not submit review");
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Rate & review</DialogTitle>
          <DialogDescription className="truncate">{item.name}</DialogDescription>
        </DialogHeader>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              role="radio"
              aria-checked={rating === i}
              aria-label={`${i} stars`}
              onClick={() => setRating(i)}
              className="grid h-11 w-11 place-items-center"
            >
              <Star
                className={cn(
                  "h-8 w-8 transition",
                  i <= rating ? "fill-amber-400 text-amber-400" : "text-border",
                )}
              />
            </button>
          ))}
        </div>
        <Input
          placeholder="Review title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-11"
        />
        <Textarea
          placeholder="How was the fabric, fit and finish?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
        />
        <Button disabled={submitting} onClick={submit}>
          {submitting ? "Submitting…" : "Submit review"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

const STATUS_INDEX: Record<string, number> = {
  "Order Placed": 0,
  Confirmed: 1,
  "In Production": 2,
  "Quality Check": 3,
  Dispatched: 4,
  Delivered: 5,
};

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

function OrdersPage() {
  const user = useSession((s) => s.user)!;
  const queryClient = useQueryClient();
  const { data: dbOrders } = useDbOrders(Boolean(user));
    const { data: productsData } = useStoreProducts({ pageSize: "100" });
  const mrpById = new Map((productsData?.items ?? []).map((p) => [String(p.id), Number(p.mrp)]));
  const { cancelOrder } = useOrderMutations();
  const orders: Order[] = (dbOrders?.items ?? []).map((row) => {
    const r = row as Record<string, unknown>;
    const addr = (r.shippingAddress ?? {}) as Record<string, unknown>;
    const statusStr = String(r.status ?? "Order Placed");
    const rawItems = Array.isArray(r.items) ? (r.items as Record<string, unknown>[]) : [];
    const mappedItems: OrderItem[] = rawItems.map((it) => {
      const custom = (it.customization ?? {}) as Record<string, unknown>;
      const sizesRaw = Array.isArray(it.sizes)
        ? Object.fromEntries(
            (it.sizes as { size: string; quantity: number }[]).map((s) => [s.size, s.quantity]),
          )
        : ((it.sizes ?? {}) as Record<string, number>);
      const qty = Number(it.quantity ?? 0);
      const unit = Number(it.unitPrice ?? 0);
      const printUnit = Number(it.printUnitPrice ?? 0);
      return {
        productId: String(it.productId ?? ""),
        name: String(it.productName ?? ""),
        image: String(it.image ?? ""),
        slug: String(it.productCode ?? it.productId ?? "").toLowerCase(),
        sizes: sizesRaw,
        qty,
        unit,
        subtotal: unit * qty,
        gstRate: 5,
        note: String(custom.note ?? ""),
        printOptions: Array.isArray(custom.printOptionIds)
          ? (custom.printOptionIds as string[])
          : ["none"],
        printCharges: printUnit * qty,
                code: String(it.productCode ?? ""),
                
        mrp: Number(custom.mrp ?? 0) || mrpById.get(String(it.productId)) || 0,
      };
    });
    return {
      id: String(r.orderNumber ?? r.id),
      createdAt: String(r.createdAt ?? new Date().toISOString()),
      items: mappedItems,
      address: {
        id: String(r.id),
        name: String(addr.name ?? r.customerName ?? ""),
        mobile: String(addr.phone ?? r.customerPhone ?? ""),
        pincode: String(addr.pincode ?? ""),
        address: String(addr.line1 ?? ""),
        locality: String(addr.line2 ?? ""),
        city: String(addr.city ?? ""),
        state: String(addr.state ?? ""),
        type: "Home",
        isDefault: false,
      },
          payment: {
        method: String(r.paymentStatus ?? "pending"),
      detail: `${statusStr}${r.paymentStatus === "partial" ? ` · Paid ${inr(Number(r.amountPaid ?? 0))}` : ""}`,
      },
      bill: {
        qty: Number(r.quantity ?? 0),
        productDiscount: 0,
        subtotal: Number(r.subtotal ?? 0),
        mrpTotal: Number(r.subtotal ?? 0),
        couponDiscount: Number(r.couponDiscountAmount ?? 0),
        taxable: Number(r.taxableAmount ?? 0),
        gst: Number(r.gstAmount ?? 0),
        delivery: 0,
        printCharges: Number(r.printCostTotal ?? 0),
        total: Number(r.totalAmount ?? 0),
        saved: Number(r.couponDiscountAmount ?? 0),
      },
      coupon: r.couponCode ? String(r.couponCode) : null,
      status: STATUS_INDEX[statusStr] ?? 0,
                history: Array.from({ length: Math.max(0, STATUS_INDEX[statusStr] ?? 0) + 1 }, (_, i) =>
        i === (STATUS_INDEX[statusStr] ?? 0)
          ? String(r.updatedAt ?? r.createdAt ?? new Date().toISOString())
          : String(r.createdAt ?? new Date().toISOString()),
      ),
      cancelled: statusStr === "Cancelled",
            reviewed: Array.isArray(r.reviewedProductIds) ? (r.reviewedProductIds as string[]).map(String) : [],
    };
  });
  const update = useOrders((s) => s.update);
  const { addItem } = useCartMutations();
  const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const [review, setReview] = useState<{ order: string; item: OrderItem } | null>(null);
  const detail = orders.find((o) => o.id === open);
  const activeCount = orders.filter((o) => !o.cancelled && o.status < 5).length;
  const deliveredCount = orders.filter((o) => !o.cancelled && o.status === 5).length;

  const reorder = async (o: Order) => {
    try {
      await Promise.all(
        o.items.map((i) =>
          addItem.mutateAsync({
            productId: i.productId,
            sizes: i.sizes,
            note: i.note,
            printOptions: i.printOptions ?? ["none"],
            artwork: i.artwork ?? null,
          }),
        ),
      );
      toast.success("Items added to bag");
      navigate({ to: "/cart" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to reorder items");
    }
  };

  if (!orders.length)
    return (
      <div className="flex flex-col items-center px-4 py-24 text-center">
        <span className="grid h-24 w-24 place-items-center rounded-full bg-neutral-950 text-premium ring-2 ring-premium/40">
          <PackageOpen className="h-11 w-11" />
        </span>
        <p className="mt-5 text-xl font-black">No orders yet</p>
        <p className="mt-1 text-sm text-muted-foreground">Your placed orders will appear here.</p>
        <Button asChild className="mt-6">
          <Link to="/products">Start shopping</Link>
        </Button>
      </div>
    );

  return (
    <div>
      <section className="relative overflow-hidden bg-neutral-950 text-white">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-premium/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-60 w-60 rounded-full bg-premium/15 blur-3xl" />
        <Container className="relative max-w-5xl py-8 sm:py-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <p className="eyebrow flex items-center gap-2 text-premium">
              <span className="h-px w-8 bg-premium" /> My account
            </p>
            <h1 className="mt-2 text-2xl font-black uppercase tracking-wide sm:text-4xl">
              My Orders
            </h1>
            <p className="mt-2 text-sm text-white/70">
              Status updates automatically every 20s (demo)
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {[
                ["Total", orders.length],
                ["In progress", activeCount],
                ["Delivered", deliveredCount],
              ].map(([l, n]) => (
                <div
                  key={String(l)}
                  className="min-w-24 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-md"
                >
                  <p className="text-2xl font-black text-premium">{n}</p>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                    {l}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </Container>
        <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gold" />
      </section>

      <Container className="max-w-5xl py-8">
        <div className="space-y-6">
          {orders.map((o, idx) => {
            const delivered = o.status === 5 && !o.cancelled;
            return (
              <motion.article
                key={o.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: Math.min(idx, 5) * 0.07 }}
                className="group overflow-hidden rounded-2xl border bg-card shadow-card transition-all duration-300 hover:border-premium/50 hover:shadow-pop"
              >
                <header className="flex flex-wrap items-center justify-between gap-3 bg-neutral-950 px-5 py-4 text-white">
                  <div className="min-w-0">
                    <p className="text-sm font-black">
                      Order <span className="text-premium">#{o.id}</span>
                    </p>
                    <p className="text-xs text-white/60">
                      Placed {format(new Date(o.createdAt), "dd MMM yyyy, hh:mm a")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-black">{inr(o.bill.total)}</span>
                                      <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-black uppercase tracking-wide text-white",
                      o.payment.method === "paid"
                        ? "bg-emerald-600"
                        : o.payment.method === "partial"
                          ? "bg-amber-500"
                          : "bg-neutral-600",
                    )}
                  >
                    {o.payment.method === "paid" ? "Paid" : o.payment.method === "partial" ? "Partial Paid" : "Pending"}
                  </span>
                  <span className={cn("rounded-full px-3 py-1 text-xs font-black uppercase tracking-wide text-white", o.cancelled ? "bg-red-500" : delivered ? "bg-emerald-500" : "bg-gold")}>
                    {o.cancelled ? "Cancelled" : ORDER_STEPS[o.status]}
                  </span>
                  </div>
                </header>
                <span className="block h-0.5 bg-gold" />

                <div className="space-y-5 p-5">
                  <div className="rounded-xl bg-secondary/50 p-4">
                    <OrderTimeline status={o.status} history={o.history} cancelled={o.cancelled} />
                  </div>
                  {!o.cancelled && !delivered && (
                    <p className="text-xs text-muted-foreground">
                      Estimated delivery:{" "}
                      <b className="text-foreground">
                        {format(addDays(new Date(o.createdAt), 6), "EEE, dd MMM")}
                      </b>
                    </p>
                  )}

                  <ul className="space-y-2">
                    {o.items.map((it) => (
                      <li
                        key={it.productId}
                        className="flex items-center gap-3 rounded-xl border p-3 transition-colors hover:border-premium/40"
                      >
                        <img
                          src={it.image}
                          alt={it.name}
                          className="h-20 w-16 rounded-lg object-cover ring-1 ring-border"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            to="/product/$slug"
                            params={{ slug: it.slug }}
                            className="block truncate text-sm font-black hover:text-premium"
                          >
                            {it.name}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {Object.entries(it.sizes)
                              .filter(([, v]) => v)
                              .map(([k, v]) => `${k}×${v}`)
                              .join(", ")}
                          </p>
                          <p className="mt-1 text-sm font-black">
                            {inr(it.subtotal + (it.printCharges ?? 0))}
                          </p>
                        </div>
                                            {delivered && (o.reviewed.includes(it.productId) ? (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Review submitted ✓</span>
                      ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setReview({ order: o.address.id, item: it })}
                            >
                              <Star /> Rate
                            </Button>
                          ))}
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-2 border-t pt-4">
                    <Button size="sm" variant="outline" onClick={() => setOpen(o.id)}>
                      Details <ChevronRight />
                    </Button>
                    {delivered && (
                      <Button
                        size="sm"
                        className="bg-gold text-white shadow-md"
                        onClick={() =>
                          downloadInvoice(o, user).then(() => toast.success("Invoice downloaded"))
                        }
                      >
                        <Download /> Download invoice
                      </Button>
                    )}
                    {/* {!o.cancelled && o.status < 3 && (
                    <Button size="sm" variant="outline" className="border-red-300 text-red-600 hover:bg-red-50" onClick={() => { if (confirm("Cancel this order?")) { update(user.id, o.id, (x) => ({ ...x, cancelled: true })); toast("Order cancelled"); } }}>
                      <XCircle /> Cancel order
                    </Button>
                  )} */}
                                   {o.payment.method === "partial" && (
                    <Button
                      size="sm"
                      className="bg-emerald-600 text-white hover:bg-emerald-700"
                      onClick={async () => {
                        const rawRow = (dbOrders?.items ?? []).find((x) => String((x as Record<string, unknown>).id) === o.address.id) as Record<string, unknown> | undefined;
                        const paid = Number(rawRow?.amountPaid ?? 0);
                        const due = Math.max(0, o.bill.total - paid);
                        if (due <= 0) return;
                        const loaded = await loadRazorpayScript();
                        if (!loaded) return toast.error("Could not load Razorpay");
                        const rzp = await createRazorpayOrderFn({ data: due });
                        const RazorpayCtor = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
                        new RazorpayCtor({
                          key: rzp.keyId,
                          amount: rzp.amount,
                          currency: rzp.currency,
                          name: "Incartion",
                          description: `Remaining payment for #${o.id}`,
                          order_id: rzp.razorpayOrderId,
                          prefill: { name: user.name, email: user.email, contact: o.address.mobile },
                          handler: async (resp: { razorpay_payment_id: string }) => {
                            await payRestOrderFn({ data: { orderId: o.address.id, razorpayPaymentId: resp.razorpay_payment_id } });
                            toast.success("Remaining payment completed!");
                            void queryClient.invalidateQueries({ queryKey: ["orders"] });
                          },
                        }).open();
                      }}
                    >
                      Pay Rest
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => reorder(o)}><RotateCw /> Reorder</Button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        <Sheet open={!!detail} onOpenChange={(v) => !v && setOpen(null)}>
          <SheetContent
            side="right"
            className="w-[92vw] max-w-md overflow-y-auto border-l-2 border-l-premium"
          >
            {detail && (
              <>
                <SheetHeader>
                  <SheetTitle>Order #{detail.id}</SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-5 text-sm">
                  <section>
                    <p className="eyebrow mb-2 flex items-center gap-2">
                      <span className="h-3 w-1 rounded-full bg-gold" />
                      Items
                    </p>
                    {detail.items.map((it) => (
                      <div key={it.productId} className="mb-2 rounded-sm border p-2">
                        <p className="font-bold">{it.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {Object.entries(it.sizes)
                            .filter(([, v]) => v)
                            .map(([k, v]) => `${k}×${v}`)
                            .join(", ")}{" "}
                          · {it.qty} pcs @ {inr(it.unit)}
                        </p>
                        {(it.printOptions ?? ["none"]).some((id) => id !== "none") && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Print:{" "}
                            {(it.printOptions ?? [])
                              .filter((id) => id !== "none")
                              .map(
                                (id) =>
                                  PRINT_OPTIONS.find((option) => option.id === id)?.label ?? id,
                              )
                              .join(", ")}
                          </p>
                        )}
                        {it.artwork && (
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            Artwork: {it.artwork.name}
                          </p>
                        )}
                        {it.note && <p className="mt-1 text-xs">Note: {it.note}</p>}
                      </div>
                    ))}
                  </section>
                  <section>
                    <p className="eyebrow mb-2 flex items-center gap-2">
                      <span className="h-3 w-1 rounded-full bg-gold" />
                      Delivery address
                    </p>
                    <p>
                      <b>{detail.address.name}</b>, {detail.address.address},{" "}
                      {detail.address.locality}, {detail.address.city}, {detail.address.state} -{" "}
                      {detail.address.pincode}
                    </p>
                    <p>Mobile: {detail.address.mobile}</p>
                  </section>
                  <section>
                    <p className="eyebrow mb-2 flex items-center gap-2">
                      <span className="h-3 w-1 rounded-full bg-gold" />
                      Payment
                    </p>
                    <p>
                      {detail.payment.method} · {detail.payment.detail}
                    </p>
                  </section>
                  <section>
                    <p className="eyebrow mb-2 flex items-center gap-2">
                      <span className="h-3 w-1 rounded-full bg-gold" />
                      Bill
                    </p>
                    <BillRows bill={detail.bill} couponCode={detail.coupon} />
                  </section>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {review && (
          <ReviewDialog
            orderId={review.order}
            item={review.item}
            onClose={() => setReview(null)}
            onDone={() => {
              update(user.id, review.order, (o) => ({
                ...o,
                reviewed: [...o.reviewed, review.item.productId],
              }));
              setReview(null);
            }}
          />
        )}
      </Container>
    </div>
  );
}
