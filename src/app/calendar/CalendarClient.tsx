"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BlurFade } from "@/components/magicui/blur-fade";
import { cn } from "@/lib/utils";

const monthFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const displayFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "short",
});

const weekdayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Shanghai",
  weekday: "short",
});

const weekdayMap: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const weekdayLabels = ["一", "二", "三", "四", "五", "六", "日"];

type CalendarEntry = {
  date: string;
  outfit_id: number;
  name: string;
  description: string | null;
  preview_images?: string[];
};

type OutfitOption = {
  id: number;
  name: string;
};

type MonthState = {
  year: number;
  month: number;
};

function getShanghaiMonth(date: Date): MonthState {
  const parts = monthFormatter.formatToParts(date);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return { year, month };
}

function getShanghaiDate(date: Date): string {
  return dateFormatter.format(date);
}

function getShanghaiWeekday(date: Date): number {
  const label = weekdayFormatter.format(date);
  return weekdayMap[label] ?? 0;
}

function getMonthString(monthState: MonthState): string {
  return `${monthState.year}-${String(monthState.month).padStart(2, "0")}`;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function formatDisplayDate(date: string): string {
  if (!date) return "";
  const dateValue = new Date(`${date}T00:00:00+08:00`);
  return displayFormatter.format(dateValue);
}

function parseMonthQuery(value: string | null): MonthState | null {
  if (!value) return null;
  const match = value.match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month)) return null;
  if (month < 1 || month > 12) return null;
  return { year, month };
}

