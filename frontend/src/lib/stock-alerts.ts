import * as React from "react"

import { useNavigation } from "@/lib/navigation"
import {
  parseProductosFromDocument,
  type ProductoItem,
  type SsrPayload,
} from "@/lib/ssr"

const CACHE_TTL_MS = 45_000
const alertsCache = new Map<string, { items: ProductoItem[]; ts: number }>()

export function invalidateStockAlertsCache(ctx?: string) {
  if (ctx !== undefined) {
    alertsCache.delete(ctx)
  } else {
    alertsCache.clear()
  }
}

export function computeCriticalSkus(productos: ProductoItem[]): ProductoItem[] {
  return productos
    .filter((p) => p.stockDisponible <= p.stockMinimo)
    .sort((a, b) => {
      const aOut = a.stockDisponible <= 0 ? 1 : 0
      const bOut = b.stockDisponible <= 0 ? 1 : 0
      if (aOut !== bOut) return bOut - aOut
      const aRatio = a.stockDisponible / Math.max(1, a.stockMinimo)
      const bRatio = b.stockDisponible / Math.max(1, b.stockMinimo)
      return aRatio - bRatio
    })
}

export function useStockAlerts(data: SsrPayload) {
  const { navVersion } = useNavigation()
  const [fetchState, setFetchState] = React.useState<{
    ctx: string
    navVersion: number
    items: ProductoItem[]
    done: boolean
  }>({ ctx: "", navVersion: -1, items: [], done: false })

  const ssrPresent =
    typeof document !== "undefined" && Boolean(document.getElementById("stoncks-ssr"))

  const hasDirectCatalog =
    data.page === "productos" || (!ssrPresent && data.productos.length > 0)

  // Sincronizar caché cuando estamos en /productos
  React.useEffect(() => {
    if (data.page === "productos") {
      alertsCache.set(data.ctx, { items: data.productos, ts: Date.now() })
    }
  }, [data.page, data.ctx, data.productos, navVersion])

  React.useEffect(() => {
    if (hasDirectCatalog || !ssrPresent) return
    let active = true

    const cached = alertsCache.get(data.ctx)
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS && !data.flashSuccess) {
      queueMicrotask(() => {
        if (active) {
          setFetchState({
            ctx: data.ctx,
            navVersion,
            items: cached.items,
            done: true,
          })
        }
      })
      return () => {
        active = false
      }
    }

    fetch(`${data.ctx}/productos`, { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? res.text() : ""))
      .then((html) => {
        if (!active) return
        const items = html
          ? parseProductosFromDocument(new DOMParser().parseFromString(html, "text/html"))
          : []
        alertsCache.set(data.ctx, { items, ts: Date.now() })
        setFetchState({ ctx: data.ctx, navVersion, items, done: true })
      })
      .catch(() => {
        if (active) {
          setFetchState({ ctx: data.ctx, navVersion, items: [], done: true })
        }
      })

    return () => {
      active = false
    }
  }, [hasDirectCatalog, ssrPresent, data.ctx, data.flashSuccess, navVersion])

  const refresh = React.useCallback(() => {
    alertsCache.delete(data.ctx)
    if (typeof document === "undefined" || !document.getElementById("stoncks-ssr")) {
      return
    }
    fetch(`${data.ctx}/productos`, { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? res.text() : ""))
      .then((html) => {
        const items = html
          ? parseProductosFromDocument(new DOMParser().parseFromString(html, "text/html"))
          : []
        alertsCache.set(data.ctx, { items, ts: Date.now() })
        setFetchState({ ctx: data.ctx, navVersion, items, done: true })
      })
      .catch(() => {
        // ignore manual refresh error
      })
  }, [data.ctx, navVersion])

  const fetchedForCurrent =
    fetchState.done &&
    fetchState.ctx === data.ctx &&
    fetchState.navVersion === navVersion

  const sourceProductos = React.useMemo(() => {
    if (hasDirectCatalog) return data.productos
    if (fetchedForCurrent) return fetchState.items
    return []
  }, [hasDirectCatalog, data.productos, fetchedForCurrent, fetchState.items])

  const criticalSkus = React.useMemo(
    () => computeCriticalSkus(sourceProductos),
    [sourceProductos]
  )

  const outCount = React.useMemo(
    () => criticalSkus.filter((p) => p.stockDisponible <= 0).length,
    [criticalSkus]
  )
  const lowCount = criticalSkus.length - outCount

  const useHomeFallback =
    data.page === "home" && !hasDirectCatalog && !fetchedForCurrent

  return {
    criticalSkus,
    outCount: useHomeFallback ? data.resumenStock.agotados : outCount,
    lowCount: useHomeFallback ? data.resumenStock.stockBajo : lowCount,
    totalAlerts: useHomeFallback
      ? data.resumenStock.agotados + data.resumenStock.stockBajo
      : criticalSkus.length,
    loading: !hasDirectCatalog && ssrPresent && !fetchedForCurrent,
    refresh,
  }
}
