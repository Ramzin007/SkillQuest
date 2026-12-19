import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-line bg-[#161c26] text-[#c7d1de]",
        lime: "border-lime/30 bg-lime/10 text-lime",
        blue: "border-[#91a5ff]/30 bg-[#91a5ff]/10 text-[#91a5ff]",
        violet: "border-[#b49aff]/30 bg-[#b49aff]/10 text-[#b49aff]",
        orange: "border-[#f4aa72]/30 bg-[#f4aa72]/10 text-[#f4aa72]",
        emerald: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
        rose: "border-rose-400/30 bg-rose-400/10 text-rose-300",
        amber: "border-amber-400/30 bg-amber-400/10 text-amber-300",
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
