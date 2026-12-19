import * as React from "react";
import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  color = "#9be931",
  className,
  height = "h-2.5",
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
        "w-full overflow-hidden rounded-full bg-[#11152b] ring-1 ring-inset ring-white/5",
        height,
        className
      )}
    >
      <div
        className="h-full rounded-full transition-all duration-500 ease-out relative"
        style={{ width: `${pct}%`, backgroundColor: color }}
      >
        <div className="absolute inset-x-1 top-0.5 h-[30%] rounded-full bg-white/30" />
      </div>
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
      "flex h-10 w-full rounded-xl border border-line bg-[#11152b] px-3.5 py-2 text-sm text-[#f3f6ff] placeholder:text-[#6e7aa8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-questBlue/60 focus-visible:border-questBlue/60 disabled:cursor-not-allowed disabled:opacity-50",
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
      "flex min-h-[96px] w-full rounded-xl border border-line bg-[#11152b] px-3.5 py-2.5 text-sm text-[#f3f6ff] placeholder:text-[#6e7aa8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-questBlue/60 focus-visible:border-questBlue/60 disabled:cursor-not-allowed disabled:opacity-50",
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
      "flex h-10 w-full rounded-xl border border-line bg-[#11152b] px-3.5 py-2 text-sm text-[#f3f6ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-questBlue/60 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
