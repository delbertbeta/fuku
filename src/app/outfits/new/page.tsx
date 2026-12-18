"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Shirt, X } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SegmentedTabs, type TabItem } from "@/components/ui/tabs";
import { BlurFade } from "@/components/magicui/blur-fade";
import { cn } from "@/lib/utils";

type ClothingItem = {
  id: number;
  name: string;
  image_path: string;
  category?: number;
  category_ids?: number[];
  category_names?: string[];
  category_name?: string | null;
};

type Category = {
  id: number;
  name: string;
};

export default function OutfitNewPage() {
  const router = useRouter();
  const [outfitName, setOutfitName] = useState("");
  const [description, setDescription] = useState("");
  const [allClothing, setAllClothing] = useState<ClothingItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedClothing, setSelectedClothing] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([apiFetch("/api/categories"), apiFetch("/api/clothing")])
      .then(async ([catRes, clothingRes]) => {
        if (!active) return;
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData.categories || []);
        }
        if (clothingRes.ok) {
          const clothingData = await clothingRes.json();
          setAllClothing(clothingData.items || []);
        }
      })
      .catch(() => {
        if (active) toast.error("加载数据失败");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const tabItems = useMemo<TabItem[]>(() => {
    return [
      { id: "all", label: "全部" },
      ...categories.map((cat) => ({ id: String(cat.id), label: cat.name })),
    ];
  }, [categories]);

  const filteredClothing = useMemo(() => {
    if (selectedCategory === "all") return allClothing;
    const catId = Number(selectedCategory);
    return allClothing.filter((item) => {
      const ids =
        item.category_ids && item.category_ids.length > 0
          ? item.category_ids
          : item.category
            ? [item.category]
            : [];
      return ids.includes(catId);
    });
  }, [allClothing, selectedCategory]);

  const selectedItems = useMemo(() => {
    const byId = new Map(allClothing.map((item) => [item.id, item]));
    return selectedClothing
      .map((id) => byId.get(id))
      .filter((item): item is ClothingItem => Boolean(item));
  }, [allClothing, selectedClothing]);

  const toggleItem = (id: number) => {
    setSelectedClothing((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outfitName.trim()) {
      toast.error("请输入穿搭名称");
      return;
    }
    if (selectedClothing.length === 0) {
      toast.error("请至少选择一件服装");
      return;
    }

    setSubmitting(true);
    try {
      const response = await apiFetch("/api/outfits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: outfitName.trim(),
          description: description.trim() || null,
          clothing_ids: selectedClothing,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "创建失败");
        return;
      }
      toast.success("穿搭已创建");
      router.push("/outfits");
    } catch {
      toast.error("创建失败，请重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BlurFade className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <Link
          href="/outfits"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回穿搭</span>
        </Link>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          创建穿搭
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="space-y-2">
            <Label htmlFor="outfit-name" required>
              穿搭名称
            </Label>
            <Input
              id="outfit-name"
              type="text"
              value={outfitName}
              onChange={(e) => setOutfitName(e.target.value)}
              placeholder="例如：通勤简约黑白"
              maxLength={100}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="outfit-desc">描述</Label>
            <Textarea
              id="outfit-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="适合季节、场合或搭配想法"
              rows={2}
              maxLength={500}
            />
          </div>
        </div>

        {selectedItems.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">
                已选单品
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {selectedItems.length} 件
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedItems.map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-background py-1 pr-1.5 pl-1"
                >
                  <img
                    src={item.image_path}
                    alt={item.name}
                    className="h-7 w-7 rounded object-cover"
                  />
                  <span className="max-w-28 truncate text-xs font-medium text-foreground">
                    {item.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-label={`移除 ${item.name}`}
                    className="pressable inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Label required>选择服装</Label>
            <span className="text-xs text-muted-foreground tabular-nums">
              已选 {selectedClothing.length} 件
            </span>
          </div>

          {tabItems.length > 1 && (
            <SegmentedTabs
              items={tabItems}
              value={selectedCategory}
              onChange={setSelectedCategory}
              layoutId="outfit-new-category-tab"
            />
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square w-full rounded-xl" />
              ))}
            </div>
          ) : filteredClothing.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-10 text-center">
              <Shirt className="mb-2 h-5 w-5 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">该分类下暂无服装</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {filteredClothing.map((item) => {
                const selected = selectedClothing.includes(item.id);
                const catText =
                  item.category_names && item.category_names.length > 0
                    ? item.category_names.join(" · ")
                    : item.category_name || "";

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-pressed={selected}
                    className={cn(
                      "pressable group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all",
                      selected
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-border hover:border-foreground/30"
                    )}
                  >
                    <div className="relative aspect-square w-full overflow-hidden bg-muted">
                      <img
                        src={item.image_path}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      <span
                        className={cn(
                          "absolute top-2 right-2 inline-flex h-5 w-5 items-center justify-center rounded-full border transition-colors",
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border/80 bg-background/85 text-transparent"
                        )}
                      >
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="truncate text-xs font-medium text-foreground">
                        {item.name}
                      </p>
                      {catText && (
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {catText}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" asChild>
            <Link href="/outfits">取消</Link>
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={selectedClothing.length === 0}
          >
            创建穿搭（{selectedClothing.length}件）
          </Button>
        </div>
      </form>
    </BlurFade>
  );
}
