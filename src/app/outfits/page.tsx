"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Layers, Plus } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { normalizePrice } from "@/lib/utils/normalizePrice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BlurFade } from "@/components/magicui/blur-fade";
import { MagicCard } from "@/components/magicui/magic-card";

type OutfitClothingItem = {
  id: number;
  name: string;
  image_path: string;
  price?: number | string | null;
  category_name?: string | null;
  category_names?: string[];
};

type Outfit = {
  id: number;
  name: string;
  description?: string | null;
  clothing_items?: OutfitClothingItem[];
};

function formatPrice(price: number): string {
  return Number.isInteger(price) ? `¥${price}` : `¥${price.toFixed(2)}`;
}

export default function OutfitsPage() {
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch("/api/outfits")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "加载穿搭失败");
        return data;
      })
      .then((data) => {
        if (active) setOutfits(data.outfits || []);
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : "加载穿搭失败");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <BlurFade className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          穿搭
        </h1>
        <Button asChild size="md">
          <Link href="/outfits/new">
            <Plus className="h-4 w-4" />
            <span>创建穿搭</span>
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="space-y-3 rounded-xl border border-border bg-card p-4"
            >
              <Skeleton className="h-5 w-1/3" />
              <div className="grid grid-cols-3 gap-2">
                <Skeleton className="aspect-square w-full" />
                <Skeleton className="aspect-square w-full" />
                <Skeleton className="aspect-square w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : outfits.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary text-muted-foreground">
            <Layers className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <p className="text-sm font-medium text-foreground">暂无穿搭</p>
          <div className="mt-4">
            <Button asChild size="sm" variant="outline">
              <Link href="/outfits/new">
                <Plus className="h-3.5 w-3.5" />
                <span>创建第一套穿搭</span>
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {outfits.map((outfit) => {
            const items = outfit.clothing_items ?? [];
            return (
              <MagicCard key={outfit.id}>
                <Link
                  href={`/outfits/${outfit.id}`}
                  className="flex h-full flex-col gap-3 p-4 focus-visible:outline-none"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
                        {outfit.name}
                      </h2>
                      {outfit.description && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {outfit.description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                      {items.length} 件
                    </span>
                  </div>

                  {items.length > 0 && (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {items.map((item) => {
                        const price = normalizePrice(item.price);
                        const names =
                          item.category_names && item.category_names.length > 0
                            ? item.category_names
                            : item.category_name
                              ? [item.category_name]
                              : [];

                        return (
                          <div
                            key={item.id}
                            className="overflow-hidden rounded-lg border border-border/70 bg-background"
                          >
                            <div className="aspect-square overflow-hidden bg-muted">
                              <img
                                src={item.image_path}
                                alt={item.name}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="space-y-1 p-2">
                              <p className="truncate text-xs font-medium text-foreground">
                                {item.name}
                              </p>
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex min-w-0 flex-wrap gap-1">
                                  {names.slice(0, 2).map((name) => (
                                    <span
                                      key={`${item.id}-${name}`}
                                      className="truncate rounded bg-secondary px-1 py-0.5 text-[10px] text-muted-foreground"
                                    >
                                      {name}
                                    </span>
                                  ))}
                                </div>
                                {price !== null && (
                                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                                    {formatPrice(price)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Link>
              </MagicCard>
            );
          })}
        </div>
      )}
    </BlurFade>
  );
}
