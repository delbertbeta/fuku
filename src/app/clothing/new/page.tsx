"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { BlurFade } from "@/components/magicui/blur-fade";
import { cn } from "@/lib/utils";

type Category = {
  id: number;
  name: string;
};

export default function ClothingNewPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let active = true;
    apiFetch("/api/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const loaded: Category[] = data.categories || [];
        setCategories(loaded);
        if (loaded.length > 0) {
          setSelectedCategories([loaded[0].id]);
        }
      })
      .catch(() => {
        if (active) toast.error("加载分类失败");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!image) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const toggleCategory = (categoryId: number) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("请输入服装名称");
      return;
    }
    if (!image) {
      toast.error("请上传服装图片");
      return;
    }
    if (selectedCategories.length === 0) {
      toast.error("至少选择一个分类");
      return;
    }

    setSubmitting(true);
    const formData = new FormData();
    formData.append("image", image);
    formData.append("name", name.trim());
    selectedCategories.forEach((categoryId) => {
      formData.append("categories", String(categoryId));
    });
    if (description.trim()) formData.append("description", description.trim());
    if (price.trim() !== "") formData.append("price", price.trim());
    if (purchaseDate) formData.append("purchase_date", purchaseDate);

    try {
      const response = await apiFetch("/api/clothing", {
        method: "POST",
        body: formData,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "保存失败");
        return;
      }
      toast.success("服装已添加");
      router.push("/clothing");
    } catch {
      toast.error("保存失败，请重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BlurFade className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <Link
          href="/clothing"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回衣物</span>
        </Link>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          添加服装
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
      >
        <div className="space-y-2">
          <Label htmlFor="clothing-image" required>
            图片
          </Label>
          {previewUrl ? (
            <div className="relative aspect-square max-w-xs overflow-hidden rounded-xl border border-border bg-muted">
              <img
                src={previewUrl}
                alt="预览"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setImage(null)}
                aria-label="移除图片"
                className="pressable absolute top-2 right-2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-background/90 text-foreground shadow-xs backdrop-blur-xs hover:bg-background"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="clothing-image"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-10 text-center transition-colors hover:border-foreground/30 hover:bg-muted/70"
            >
              <ImagePlus
                className="h-6 w-6 text-muted-foreground"
                strokeWidth={1.75}
              />
              <span className="text-sm font-medium text-foreground">
                选择图片
              </span>
              <span className="text-xs text-muted-foreground">
                支持 JPG、PNG、WebP
              </span>
            </label>
          )}
          <input
            id="clothing-image"
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files?.[0] || null)}
            className="sr-only"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="clothing-name" required>
            名称
          </Label>
          <Input
            id="clothing-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：黑色羊毛大衣"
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
            <Label htmlFor="clothing-price">价格（元）</Label>
            <Input
              id="clothing-price"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              className="tabular-nums"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="clothing-date">购买日期</Label>
            <Input
              id="clothing-date"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="clothing-description">描述</Label>
          <Textarea
            id="clothing-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="材质、尺码或搭配备注"
            rows={3}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="outline" asChild>
            <Link href="/clothing">取消</Link>
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={!image || selectedCategories.length === 0}
          >
            保存
          </Button>
        </div>
      </form>
    </BlurFade>
  );
}
