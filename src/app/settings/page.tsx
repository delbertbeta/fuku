"use client";

import { useEffect, useState } from "react";
import { Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { BlurFade } from "@/components/magicui/blur-fade";

type Category = {
  id: number;
  name: string;
  is_system: number;
  item_count?: number;
};

export default function SettingsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadCategories = async () => {
    try {
      const response = await apiFetch("/api/categories");
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "加载分类失败");
      }
      setCategories(data.categories || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "加载分类失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    setAdding(true);
    try {
      const response = await apiFetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(
          response.status === 409 ? "该分类已存在" : data.error || "添加失败"
        );
        return;
      }
      setNewCategoryName("");
      toast.success(`已添加分类“${trimmed}”`);
      await loadCategories();
    } catch {
      toast.error("添加失败，请重试");
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    setDeletingId(category.id);
    try {
      const response = await apiFetch(`/api/categories/${category.id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "删除失败");
        return;
      }
      toast.success(`已删除分类“${category.name}”`);
      setConfirmDeleteId(null);
      await loadCategories();
    } catch {
      toast.error("删除失败，请重试");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <BlurFade className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
        分类设置
      </h1>

      <form onSubmit={handleAddCategory} className="flex gap-2">
        <Input
          type="text"
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          placeholder="输入自定义分类名称"
          maxLength={50}
          disabled={adding}
          className="flex-1"
        />
        <Button
          type="submit"
          loading={adding}
          disabled={!newCategoryName.trim()}
        >
          <Plus className="h-4 w-4" />
          <span>添加</span>
        </Button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        {loading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-between px-4 py-3.5"
              >
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-7 w-14 rounded-md" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Tag className="mb-2 h-5 w-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">暂无分类</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {categories.map((category) => {
              const count = category.item_count ?? 0;
              const isSystem = category.is_system === 1;
              const isConfirming = confirmDeleteId === category.id;
              const isDeleting = deletingId === category.id;

              return (
                <div
                  key={category.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="truncate text-sm font-medium text-foreground">
                      {category.name}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {count} 件
                    </span>
                    {isSystem && (
                      <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        系统
                      </span>
                    )}
                  </div>

                  {!isSystem && (
                    <div className="flex items-center gap-2">
                      {isConfirming ? (
                        <>
                          {count > 0 && (
                            <span className="text-xs text-muted-foreground">
                              衣物将移至未分类
                            </span>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            loading={isDeleting}
                            onClick={() => handleDeleteCategory(category)}
                          >
                            确认删除
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            取消
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={deletingId !== null}
                          onClick={() => setConfirmDeleteId(category.id)}
                          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>删除</span>
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </BlurFade>
  );
}