export default function CalendarClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dateParam = searchParams.get("date");
  const queryMonth = useMemo(() => parseMonthQuery(dateParam), [dateParam]);

  const todayDate = useMemo(() => getShanghaiDate(new Date()), []);
  const todayMonth = useMemo(() => getShanghaiMonth(new Date()), []);

  const [currentMonth, setCurrentMonth] = useState<MonthState>(
    () => queryMonth ?? todayMonth
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const initialMonthStr = getMonthString(queryMonth ?? todayMonth);
    return todayDate.startsWith(initialMonthStr)
      ? todayDate
      : `${initialMonthStr}-01`;
  });
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [outfits, setOutfits] = useState<OutfitOption[]>([]);
  const [selectedOutfit, setSelectedOutfit] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);

  const monthString = getMonthString(currentMonth);
  const isCurrentMonthToday =
    currentMonth.year === todayMonth.year &&
    currentMonth.month === todayMonth.month;

  const entriesByDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const entry of entries) {
      const list = map.get(entry.date);
      if (list) {
        list.push(entry);
      } else {
        map.set(entry.date, [entry]);
      }
    }
    return map;
  }, [entries]);

  const selectedEntries = useMemo(
    () => entriesByDate.get(selectedDate) || [],
    [entriesByDate, selectedDate]
  );

  const availableOutfits = useMemo(() => {
    const taken = new Set(selectedEntries.map((entry) => entry.outfit_id));
    return outfits.filter((outfit) => !taken.has(outfit.id));
  }, [outfits, selectedEntries]);

  useEffect(() => {
    let active = true;
    apiFetch("/api/outfits")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setOutfits(data.outfits || []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (queryMonth) {
      setCurrentMonth((prev) =>
        prev.year === queryMonth.year && prev.month === queryMonth.month
          ? prev
          : queryMonth
      );
    }
  }, [queryMonth]);

  const loadMonthEntries = useCallback(async (month: string) => {
    setLoading(true);
    try {
      const response = await apiFetch(`/api/calendar?month=${month}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "加载日历失败");
      }
      setEntries(data.entries || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "加载日历失败");
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const defaultDate = todayDate.startsWith(monthString)
      ? todayDate
      : `${monthString}-01`;
    setSelectedDate(defaultDate);
    setSelectedOutfit("");
    void loadMonthEntries(monthString);
  }, [monthString, todayDate, loadMonthEntries]);

  const navigateMonth = (next: MonthState) => {
    setCurrentMonth(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set("date", getMonthString(next));
    router.replace(`/calendar?${params.toString()}`);
  };

  const handlePrevMonth = () => {
    const { year, month } = currentMonth;
    navigateMonth(
      month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 }
    );
  };

  const handleNextMonth = () => {
    const { year, month } = currentMonth;
    navigateMonth(
      month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 }
    );
  };

  const handleJumpToday = () => {
    if (!isCurrentMonthToday) {
      navigateMonth(todayMonth);
    }
    setSelectedDate(todayDate);
    setSelectedOutfit("");
  };

  const handleAddOutfit = async () => {
    if (!selectedOutfit) return;
    setMutating(true);
    try {
      const response = await apiFetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          outfit_id: Number(selectedOutfit),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "添加失败");
        return;
      }
      setSelectedOutfit("");
      toast.success("已添加到当日穿搭");
      await loadMonthEntries(monthString);
    } catch {
      toast.error("添加失败，请重试");
    } finally {
      setMutating(false);
    }
  };

  const handleRemoveOutfit = async (outfitId: number) => {
    setMutating(true);
    try {
      const response = await apiFetch("/api/calendar", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          outfit_id: outfitId,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "移除失败");
        return;
      }
      toast.success("已移除穿搭");
      await loadMonthEntries(monthString);
    } catch {
      toast.error("移除失败，请重试");
    } finally {
      setMutating(false);
    }
  };

  const daysInMonth = getDaysInMonth(currentMonth.year, currentMonth.month);
  const firstDate = new Date(
    Date.UTC(currentMonth.year, currentMonth.month - 1, 1)
  );
  const firstWeekday = getShanghaiWeekday(firstDate);
  const startOffset = (firstWeekday + 6) % 7;
  const cells = Array.from({ length: startOffset + daysInMonth }, (_, idx) => {
    if (idx < startOffset) return null;
    const day = idx - startOffset + 1;
    return `${monthString}-${String(day).padStart(2, "0")}`;
  });

  return (
    <BlurFade className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          日历
        </h1>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleJumpToday}
            disabled={isCurrentMonthToday && selectedDate === todayDate}
          >
            今天
          </Button>
          <div className="inline-flex items-center rounded-lg border border-border bg-card p-0.5 shadow-xs">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="上个月"
              className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-28 px-2 text-center text-sm font-medium text-foreground tabular-nums">
              {currentMonth.year}年{currentMonth.month}月
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="下个月"
              className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Month Grid */}
        <div className="rounded-2xl border border-border bg-card p-3 shadow-xs sm:p-4">
          <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground sm:gap-1.5">
            {weekdayLabels.map((label) => (
              <div key={label} className="py-1.5">
                {label}
              </div>
            ))}
          </div>

          {loading ? (
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {Array.from({ length: 35 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl sm:h-20" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {cells.map((date, idx) => {
                if (!date) {
                  return <div key={`empty-${idx}`} className="h-14 sm:h-20" />;
                }
                const day = Number(date.split("-")[2]);
                const dayEntries = entriesByDate.get(date) || [];
                const isSelected = selectedDate === date;
                const isToday = date === todayDate;

                return (
                  <button
                    key={date}
                    type="button"
                    onClick={() => {
                      setSelectedDate(date);
                      setSelectedOutfit("");
                    }}
                    aria-pressed={isSelected}
                    className={cn(
                      "pressable flex h-14 cursor-pointer flex-col items-center justify-between rounded-xl border p-1.5 text-left transition-colors sm:h-20 sm:items-stretch sm:p-2",
                      isSelected
                        ? "border-primary bg-secondary/80"
                        : "border-transparent bg-background hover:border-border hover:bg-secondary/40"
                    )}
                  >
                    <div className="flex w-full items-center justify-center sm:justify-between">
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                          isToday
                            ? "bg-primary text-primary-foreground font-semibold"
                            : isSelected
                              ? "text-foreground font-semibold"
                              : "text-foreground"
                        )}
                      >
                        {day}
                      </span>
                      {dayEntries.length > 0 && (
                        <span className="hidden text-[10px] font-medium text-muted-foreground tabular-nums sm:inline">
                          {dayEntries.length}
                        </span>
                      )}
                    </div>

                    {/* Mobile dot indicator */}
                    <div className="flex items-center justify-center gap-0.5 sm:hidden">
                      {dayEntries.slice(0, 3).map((entry) => (
                        <span
                          key={`${entry.outfit_id}-${entry.date}`}
                          className="h-1.5 w-1.5 rounded-full bg-foreground/75"
                        />
                      ))}
                    </div>

                    {/* Desktop outfit names */}
                    <div className="hidden space-y-0.5 overflow-hidden sm:block">
                      {dayEntries.slice(0, 2).map((entry) => (
                        <div
                          key={`${entry.outfit_id}-${entry.date}`}
                          className="truncate rounded bg-secondary px-1 py-0.5 text-[10px] leading-tight text-foreground"
                        >
                          {entry.name}
                        </div>
                      ))}
                      {dayEntries.length > 2 && (
                        <div className="px-1 text-[10px] text-muted-foreground tabular-nums">
                          +{dayEntries.length - 2}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Day Detail Panel */}
        <div className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3.5">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                {formatDisplayDate(selectedDate)}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                {selectedEntries.length} 套穿搭
              </p>
            </div>
            {selectedDate === todayDate && (
              <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-foreground">
                今天
              </span>
            )}
          </div>

          <div className="flex-1 space-y-3">
            {selectedEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-10 text-center">
                <CalendarDays
                  className="mb-2 h-5 w-5 text-muted-foreground"
                  strokeWidth={1.75}
                />
                <p className="text-sm text-muted-foreground">当日暂无穿搭</p>
              </div>
            ) : (
              selectedEntries.map((entry) => (
                <div
                  key={`${entry.outfit_id}-${entry.date}`}
                  className="rounded-xl border border-border bg-background p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/outfits/${entry.outfit_id}`}
                      className="min-w-0 flex-1 hover:underline"
                    >
                      <p className="truncate text-sm font-medium text-foreground">
                        {entry.name}
                      </p>
                      {entry.description && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {entry.description}
                        </p>
                      )}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleRemoveOutfit(entry.outfit_id)}
                      disabled={mutating}
                      aria-label={`移除 ${entry.name}`}
                      className="pressable inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {entry.preview_images && entry.preview_images.length > 0 && (
                    <Link
                      href={`/outfits/${entry.outfit_id}`}
                      className="mt-2.5 flex flex-wrap gap-1.5"
                    >
                      {entry.preview_images.map((image, index) => (
                        <div
                          key={`${entry.outfit_id}-${image}-${index}`}
                          className="h-14 w-14 overflow-hidden rounded-lg border border-border bg-muted"
                        >
                          <img
                            src={image}
                            alt={entry.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </Link>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <div className="flex gap-2">
              <select
                value={selectedOutfit}
                onChange={(e) => setSelectedOutfit(e.target.value)}
                disabled={availableOutfits.length === 0 || mutating}
                aria-label="选择要添加的穿搭"
                className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/15 disabled:opacity-60"
              >
                <option value="">
                  {availableOutfits.length === 0
                    ? outfits.length === 0
                      ? "暂无可选穿搭"
                      : "已添加全部穿搭"
                    : "选择穿搭..."}
                </option>
                {availableOutfits.map((outfit) => (
                  <option key={outfit.id} value={outfit.id}>
                    {outfit.name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="md"
                onClick={handleAddOutfit}
                loading={mutating}
                disabled={!selectedOutfit}
              >
                <Plus className="h-4 w-4" />
                <span>添加</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </BlurFade>
  );
}
