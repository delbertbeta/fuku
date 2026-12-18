"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Shirt } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { normalizePrice } from "@/lib/utils/normalizePrice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SegmentedTabs, type TabItem } from "@/components/ui/tabs";
import { BlurFade } from "@/components/magicui/blur-fade";
import { MagicCard } from "@/components/magicui/magic-card";

type ClothingItem = {
  id: number;
  name: string;
  description?: string | null;
  image_path: string;
  price?: number | string | null;
  category_names?: string[];
  category_name?: string | null;
};

type Category = {
  id: number;
  name: string;
  item_count?: number;
};

function formatPrice(price: number): string {
  return Number.isInteger(price) ? `¥${price}` : `¥${price.toFixed(2)}`;
}

function ClothingGridSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
      <Skeleton className="h-10 w-80 max-w-full rounded-lg" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-xl border border-border bg-card"
          >
            <Skeleton className="aspect-square w-full rounded-none" />
            <div className="space-y-2 p-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3.5 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ClothingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryId = searchParams.get("category") ?? "all";

  const [items, setItems] = useState<ClothingItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch("/api/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setCategories(data.categories || []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const url =
      categoryId !== "all"
        ? `/api/clothing?category=${encodeURIComponent(categoryId)}`
        : "/api/clothing";

    apiFetch(url)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "加载失败");
        }
        return data;
      })
      .then((data) => {
        if (active) {
          setItems(data.items || []);
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : "加载衣物失败");
          setItems([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [categoryId]);

  const tabItems = useMemo<TabItem[]>(() => {
    return [
      { id: "all", label: "全部" },
      ...categories.map((cat) => ({
        id: String(cat.id),
        label: cat.name,
        badge: cat.item_count ?? undefined,
      })),
    ];
  }, [categories]);

  const handleCategoryChange = useCallback(
    (nextId: string) => {
      if (nextId === "all") {
        router.replace("/clothing");
      } else {
        router.replace(`/clothing?category=${nextId}`);
      }
    },
    [router]
  );

  return (
    <BlurFade className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          衣物
        </h1>
        <Button asChild size="md">
          <Link href="/clothing/new">
            <Plus className="h-4 w-4" />
            <span>添加服装</span>
          </Link>
        </Button>
      </div>

      {tabItems.length > 1 && (
        <SegmentedTabs
          items={tabItems}
          value={categoryId}
          onChange={handleCategoryChange}
          layoutId="clothing-category-tab"
        />
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <Skeleton className="aspect-square w-full rounded-none" />
              <div className="space-y-2 p-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3.5 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary text-muted-foreground">
            <Shirt className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <p className="text-sm font-medium text-foreground">暂无衣物</p>
          <div className="mt-4">
            <Button asChild size="sm" variant="outline">
              <Link href="/clothing/new">
                <Plus className="h-3.5 w-3.5" />
                <span>添加第一件服装</span>
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => {
            const price = normalizePrice(item.price);
            const names =
              item.category_names && item.category_names.length > 0
                ? item.category_names
                : item.category_name
                  ? [item.category_name]
                  : [];

            return (
              <MagicCard key={item.id}>
                <Link
                  href={`/clothing/${item.id}`}
                  className="flex h-full flex-col focus-visible:outline-none"
                >
                  <div className="aspect-square w-full overflow-hidden bg-muted">
                    <img
                      src={item.image_path}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="truncate text-sm font-medium text-foreground">
                        {item.name}
                      </h2>
                      {price !== null && (
                        <span className="shrink-0 font-mono text-xs font-medium text-foreground tabular-nums">
                          {formatPrice(price)}
                        </span>
                      )}
                    </div>
                    {names.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {names.map((name) => (
                          <span
                            key={`${item.id}-${name}`}
                            className="rounded-md bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    )}
                    {item.description && (
                      <p className="mt-auto truncate pt-0.5 text-xs text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                  </div>
                </Link>
              </MagicCard>
            );
          })}
        </div>
      )}
    </BlurFade>
  );
}

export default function ClothingPage() {
  return (
    <Suspense fallback={<ClothingGridSkeleton />}>
      <ClothingContent />
    </Suspense>
  );
}
