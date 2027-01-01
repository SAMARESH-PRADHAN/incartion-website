import { createFileRoute } from "@tanstack/react-router";
import type { Product } from "@/data/products";
import { useStoreProducts } from "@/lib/api/use-store-data";
import { ProductCard } from "@/components/product/ProductCard";

export const Route = createFileRoute("/search")({
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s.q === "string" ? s.q : "" }),
  head: () => ({ meta: [{ title: "Search — Incarnation" }, { name: "description", content: "Search Incarnation uniforms and garments." }, { property: "og:title", content: "Search — Incarnation" }, { property: "og:description", content: "Search Incarnation uniforms and garments." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const { data } = useStoreProducts({ search: q.trim() || undefined, pageSize: "24" });
  const r = q.trim() ? ((data?.items ?? []) as unknown as Product[]) : [];
  return (
    <div className="mx-auto max-w-[1536px] px-3 py-6 sm:px-6">
      <h1 className="text-lg font-black">Results for "{q}" <span className="font-normal text-muted-foreground">- {r.length} items</span></h1>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">{r.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </div>
  );
}