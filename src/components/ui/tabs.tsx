"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
}

const TAB_SPRING = {
  type: "spring" as const,
  duration: 0.32,
  bounce: 0.14,
};

interface SegmentedTabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  layoutId: string;
  className?: string;
}

export function SegmentedTabs({
  items,
  value,
  onChange,
  layoutId,
  className,
}: SegmentedTabsProps) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0 } : TAB_SPRING;

  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted p-1",
        className
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-[color] duration-150",
              active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={transition}
                className="absolute inset-0 rounded-md bg-background shadow-xs ring-1 ring-border/60 dark:bg-card dark:ring-white/10"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge !== "" && (
                <span
                  className={cn(
                    "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-medium tabular-nums",
                    active
                      ? "bg-muted text-foreground"
                      : "bg-background/70 text-muted-foreground"
                  )}
                >
                  {item.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
