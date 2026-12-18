"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check, Shirt, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { SegmentedTabs, type TabItem } from "@/components/ui/tabs";
import { BlurFade } from "@/components/magicui/blur-fade";
import { cn } from "@/lib/utils";

type ClothingItem = {
  id: number;
  name: string;
  category?: number;
  category_ids?: number[];
  category_names?: string[];
  category_name?: string | null;
  image_path: string;
};

type Outfit = {
  id: number;
  name: string;
  description: string | null;
  clothing_items?: ClothingItem[];
};

type Category = {
  id: number;
  name: string;
};

export default function OutfitDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedClothing, setSelectedClothing] = useState<number[]>([]);
  const [allClothing, setAllClothing] = useState<ClothingItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    Promise.all([
      apiFetch(`/api/outfits/${id}`),
      apiFetch("/api/categories"),
      apiFetch("/api/clothing"),
    ])
      .then(async ([outfitRes, catRes, clothingRes]) => {
        if (!active) return;

        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData.categories || []);
        }
        if (clothingRes.ok) {
          const clothingData = await clothingRes.json();
          setAllClothing(clothingData.items || []);
        }

        if (!outfitRes.ok) {
          if (outfitRes.status === 404) {
            setNotFound(true);
          } else {
            toast.error("加载穿搭失败");
          }
          return;
        }

        const data = await outfitRes.json();
        const loadedOutfit = data.outfit as Outfit;
        setOutfit(loadedOutfit);
        setName(loadedOutfit.name);
        setDescription(loadedOutfit.description || "");
        setSelectedClothing(
          loadedOutfit.clothing_items?.map((item) => item.id) || []
        );
      })
      .catch(() => {
        if (active) toast.error("加载失败");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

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

  // Live-synced preview derived directly from currently selectedClothing IDs
  const liveSelectedItems = useMemo(() => {
    const byId = new Map<number, ClothingItem>();
    for (const item of outfit?.clothing_items ?? []) {
      byId.set(item.id, item);
    }
    for (const item of allClothing) {
      byId.set(item.id, item);
    }
    return selectedClothing
      .map((itemId) => byId.get(itemId))
      .filter((item): item is ClothingItem => Boolean(item));
  }, [allClothing, outfit, selectedClothing]);

  const toggleClothingItem = (itemId: number) => {
    setSelectedClothing((prev) =>
      prev.includes(itemId)
        ? prev.filter((cid) => cid !== itemId)
        : [...prev, itemId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("请输入穿搭名称");
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch(`/api/outfits/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          clothing_ids: selectedClothing,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "保存失败");
        return;
      }
      toast.success("已保存修改");
      router.push("/outfits");
    } catch {
      toast.error("保存失败，请重试");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await apiFetch(`/api/outfits/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "删除失败");
        return;
      }
      toast.success("穿搭已删除");
      router.push("/outfits");
    } catch {
      toast.error("删除失败，请重试");
    } finally {
      setDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (notFound || !outfit) {
    return (
      <div className="space-y-4">
        <Link
          href="/outfits"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回穿搭</span>
        </Link>
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          穿搭不存在或已被删除
        </div>
      </div>
    );
  }

  return (
    <BlurFade className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/outfits"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回穿搭</span>
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            编辑穿搭
          </h1>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowDeleteDialog(true)}
          className="text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
          <span>删除</span>
        </Button>
      </div>

      {/* Live-synced selected preview */}
      <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">已选服装</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {liveSelectedItems.length} 件
          </span>
        </div>

        {liveSelectedItems.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            尚未选择服装，请在下方勾选
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            {liveSelectedItems.map((item) => (
              <div
                key={item.id}
                className="group relative overflow-hidden rounded-xl border border-border bg-background"
              >
                <div className="aspect-square overflow-hidden bg-muted">
                  <img
                    src={item.image_path}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => toggleClothingItem(item.id)}
                  aria-label={`移除 ${item.name}`}
                  className="pressable absolute top-1.5 right-1.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-background/90 text-foreground shadow-xs backdrop-blur-xs hover:bg-destructive hover:text-destructive-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <p className="truncate p-1.5 text-[11px] font-medium text-foreground">
                  {item.name}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="space-y-2">
            <Label htmlFor="edit-outfit-name" required>
              名称
            </Label>
            <Input
              id="edit-outfit-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-outfit-desc">描述</Label>
            <Textarea
              id="edit-outfit-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              maxLength={500}
            />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Label>搭配单品</Label>
            <span className="text-xs text-muted-foreground tabular-nums">
              已选 {selectedClothing.length} 件
            </span>
          </div>

          {tabItems.length > 1 && (
            <SegmentedTabs
              items={tabItems}
              value={selectedCategory}
              onChange={setSelectedCategory}
              layoutId="outfit-edit-category-tab"
            />
          )}

          {filteredClothing.length === 0 ? (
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
                    onClick={() => toggleClothingItem(item.id)}
                    aria-pressed={selected}
                    className={cn(
                      "pressable relative flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all",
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
          <Button type="submit" loading={saving}>
            保存修改
          </Button>
        </div>
      </form>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>确认删除穿搭</DialogTitle>
            <DialogDescription>
              确定要删除“{outfit.name}”吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              disabled={deleting}
            >
              取消
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={deleting}
              onClick={handleDelete}
            >
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BlurFade>
  );
}
