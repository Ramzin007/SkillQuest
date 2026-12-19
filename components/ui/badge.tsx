import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default: "border-lineStrong bg-[#242b52] text-[#dce3fa]",
        lime: "border-[#9be931]/40 bg-[#9be931]/15 text-[#c7ff6b]",
        blue: "border-[#29b6f6]/40 bg-[#29b6f6]/15 text-[#75d4ff]",
        violet: "border-[#c084fc]/40 bg-[#c084fc]/15 text-[#dcb8ff]",
        orange: "border-[#ff9600]/40 bg-[#ff9600]/15 text-[#ffc166]",
        emerald: "border-emerald-400/40 bg-emerald-400/15 text-emerald-200",
        rose: "border-rose-400/40 bg-rose-400/15 text-rose-200",
        amber: "border-[#ffc800]/45 bg-[#ffc800]/15 text-[#ffe169]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
