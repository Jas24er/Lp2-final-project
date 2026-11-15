import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Loader2 } from "lucide-react"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl text-sm font-medium whitespace-nowrap transition-[background-color,color,border-color,box-shadow,transform,opacity] duration-150 ease-[var(--ease-out)] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_16px_-6px_rgba(15,23,42,0.45)] hover:bg-primary/90",
        destructive:
          "bg-destructive text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_16px_-6px_rgba(225,29,72,0.4)] hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/75 dark:focus-visible:ring-destructive/40",
        outline:
          "border border-border bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_2px_8px_-4px_rgba(15,35,75,0.14)] backdrop-blur-sm hover:bg-white/80 hover:text-accent-foreground dark:border-white/15 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] dark:hover:bg-white/[0.12]",
        secondary:
          "bg-white/45 text-secondary-foreground border border-white/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] dark:hover:bg-white/[0.14]",
        ghost:
          "hover:bg-white/50 hover:text-accent-foreground dark:hover:bg-white/[0.08]",
        link: "text-primary underline-offset-4 hover:underline",
        liquid: "liquid-glass-btn",
        liquidPrimary: "liquid-glass-btn liquid-glass-btn-primary",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        xs: "h-6 gap-1 rounded-lg px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-xl px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-xl px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-xl",
        "icon-lg": "size-10 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  pending,
  pendingText,
  disabled,
  onPointerMove,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    pending?: boolean
    pendingText?: string
  }) {
  const Comp = asChild ? Slot.Root : "button"
  const isLiquid = variant === "liquid" || variant === "liquidPrimary"
  const hasPendingSlot = !asChild && pending !== undefined

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      disabled={disabled || Boolean(pending)}
      aria-busy={pending ? true : undefined}
      onPointerMove={(e: React.PointerEvent<HTMLButtonElement>) => {
        if (isLiquid && e.pointerType === "mouse") {
          const r = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty("--gx", `${e.clientX - r.left}px`)
          e.currentTarget.style.setProperty("--gy", `${e.clientY - r.top}px`)
        }
        onPointerMove?.(e)
      }}
      className={cn(
        buttonVariants({ variant, size, className }),
        hasPendingSlot && "relative"
      )}
      {...props}
    >
      {hasPendingSlot ? (
        <>
          <span
            className={cn(
              "inline-flex items-center justify-center gap-2 transition-[opacity,transform,filter] duration-[180ms] ease-[var(--ease-out)]",
              pending
                ? "pointer-events-none scale-95 opacity-0 blur-[2px]"
                : "scale-100 opacity-100 blur-0"
            )}
          >
            {children}
          </span>
          <span
            aria-hidden={!pending}
            className={cn(
              "pointer-events-none absolute inset-0 inline-flex items-center justify-center gap-1.5 transition-[opacity,transform,filter] duration-[180ms] ease-[var(--ease-out)]",
              pending
                ? "scale-100 opacity-100 blur-0"
                : "scale-95 opacity-0 blur-[2px]"
            )}
          >
            <Loader2 className="size-4 animate-spin [animation-duration:500ms]" />
            {pendingText ? <span className="sr-only">{pendingText}</span> : null}
          </span>
        </>
      ) : (
        children
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
