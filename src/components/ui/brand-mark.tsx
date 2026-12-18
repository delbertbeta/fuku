import { Shirt } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  showText?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function BrandMark({
  showText = true,
  size = "md",
  className,
}: BrandMarkProps) {
  const isSmall = size === "sm";

  return (
    <span
      className={cn("inline-flex items-center gap-2.5 select-none", className)}
    >
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg bg-foreground text-background shadow-xs ring-1 ring-foreground/10",
          isSmall ? "h-7 w-7" : "h-8 w-8"
        )}
      >
        <Shirt
          className={cn(isSmall ? "h-4 w-4" : "h-[18px] w-[18px]")}
          strokeWidth={1.9}
          aria-hidden="true"
        />
      </span>
      {showText && (
        <span
          className={cn(
            "font-semibold tracking-[-0.03em] text-foreground",
            isSmall ? "text-sm" : "text-[15px]"
          )}
        >
          Fuku
        </span>
      )}
    </span>
  );
}
