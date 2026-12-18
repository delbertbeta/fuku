import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const fieldBaseClass =
  "w-full rounded-lg border border-input bg-transparent dark:bg-input/30 text-sm text-foreground shadow-xs placeholder:text-muted-foreground/75 transition-[border-color,box-shadow,background-color] duration-150 focus-visible:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:text-muted-foreground disabled:opacity-60";

const fieldErrorClass =
  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20";

export interface InputProps extends ComponentProps<"input"> {
  error?: boolean;
}

export function Input({ className, error, ...props }: InputProps) {
  return (
    <input
      aria-invalid={error || undefined}
      className={cn(
        fieldBaseClass,
        "h-9 px-3",
        error && fieldErrorClass,
        className
      )}
      {...props}
    />
  );
}

export interface TextareaProps extends ComponentProps<"textarea"> {
  error?: boolean;
}

export function Textarea({ className, error, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={error || undefined}
      className={cn(
        fieldBaseClass,
        "min-h-[84px] resize-y px-3 py-2 leading-relaxed",
        error && fieldErrorClass,
        className
      )}
      {...props}
    />
  );
}

export interface LabelProps extends ComponentProps<"label"> {
  required?: boolean;
}

export function Label({
  className,
  required,
  children,
  ...props
}: LabelProps) {
  return (
    <label
      className={cn(
        "inline-flex items-center gap-1 text-sm font-medium leading-none text-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        className
      )}
      {...props}
    >
      {children}
      {required && (
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function FieldError({
  message,
  className,
}: {
  message?: string;
  className?: string;
}) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className={cn("mt-1.5 text-xs leading-snug text-destructive", className)}
    >
      {message}
    </p>
  );
}
