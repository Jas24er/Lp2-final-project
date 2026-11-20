import { CircleHelp } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { AUTH_HELP_ITEMS } from "@/lib/onboarding-content"
import type { PageKey } from "@/lib/ssr"
import { cn } from "@/lib/utils"

export function AuthHelpDialog({
  open,
  onOpenChange,
  activePage,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  activePage: PageKey
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold sm:text-lg">
            <CircleHelp className="size-4.5 text-primary" />
            <span>¿Cómo empezar en stoNcks?</span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Guía rápida para crear tu empresa, verificar tu acceso o ingresar con una cuenta creada por tu administrador.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {AUTH_HELP_ITEMS.map((item) => {
            const highlighted = item.pages.includes(activePage)
            return (
              <div
                key={item.id}
                className={cn(
                  "rounded-2xl border p-3.5 transition-colors",
                  highlighted
                    ? "border-primary/40 bg-white/70 dark:bg-white/[0.08]"
                    : "border-border/70 bg-white/40 dark:bg-white/[0.04]"
                )}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-foreground sm:text-[13px]">
                    {item.title}
                  </p>
                  <Badge
                    variant={highlighted ? "default" : "secondary"}
                    className="shrink-0 text-[10px]"
                  >
                    {item.badge}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-foreground/85">
                  {item.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="liquidPrimary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
