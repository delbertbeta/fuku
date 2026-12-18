"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { BlurFade } from "@/components/magicui/blur-fade";
import { cn } from "@/lib/utils";

type ClothingItem = {
  id: number;
  name: string;
  category: number;
  category_ids?: number[];
  category_names?: string[];
  description: string | null;
  price: number | null;
  purchase_date: string | null;
  image_path: string;
};

type Category = {
  id: number;
  name: string;
};

function normalizeDateInput(value: string | null | undefined): string {
  if (!value) return "";
  return value.length >= 10 ? value.slice(0, 10) : value;
}

export default function ClothingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [item, setItem] = useState<ClothingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [name, setName] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    Promise.all([apiFetch("/api/categories"), apiFetch(`/api/clothing/${id}`)])
      .then(async ([catRes, itemRes]) => {
        if (!active) return;

        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData.categories || []);
        }

        if (!itemRes.ok) {
          if (itemRes.status === 404) {
            setNotFound(true);
          } else {
            toast.error("加载服装失败");
          }
          return;
        }

        const data = await itemRes.json();
        const clothingItem = data.item as ClothingItem;
        setItem(clothingItem);
        setName(clothingItem.name);
        const initialCategories =
          clothingItem.category_ids && clothingItem.category_ids.length > 0
            ? clothingItem.category_ids
            : clothingItem.category
              ? [clothingItem.category]
              : [];
        setSelectedCategories(initialCategories);
        setDescription(clothingItem.description || "");
        setPrice(clothingItem.price != null ? String(clothingItem.price) : "");
        setPurchaseDate(normalizeDateInput(clothingItem.purchase_date));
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

  const toggleCategory = (categoryId: number) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((cid) => cid !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || selectedCategories.length === 0) {
      toast.error("请填写名称并至少选择一个分类");
      return;
    }

    const parsedPrice = price.trim() !== "" ? Number(price.trim()) : null;
    if (
      parsedPrice !== null &&
      (!Number.isFinite(parsedPrice) || parsedPrice < 0)
    ) {
      toast.error("价格不能为负数");
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch(`/api/clothing/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          categories: selectedCategories,
          description: description.trim() || null,
          price: parsedPrice,
          purchase_date: purchaseDate || null,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "保存失败");
        return;
      }
      toast.success("已保存修改");
      router.push("/clothing");
    } catch {
      toast.error("保存失败，请重试");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await apiFetch(`/api/clothing/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "删除失败");
        return;
      }
      toast.success("服装已删除");
      router.push("/clothing");
    } catch {
      toast.error("删除失败，请重试");
    } finally {
      setDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-24" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="space-y-4">
        <Link
          href="/clothing"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回衣物</span>
        </Link>
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          服装不存在或已被删除
        </div>
      </div>
    );
  }

  return (
    <BlurFade className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/clothing"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回衣物</span>
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            编辑服装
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
        <div className="overflow-hidden rounded-2xl border border-border bg-muted shadow-xs">
          <img
            src={item.image_path}
            alt={item.name}
            className="aspect-square h-full w-full object-cover"
          />
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
        >
          <div className="space-y-2">
            <Label htmlFor="edit-name" required>
              名称
            </Label>
            <Input
              id="edit-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label required>分类</Label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const selected = selectedCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    aria-pressed={selected}
                    className={cn(
                      "pressable inline-flex h-8 cursor-pointer items-center rounded-lg border px-3 text-xs font-medium",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                    )}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
            {selectedCategories.length === 0 && (
              <FieldError message="至少选择一个分类" />
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="edit-price">价格（元）</Label>
              <Input
                id="edit-price"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-date">购买日期</Label>
              <Input
                id="edit-date"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description">描述</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" asChild>
              <Link href="/clothing">取消</Link>
            </Button>
            <Button
              type="submit"
              loading={saving}
              disabled={selectedCategories.length === 0}
            >
              保存修改
            </Button>
          </div>
        </form>
      </div>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>确认删除服装</DialogTitle>
            <DialogDescription>
              确定要删除“{item.name}”吗？此操作无法撤销。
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
