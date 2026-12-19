import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-questBlue/70 disabled:pointer-events-none disabled:opacity-50 active:translate-y-[2px]",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-b from-[#a7f143] to-[#68d90f] text-[#102100] border-b-[3px] border-b-[#3e9400] hover:brightness-105 shadow-[0_8px_20px_-10px_rgba(104,217,15,0.6)] active:border-b-0",
        secondary:
          "bg-[#252c52] text-[#f3f6ff] border border-lineStrong border-b-[3px] border-b-[#191e38] hover:bg-[#2d3663] active:border-b",
        blue:
          "bg-gradient-to-b from-[#45c4ff] to-[#1aa2eb] text-[#051a2a] border-b-[3px] border-b-[#0d6fa6] hover:brightness-105 active:border-b-0",
        outline:
          "border border-lineStrong bg-transparent text-[#dce3fa] hover:bg-[#22284a] hover:text-white",
        ghost: "text-[#a9b4da] hover:bg-[#22284a] hover:text-white active:translate-y-0",
        danger:
          "bg-rose-500/20 text-rose-200 border border-rose-400/40 border-b-[3px] border-b-rose-700/50 hover:bg-rose-500/30 active:border-b",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8.5 rounded-lg px-3.5 py-1.5 text-xs",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
