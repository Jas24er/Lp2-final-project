import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const liquidSurfaceVariants = cva(
  "relative transition-[background-color,border-color,box-shadow,backdrop-filter] duration-200 ease-[var(--ease-out)]",
  {
    variants: {
      tone: {
        card: "liquid-glass-card",
        chrome: "liquid-glass-chrome",
        elevated: "liquid-glass-elevated",
        pill: "liquid-glass-pill rounded-full",
      },
    },
    defaultVariants: {
      tone: "card",
    },
  }
)

function LiquidSurface({
  className,
  tone,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof liquidSurfaceVariants>) {
  return (
    <div
      data-slot="liquid-surface"
      className={cn(liquidSurfaceVariants({ tone }), className)}
      {...props}
    />
  )
}

export { LiquidSurface, liquidSurfaceVariants }
