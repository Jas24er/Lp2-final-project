import * as React from "react"
import {
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Package,
  RefreshCw,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useNavigation } from "@/lib/navigation"
import type { SsrPayload } from "@/lib/ssr"
import { useStockAlerts } from "@/lib/stock-alerts"
import { cn } from "@/lib/utils"

export function StockAlertsBell({
  data,
  variant,
  collapsed = false,
}: {
  data: SsrPayload
  variant: "topbar" | "sidebar"
  collapsed?: boolean
}) {
  const { navigate } = useNavigation()
  const { criticalSkus, outCount, lowCount, totalAlerts, loading, refresh } =
    useStockAlerts(data)

  const [open, setOpen] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  const badgeColor =
    outCount > 0 ? "bg-rose-500 text-white" : "bg-amber-500 text-white"

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative",
        variant === "sidebar" && !collapsed && "w-full"
      )}
    >
      {variant === "topbar" ? (
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => setOpen((v) => !v)}
          className="relative rounded-full"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={`Alertas de stock (${totalAlerts})`}
          title={
            totalAlerts > 0
              ? `${totalAlerts} alerta(s) de inventario`
              : "Alertas de stock"
          }
        >
          <Bell className="size-4 text-muted-foreground" />
          {totalAlerts > 0 && (
            <span
              className={cn(
                "absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold shadow-xs",
                badgeColor
              )}
            >
              {totalAlerts > 99 ? "99+" : totalAlerts}
            </span>
          )}
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="dialog"
          title={
            totalAlerts > 0
              ? `Alertas de stock (${totalAlerts})`
              : "Alertas de stock"
          }
          aria-label={`Alertas de stock (${totalAlerts})`}
          className={cn(
            "relative flex items-center rounded-xl border text-xs font-medium transition-[border-color,background-color,color] duration-150 ease-[var(--ease-out)]",
            open
              ? "border-border/60 bg-white/55 text-foreground dark:bg-white/[0.08]"
              : "border-transparent text-muted-foreground hover:border-border/60 hover:bg-white/50 hover:text-foreground dark:hover:bg-white/[0.07]",
            collapsed
              ? "size-9 justify-center"
              : "h-8.5 w-full justify-between px-2.5"
          )}
        >
          <span className="flex items-center gap-2">
            <Bell className="size-4 shrink-0" />
            {!collapsed && <span>Alertas de stock</span>}
          </span>
          {totalAlerts > 0 &&
            (collapsed ? (
              <span
                className={cn(
                  "absolute top-1.5 right-1.5 size-2 rounded-full",
                  outCount > 0 ? "bg-rose-500" : "bg-amber-500"
                )}
              />
            ) : (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold tabular-nums",
                  badgeColor
                )}
              >
                {totalAlerts > 99 ? "99+" : totalAlerts}
              </span>
            ))}
        </button>
      )}

      {/* Popover Liquid Glass */}
      {open && (
        <div
          role="dialog"
          aria-label="Centro de alertas de inventario"
          className={cn(
            "liquid-glass-elevated absolute z-50 w-[min(360px,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border text-popover-foreground",
            variant === "topbar"
              ? "top-full right-0 mt-2"
              : "bottom-0 left-full ml-2"
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3.5 py-3">
            <div>
              <p className="text-xs font-bold text-foreground">
                Alertas de inventario
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {outCount > 0 && (
                  <Badge
                    variant="outline"
                    className="border-rose-500/30 bg-rose-500/10 px-1.5 py-0 text-[10px] text-rose-700 dark:text-rose-300"
                  >
                    {outCount} agotado{outCount === 1 ? "" : "s"}
                  </Badge>
                )}
                {lowCount > 0 && (
                  <Badge
                    variant="outline"
                    className="border-amber-500/30 bg-amber-500/10 px-1.5 py-0 text-[10px] text-amber-700 dark:text-amber-300"
                  >
                    {lowCount} stock bajo
                  </Badge>
                )}
                {totalAlerts === 0 && !loading && (
                  <span className="text-[11px] text-muted-foreground">
                    Sin pendientes críticos
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={refresh}
              title="Actualizar alertas"
              aria-label="Actualizar alertas"
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RefreshCw
                className={cn("size-3.5", loading && "animate-spin")}
              />
            </button>
          </div>

          <div className="max-h-[300px] overflow-y-auto p-2">
            {loading ? (
              <div className="space-y-2 p-1">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ) : criticalSkus.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="mb-2 size-7 text-emerald-500" />
                <p className="text-xs font-semibold text-foreground">
                  Todo el stock está saludable
                </p>
                <p className="mt-0.5 max-w-[230px] text-[11px] text-muted-foreground">
                  Ningún SKU se encuentra agotado ni por debajo de su mínimo.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {criticalSkus.map((sku) => {
                  const isOut = sku.stockDisponible <= 0
                  const targetStock =
                    sku.stockMinimo > 0 ? sku.stockMinimo * 2 : 10
                  const suggestedQty = Math.max(
                    1,
                    targetStock - sku.stockDisponible
                  )
                  const restockParams = new URLSearchParams({
                    nuevo: "1",
                    tipo: "Entrada",
                    idProducto: sku.id,
                    cant: String(suggestedQty),
                    motivo: `Reposición de stock (${sku.codigoSKU})`,
                  })

                  return (
                    <div
                      key={sku.id || sku.codigoSKU}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-border/60 bg-white/40 px-2.5 py-2 transition-colors hover:bg-white/65 dark:bg-white/[0.03] dark:hover:bg-white/[0.07]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            isOut ? "bg-rose-500" : "bg-amber-500"
                          )}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-foreground">
                            {sku.nombre}
                          </p>
                          <p className="font-mono text-[10px] text-muted-foreground">
                            {sku.codigoSKU} ·{" "}
                            <span
                              className={cn(
                                "font-semibold",
                                isOut
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-amber-600 dark:text-amber-400"
                              )}
                            >
                              {sku.stockDisponible}/{sku.stockMinimo}
                            </span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false)
                          navigate(
                            `${data.ctx}/movimientos?${restockParams.toString()}`
                          )
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-white/75 px-2 py-1 text-[10px] font-semibold text-foreground transition-colors hover:bg-white dark:bg-white/[0.1] dark:hover:bg-white/[0.18]"
                      >
                        <span>Reabastecer</span>
                        <ArrowUpRight className="size-3" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border/70 bg-white/30 px-3.5 py-2 dark:bg-white/[0.03]">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                navigate(`${data.ctx}/productos`)
              }}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground hover:underline"
            >
              <Package className="size-3.5 text-muted-foreground" />
              <span>Ver catálogo completo →</span>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] text-muted-foreground hover:text-foreground"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
