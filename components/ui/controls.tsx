import * as React from "react";
import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  color = "#c6f36b",
  className,
  height = "h-1.5",
}: {
  value: number;
  color?: string;
  className?: string;
  height?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-full bg-[#1d2430]",
        height,
        className
      )}
    >
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-9 w-full rounded-lg border border-line bg-[#0b0e14] px-3 py-1.5 text-sm text-[#eef2f6] placeholder:text-[#5d6776] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime/50 focus-visible:border-lime/40 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[90px] w-full rounded-lg border border-line bg-[#0b0e14] px-3 py-2 text-sm text-[#eef2f6] placeholder:text-[#5d6776] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime/50 focus-visible:border-lime/40 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-9 w-full rounded-lg border border-line bg-[#0b0e14] px-3 py-1.5 text-sm text-[#eef2f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime/50 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
