import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Chart from "chart.js/auto"
import gsap from "gsap"
import {
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Package,
  PieChart,
  Printer,
  Users,
  Warehouse,
} from "lucide-react"

import { AppShell } from "@/components/AppShell"
import { useTheme } from "@/components/theme-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CustomizableSlot, useCustomization } from "@/lib/customization"
import {
  parseProductosFromDocument,
  type ProductoItem,
  type SsrPayload,
} from "@/lib/ssr"

const MONOCHROME_PRIMARIES = new Set([
  "#18181b",
  "#fafafa",
  "#09090b",
  "#27272a",
])

interface ChartTheme {
  textColor: string
  gridColor: string
  cardBg: string
  tooltipBg: string
  tooltipTitle: string
  tooltipBody: string
  tooltipBorder: string
  exitsColor: string
  exitsHover: string
  sliceColors: string[]
}

function syncDoughnutTheme(chart: Chart, theme: ChartTheme) {
  const ds = chart.data.datasets[0]
  if (ds) {
    const count = ds.data.length
    ds.backgroundColor = Array.from(
      { length: count },
      (_, i) => theme.sliceColors[i % theme.sliceColors.length]
    )
    ;(ds as { borderColor?: string }).borderColor = theme.cardBg
  }
  const tooltip = chart.options.plugins?.tooltip
  if (tooltip) {
    tooltip.backgroundColor = theme.tooltipBg
    tooltip.titleColor = theme.tooltipTitle
    tooltip.bodyColor = theme.tooltipBody
    tooltip.borderColor = theme.tooltipBorder
  }
  chart.update("none")
}

function syncTrendTheme(chart: Chart, theme: ChartTheme) {
  const exitsDs = chart.data.datasets[1]
  if (exitsDs) {
    exitsDs.backgroundColor = theme.exitsColor
    exitsDs.hoverBackgroundColor = theme.exitsHover
  }
  const scales = chart.options.scales as
    | {
        y?: { grid?: { color?: string }; ticks?: { color?: string } }
        x?: { ticks?: { color?: string } }
      }
    | undefined
  if (scales?.y?.grid) scales.y.grid.color = theme.gridColor
  if (scales?.y?.ticks) scales.y.ticks.color = theme.textColor
  if (scales?.x?.ticks) scales.x.ticks.color = theme.textColor
  const tooltip = chart.options.plugins?.tooltip
  if (tooltip) {
    tooltip.backgroundColor = theme.tooltipBg
    tooltip.titleColor = theme.tooltipTitle
    tooltip.bodyColor = theme.tooltipBody
    tooltip.borderColor = theme.tooltipBorder
  }
  chart.update("none")
}

export function HomePage({ data }: { data: SsrPayload }) {
  const { resolvedTheme } = useTheme()
  const { activePrimaryHex } = useCustomization()
  const isAdmin = data.usuario.nombreRol === "Administrador"
  const gridRef = useRef<HTMLDivElement>(null)
  const pastelCanvasRef = useRef<HTMLCanvasElement>(null)
  const tendenciaCanvasRef = useRef<HTMLCanvasElement>(null)
  const pastelChartRef = useRef<Chart | null>(null)
  const tendenciaChartRef = useRef<Chart | null>(null)
  const formCatRef = useRef<HTMLFormElement>(null)
  const formPeriodoRef = useRef<HTMLFormElement>(null)

  const [sliceState, setSliceState] = useState<{
    key: typeof data.pastel
    hidden: Record<number, boolean>
  }>({ key: data.pastel, hidden: {} })
  const [datasetState, setDatasetState] = useState<{
    key: typeof data.tendencia
    hidden: Record<number, boolean>
  }>({ key: data.tendencia, hidden: {} })

  const hiddenSlices = useMemo(
    () => (sliceState.key === data.pastel ? sliceState.hidden : {}),
    [sliceState, data.pastel]
  )
  const hiddenDatasets = useMemo(
    () => (datasetState.key === data.tendencia ? datasetState.hidden : {}),
    [datasetState, data.tendencia]
  )

  const setHiddenSlices = (
    updater: (prev: Record<number, boolean>) => Record<number, boolean>
  ) => {
    setSliceState((prev) => ({
      key: data.pastel,
      hidden: updater(prev.key === data.pastel ? prev.hidden : {}),
    }))
  }

  const setHiddenDatasets = (
    updater: (prev: Record<number, boolean>) => Record<number, boolean>
  ) => {
    setDatasetState((prev) => ({
      key: data.tendencia,
      hidden: updater(prev.key === data.tendencia ? prev.hidden : {}),
    }))
  }

  const [alertsFetchState, setAlertsFetchState] = useState<{
    ctx: string
    items: ProductoItem[]
    done: boolean
  }>({ ctx: "", items: [], done: false })

  const isDark = resolvedTheme === "dark"
  const okCount = data.resumenStock.stockTotal
  const warnCount = data.resumenStock.stockBajo
  const dangerCount = data.resumenStock.agotados
  const totalAlerts = warnCount + dangerCount
  const okWeight = okCount > 0 ? Math.max(1, Math.round(okCount / 10)) : 0
  const sumWeight = okWeight + totalAlerts
  const pOk = sumWeight > 0 ? Math.round((okWeight / sumWeight) * 100) : 0
  const pWarn = sumWeight > 0 ? Math.round((warnCount / sumWeight) * 100) : 0
  const pDanger = sumWeight > 0 ? Math.max(0, 100 - pOk - pWarn) : 0

  const sliceColors = useMemo(() => {
    const firstSlice = MONOCHROME_PRIMARIES.has(activePrimaryHex.toLowerCase())
      ? isDark
        ? "#e4e4e7"
        : "#18181b"
      : activePrimaryHex
    return [firstSlice, "#10b981", "#6366f1", "#f59e0b", "#06b6d4", "#71717a"]
  }, [activePrimaryHex, isDark])

  const visibleDoughnutTotal = useMemo(() => {
    return data.pastel.reduce(
      (acc, item, idx) => (hiddenSlices[idx] ? acc : acc + item.stockCategoria),
      0
    )
  }, [data.pastel, hiddenSlices])

  const shouldFetchAlerts = data.productos.length === 0 && totalAlerts > 0

  // Silenciosamente consultar SKUs críticos desde /productos si home.jsp no los inyectó
  useEffect(() => {
    if (!shouldFetchAlerts || typeof window === "undefined") {
      return
    }
    let active = true
    const ssrPresent = Boolean(document.getElementById("stoncks-ssr"))
    if (!ssrPresent) {
      queueMicrotask(() => {
        if (active) {
          setAlertsFetchState({ ctx: data.ctx, items: [], done: true })
        }
      })
      return () => {
        active = false
      }
    }

    fetch(`${data.ctx}/productos`, { credentials: "same-origin" })
      .then((res) => (res.ok ? res.text() : ""))
      .then((html) => {
        if (!active) return
        if (!html) {
          setAlertsFetchState({ ctx: data.ctx, items: [], done: true })
          return
        }
        const doc = new DOMParser().parseFromString(html, "text/html")
        setAlertsFetchState({
          ctx: data.ctx,
          items: parseProductosFromDocument(doc),
          done: true,
        })
      })
      .catch(() => {
        if (active) {
          setAlertsFetchState({ ctx: data.ctx, items: [], done: true })
        }
      })

    return () => {
      active = false
    }
  }, [data.ctx, shouldFetchAlerts])

  const loadingAlerts =
    shouldFetchAlerts &&
    !(alertsFetchState.done && alertsFetchState.ctx === data.ctx)

  const sourceProductos =
    data.productos.length > 0 ? data.productos : alertsFetchState.items

  const actionableSkus = useMemo(() => {
    return sourceProductos
      .filter((p) => p.stockDisponible <= p.stockMinimo)
      .sort((a, b) => {
        const aOut = a.stockDisponible <= 0 ? 1 : 0
        const bOut = b.stockDisponible <= 0 ? 1 : 0
        if (aOut !== bOut) return bOut - aOut
        const aRatio = a.stockDisponible / Math.max(1, a.stockMinimo)
        const bRatio = b.stockDisponible / Math.max(1, b.stockMinimo)
        return aRatio - bRatio
      })
      .slice(0, 5)
  }, [sourceProductos])

  // Secuencia única GSAP con delays no uniformes (0ms, 45ms, 80ms) solo al montar
  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add(
        {
          reduce: "(prefers-reduced-motion: reduce)",
          normal: "(prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const reduce = context.conditions?.reduce
          if (!reduce) {
            const tl = gsap.timeline({
              defaults: {
                ease: "power3.out",
                clearProps: "transform,opacity",
              },
            })
            tl.from(".home-stage-1", { y: 10, opacity: 0, duration: 0.24 }, 0)
            tl.from(
              ".home-stage-2",
              { y: 10, opacity: 0, duration: 0.26 },
              0.045
            )
            tl.from(
              ".home-stage-3",
              { y: 10, opacity: 0, duration: 0.26 },
              0.08
            )
          }
          document
            .querySelectorAll<HTMLElement>(".kpi-count[data-count]")
            .forEach((el) => {
              const target = Number(el.dataset.count || "0")
              if (reduce || target === 0) {
                el.textContent = target.toLocaleString("es-MX")
                return
              }
              const state = { v: 0 }
              gsap.to(state, {
                v: target,
                duration: 0.48,
                ease: "power2.out",
                onUpdate: () => {
                  el.textContent = Math.round(state.v).toLocaleString("es-MX")
                },
              })
            })
        }
      )
    }, gridRef)

    return () => ctx.revert()
  }, [])

  const chartTheme = useMemo(
    () => ({
      textColor: isDark ? "#94a3b8" : "#475569",
      gridColor: isDark
        ? "rgba(255, 255, 255, 0.08)"
        : "rgba(15, 23, 42, 0.07)",
      cardBg: isDark ? "rgba(15, 23, 42, 0.72)" : "rgba(255, 255, 255, 0.85)",
      tooltipBg: isDark
        ? "rgba(13, 19, 34, 0.92)"
        : "rgba(255, 255, 255, 0.94)",
      tooltipTitle: isDark ? "#f1f7ff" : "#0b132b",
      tooltipBody: isDark ? "#cbd5e1" : "#334155",
      tooltipBorder: isDark
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(15, 23, 42, 0.12)",
      exitsColor: isDark ? "#52525b" : "#a1a1aa",
      exitsHover: "#71717a",
      sliceColors,
    }),
    [isDark, sliceColors]
  )
  const chartThemeRef = useRef(chartTheme)

  useEffect(() => {
    const t = chartThemeRef.current
    Chart.defaults.font.family =
      "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif"
    Chart.defaults.color = t.textColor

    let c1: Chart | undefined
    let c2: Chart | undefined

    if (pastelCanvasRef.current && data.pastel.length > 0) {
      c1 = new Chart(pastelCanvasRef.current, {
        type: "doughnut",
        data: {
          labels: data.pastel.map((x) => x.categoria),
          datasets: [
            {
              data: data.pastel.map((x) => x.stockCategoria),
              backgroundColor: data.pastel.map(
                (_, i) => t.sliceColors[i % t.sliceColors.length]
              ),
              borderWidth: 2,
              borderColor: t.cardBg,
              hoverOffset: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "74%",
          animation: { duration: 420 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: t.tooltipBg,
              titleColor: t.tooltipTitle,
              bodyColor: t.tooltipBody,
              borderColor: t.tooltipBorder,
              borderWidth: 1,
              padding: 10,
              cornerRadius: 8,
              displayColors: true,
              boxWidth: 8,
              boxHeight: 8,
              usePointStyle: true,
              callbacks: {
                label: (ctx) => {
                  const pt = data.pastel[ctx.dataIndex]
                  const pct = pt ? `${pt.porcentaje}%` : ""
                  return ` ${Number(ctx.raw).toLocaleString("es-MX")} uds (${pct})`
                },
              },
            },
          },
        },
      })
      pastelChartRef.current = c1
    }

    if (tendenciaCanvasRef.current && data.tendencia.length > 0) {
      c2 = new Chart(tendenciaCanvasRef.current, {
        type: "bar",
        data: {
          labels: data.tendencia.map((x) => x.fecha),
          datasets: [
            {
              label: "Entradas",
              data: data.tendencia.map((x) => x.entradas),
              backgroundColor: "#10b981",
              hoverBackgroundColor: "#059669",
              borderRadius: 4,
              barPercentage: 0.68,
              categoryPercentage: 0.7,
              maxBarThickness: 22,
            },
            {
              label: "Salidas",
              data: data.tendencia.map((x) => x.salidas),
              backgroundColor: t.exitsColor,
              hoverBackgroundColor: t.exitsHover,
              borderRadius: 4,
              barPercentage: 0.68,
              categoryPercentage: 0.7,
              maxBarThickness: 22,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 420 },
          interaction: { mode: "index", intersect: false },
          scales: {
            y: {
              beginAtZero: true,
              border: { display: false, dash: [3, 3] },
              grid: { color: t.gridColor },
              ticks: {
                color: t.textColor,
                font: { size: 11 },
                padding: 8,
              },
            },
            x: {
              border: { display: false },
              grid: { display: false },
              ticks: {
                color: t.textColor,
                font: { size: 11 },
                padding: 6,
              },
            },
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: t.tooltipBg,
              titleColor: t.tooltipTitle,
              bodyColor: t.tooltipBody,
              borderColor: t.tooltipBorder,
              borderWidth: 1,
              padding: 10,
              cornerRadius: 8,
              displayColors: true,
              boxWidth: 8,
              boxHeight: 8,
              usePointStyle: true,
            },
          },
        },
      })
      tendenciaChartRef.current = c2
    }

    return () => {
      c1?.destroy()
      c2?.destroy()
      pastelChartRef.current = null
      tendenciaChartRef.current = null
    }
  }, [data.pastel, data.tendencia])

  // Actualizar colores al alternar tema o color de marca sin destruir los canvas
  useEffect(() => {
    chartThemeRef.current = chartTheme
    Chart.defaults.color = chartTheme.textColor

    if (pastelChartRef.current) {
      syncDoughnutTheme(pastelChartRef.current, chartTheme)
    }
    if (tendenciaChartRef.current) {
      syncTrendTheme(tendenciaChartRef.current, chartTheme)
    }
  }, [chartTheme])

  function toggleDoughnutSlice(idx: number) {
    const chart = pastelChartRef.current
    if (!chart) return
    chart.toggleDataVisibility(idx)
    chart.update()
    setHiddenSlices((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  function highlightDoughnutSlice(idx: number | null) {
    const chart = pastelChartRef.current
    if (!chart) return
    if (idx === null) {
      chart.setActiveElements([])
    } else {
      chart.setActiveElements([{ datasetIndex: 0, index: idx }])
    }
    chart.update("none")
  }

  function toggleTrendDataset(datasetIndex: number) {
    const chart = tendenciaChartRef.current
    if (!chart) return
    const nextHidden = !hiddenDatasets[datasetIndex]
    chart.setDatasetVisibility(datasetIndex, !nextHidden)
    chart.update()
    setHiddenDatasets((prev) => ({ ...prev, [datasetIndex]: nextHidden }))
  }

  const handlePrintReport = useCallback(() => {
    if (typeof document === "undefined") return
    document.body.dataset.printTarget = "reporte"
    let cleaned = false
    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      delete document.body.dataset.printTarget
    }
    window.addEventListener("afterprint", cleanup, { once: true })
    requestAnimationFrame(() => {
      window.print()
      window.setTimeout(cleanup, 1200)
    })
  }, [])

  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat("es-MX", {
        dateStyle: "long",
        timeStyle: "short",
      }).format(new Date()),
    []
  )

  return (
    <AppShell
      data={data}
      title={data.usuario.nombreEmpresa || "Panel Principal"}
      subtitle={
        isAdmin
          ? "Existencias disponibles, flujo de movimientos y personal registrado."
          : "Existencias disponibles, alertas de reposición y flujo de movimientos."
      }
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrintReport}
            className="gap-1.5"
            title="Imprimir o guardar reporte ejecutivo en PDF"
          >
            <Printer className="size-3.5" />
            <span className="hidden sm:inline">Imprimir reporte</span>
          </Button>
          <CustomizableSlot id="home-btn-movimientos" label="Botón Movimientos">
            <Button variant="outline" size="sm" asChild>
              <a href={`${data.ctx}/movimientos`}>
                <ArrowLeftRight className="size-3.5" />
                <span>Movimientos</span>
              </a>
            </Button>
          </CustomizableSlot>
          <CustomizableSlot id="home-btn-productos" label="Botón Ver inventario">
            <Button size="sm" asChild>
              <a href={`${data.ctx}/productos`}>
                <Package className="size-3.5" />
                <span>Ver inventario</span>
              </a>
            </Button>
          </CustomizableSlot>
        </>
      }
    >
      <div ref={gridRef} className="space-y-5">
        {/* Banda KPI continua dividida con hairlines de 1px */}
        <CustomizableSlot id="home-kpi-strip" label="Banda de KPIs" block>
          <div
            data-tour="home-kpis"
            className="liquid-glass-card home-stage-1 overflow-hidden rounded-2xl border"
          >
            <div className="grid grid-cols-1 divide-y divide-border/70 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
              <div className="flex items-center justify-between gap-3 px-4 py-3.5 transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/40 dark:hover:bg-white/[0.04] lg:block lg:px-5 lg:py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Stock disponible
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    <span className="hidden sm:inline">En almacén</span>
                  </span>
                </div>
                <p
                  className="kpi-count font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground lg:mt-2"
                  data-count={okCount}
                >
                  {okCount.toLocaleString("es-MX")}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3.5 transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/40 dark:hover:bg-white/[0.04] lg:block lg:px-5 lg:py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Stock bajo
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    <span className="size-1.5 rounded-full bg-amber-500" />
                    <span className="hidden sm:inline">Bajo mínimo</span>
                  </span>
                </div>
                <p
                  className="kpi-count font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground lg:mt-2"
                  data-count={warnCount}
                >
                  {warnCount.toLocaleString("es-MX")}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3.5 transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/40 dark:hover:bg-white/[0.04] lg:block lg:px-5 lg:py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Agotados
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <span className="size-1.5 rounded-full bg-rose-500" />
                    <span className="hidden sm:inline">Sin unidades</span>
                  </span>
                </div>
                <p
                  className="kpi-count font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground lg:mt-2"
                  data-count={dangerCount}
                >
                  {dangerCount.toLocaleString("es-MX")}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3.5 transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/40 dark:hover:bg-white/[0.04] lg:block lg:px-5 lg:py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Salud operativa
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                      pOk >= 75
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        pOk >= 75 ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    <span className="hidden sm:inline">Cobertura</span>
                  </span>
                </div>
                <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground lg:mt-2">
                  {sumWeight === 0 ? "—" : `${pOk}%`}
                </p>
              </div>
            </div>
          </div>
        </CustomizableSlot>

        {/* Fila 2: Gráficas analíticas */}
        <div
          data-tour="home-charts"
          className="home-stage-2 grid grid-cols-1 gap-5 lg:grid-cols-2"
        >
          {/* Distribución de stock */}
          <CustomizableSlot
            id="home-card-distribucion"
            label="Gráfica Distribución"
            block
          >
            <Card className="st-interactive-card h-full min-w-0">
              <CardHeader className="flex flex-col gap-3 space-y-0 pb-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <PieChart className="size-4 text-muted-foreground" />
                    <span>Distribución por categoría</span>
                  </CardTitle>
                  <CardDescription className="mt-1 text-xs">
                    Participación de existencias por familia de producto.
                  </CardDescription>
                </div>
                <form ref={formCatRef} action={`${data.ctx}/inicio`} method="get">
                  <input type="hidden" name="periodo" value={data.periodo} />
                  <input
                    type="hidden"
                    name="idCategoria"
                    value={data.idCategoriaFiltro}
                  />
                  <Select
                    value={data.idCategoriaFiltro || "__ALL__"}
                    onValueChange={(val) => {
                      const hidden =
                        formCatRef.current?.querySelector<HTMLInputElement>(
                          'input[name="idCategoria"]'
                        )
                      if (hidden) hidden.value = val === "__ALL__" ? "" : val
                      formCatRef.current?.requestSubmit()
                    }}
                  >
                    <SelectTrigger
                      className="h-8 w-full text-xs sm:w-[180px]"
                      aria-label="Filtrar por categoría"
                    >
                      <SelectValue placeholder="Todas las categorías" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__ALL__">Todas las categorías</SelectItem>
                      {data.categorias.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </form>
              </CardHeader>
              <CardContent className="min-w-0">
                {data.pastel.length === 0 ? (
                  <div className="flex h-[220px] flex-col items-center justify-center text-center text-muted-foreground">
                    <PieChart className="mb-2 size-7 opacity-35" />
                    <p className="text-sm font-medium text-foreground">
                      Sin existencias registradas
                    </p>
                    <p className="mt-0.5 text-xs">
                      Registra productos en el catálogo para ver su distribución.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="relative mx-auto h-[196px] w-[196px] shrink-0 sm:mx-0">
                      <canvas ref={pastelCanvasRef} />
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                          {visibleDoughnutTotal.toLocaleString("es-MX")}
                        </span>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          unidades
                        </span>
                      </div>
                    </div>

                    <div
                      className="min-w-0 flex-1 space-y-1"
                      role="list"
                      aria-label="Leyenda interactiva por categoría"
                    >
                      {data.pastel.map((pt, idx) => {
                        const isHidden = Boolean(hiddenSlices[idx])
                        const color = sliceColors[idx % sliceColors.length]
                        return (
                          <button
                            key={`${pt.categoria}-${idx}`}
                            type="button"
                            onClick={() => toggleDoughnutSlice(idx)}
                            onMouseEnter={() => highlightDoughnutSlice(idx)}
                            onMouseLeave={() => highlightDoughnutSlice(null)}
                            className={`flex w-full items-center justify-between gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs transition-[background-color,opacity] duration-150 ease-[var(--ease-out)] hover:bg-muted/60 ${
                              isHidden ? "opacity-45" : "opacity-100"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className="size-2 shrink-0 rounded-full"
                                style={{ backgroundColor: color }}
                              />
                              <span
                                className={`truncate font-medium text-foreground ${
                                  isHidden ? "line-through" : ""
                                }`}
                              >
                                {pt.categoria}
                              </span>
                            </span>
                            <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums text-muted-foreground">
                              <span>
                                {pt.stockCategoria.toLocaleString("es-MX")}
                              </span>
                              <span className="w-8 text-right text-foreground/80">
                                {pt.porcentaje}%
                              </span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </CustomizableSlot>

          {/* Tendencia */}
          <CustomizableSlot
            id="home-card-tendencia"
            label="Gráfica Tendencia"
            block
          >
            <Card className="st-interactive-card h-full min-w-0">
              <CardHeader className="flex flex-col gap-3 space-y-0 pb-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <BarChart3 className="size-4 text-muted-foreground" />
                    <span>Tendencia de movimientos</span>
                  </CardTitle>
                  <CardDescription className="mt-1 text-xs">
                    Comparativa de entradas y salidas en el periodo.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {data.tendencia.length > 0 && (
                    <div className="flex items-center gap-1 rounded-md border border-border bg-muted/40 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => toggleTrendDataset(0)}
                        className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-medium transition-[background-color,opacity] duration-150 ease-[var(--ease-out)] hover:bg-background ${
                          hiddenDatasets[0] ? "opacity-40 line-through" : ""
                        }`}
                      >
                        <span className="size-2 rounded-full bg-emerald-500" />
                        <span>Entradas</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleTrendDataset(1)}
                        className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-medium transition-[background-color,opacity] duration-150 ease-[var(--ease-out)] hover:bg-background ${
                          hiddenDatasets[1] ? "opacity-40 line-through" : ""
                        }`}
                      >
                        <span className="size-2 rounded-full bg-zinc-400 dark:bg-zinc-600" />
                        <span>Salidas</span>
                      </button>
                    </div>
                  )}
                  <form
                    ref={formPeriodoRef}
                    action={`${data.ctx}/inicio`}
                    method="get"
                  >
                    {data.idCategoriaFiltro && (
                      <input
                        type="hidden"
                        name="idCategoria"
                        value={data.idCategoriaFiltro}
                      />
                    )}
                    <input type="hidden" name="periodo" value={data.periodo} />
                    <Select
                      value={data.periodo}
                      onValueChange={(val) => {
                        const hidden =
                          formPeriodoRef.current?.querySelector<HTMLInputElement>(
                            'input[name="periodo"]'
                          )
                        if (hidden) hidden.value = val
                        formPeriodoRef.current?.requestSubmit()
                      }}
                    >
                      <SelectTrigger
                        className="h-8 w-[142px] text-xs"
                        aria-label="Filtrar por periodo"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dia">Último día</SelectItem>
                        <SelectItem value="semana">Última semana</SelectItem>
                        <SelectItem value="mes">Último mes</SelectItem>
                      </SelectContent>
                    </Select>
                  </form>
                </div>
              </CardHeader>
              <CardContent className="min-w-0">
                {data.tendencia.length === 0 ? (
                  <div className="flex h-[220px] flex-col items-center justify-center text-center text-muted-foreground">
                    <BarChart3 className="mb-2 size-7 opacity-35" />
                    <p className="text-sm font-medium text-foreground">
                      Sin movimientos en este rango
                    </p>
                    <p className="mt-0.5 text-xs">
                      Cambia el periodo o registra una operación en Movimientos.
                    </p>
                  </div>
                ) : (
                  <div className="relative h-[220px] w-full min-w-0 overflow-hidden">
                    <canvas ref={tendenciaCanvasRef} />
                  </div>
                )}
              </CardContent>
            </Card>
          </CustomizableSlot>
        </div>

        {/* Fila 3: Equipo (solo Admin) y Reposición accionable */}
        <div
          className={`home-stage-3 grid grid-cols-1 gap-5 ${
            isAdmin ? "lg:grid-cols-2" : "lg:grid-cols-1"
          }`}
        >
          {/* Equipo de trabajo (solo Administrador) */}
          {isAdmin && (
            <CustomizableSlot id="home-card-equipo" label="Tarjeta Equipo" block>
              <Card className="st-interactive-card h-full min-w-0">
                <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-3">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <Users className="size-4 text-muted-foreground" />
                    <span>Equipo operativo</span>
                  </CardTitle>
                  <Button variant="outline" size="sm" asChild>
                    <a href={`${data.ctx}/personal`}>Ver personal</a>
                  </Button>
                </CardHeader>
                <CardContent className="min-w-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nombre</TableHead>
                        <TableHead>Rol</TableHead>
                        <TableHead className="text-right">Estado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.empleados.map((emp, idx) => {
                        const isActive =
                          emp.actividad.toLowerCase().includes("activ") &&
                          !emp.actividad.toLowerCase().includes("inactiv")
                        return (
                          <TableRow key={`${emp.nombre}-${idx}`}>
                            <TableCell className="font-medium text-foreground">
                              {emp.nombre}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="font-medium">
                                {emp.rol}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className={`size-1.5 rounded-full ${
                                    isActive ? "bg-emerald-500" : "bg-zinc-400"
                                  }`}
                                />
                                <span>{emp.actividad}</span>
                              </span>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                      {data.empleados.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={3}
                            className="py-8 text-center text-muted-foreground"
                          >
                            Sin empleados registrados.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </CustomizableSlot>
          )}

          {/* Lista accionable de SKUs con stock bajo o agotado */}
          <CustomizableSlot
            id="home-card-estado"
            label="Tarjeta Estado de Stock"
            block
          >
            <Card data-tour="home-restock" className="st-interactive-card h-full min-w-0">
              <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <Warehouse className="size-4 text-muted-foreground" />
                    <span>Reposición prioritaria</span>
                  </CardTitle>
                  <CardDescription className="mt-1 text-xs">
                    SKUs agotados o por debajo del mínimo operativo.
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <a href={`${data.ctx}/productos`}>Ver catálogo</a>
                </Button>
              </CardHeader>
              <CardContent className="min-w-0 space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      Balance global de inventario
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-foreground">
                      {sumWeight === 0
                        ? "Sin registros"
                        : totalAlerts === 0
                          ? "100% saludable"
                          : `${totalAlerts} SKU${totalAlerts === 1 ? "" : "s"} requieren atención`}
                    </span>
                  </div>
                  <div
                    className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
                    role="img"
                    aria-label="Proporción de salud de inventario"
                  >
                    <div
                      className="h-full bg-emerald-500 transition-[width] duration-300 ease-[var(--ease-out)]"
                      style={{ width: `${pOk}%` }}
                    />
                    <div
                      className="h-full bg-amber-500 transition-[width] duration-300 ease-[var(--ease-out)]"
                      style={{ width: `${pWarn}%` }}
                    />
                    <div
                      className="h-full bg-rose-500 transition-[width] duration-300 ease-[var(--ease-out)]"
                      style={{ width: `${pDanger}%` }}
                    />
                  </div>
                </div>

                {loadingAlerts ? (
                  <div className="space-y-2">
                    <Skeleton className="h-11 w-full rounded-lg" />
                    <Skeleton className="h-11 w-full rounded-lg" />
                    <Skeleton className="h-11 w-full rounded-lg" />
                  </div>
                ) : actionableSkus.length > 0 ? (
                  <div className="divide-y divide-border/70 rounded-xl border border-border/70 bg-white/30 dark:bg-white/[0.02]">
                    {actionableSkus.map((sku) => {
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
                          className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/45 dark:hover:bg-white/[0.05]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`size-1.5 shrink-0 rounded-full ${
                                isOut ? "bg-rose-500" : "bg-amber-500"
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {sku.nombre}
                              </p>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <span className="font-mono">
                                  {sku.codigoSKU}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">
                                  {sku.nombreCategoria}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <span
                              className={`font-mono text-[11px] font-medium tabular-nums ${
                                isOut
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }`}
                            >
                              {sku.stockDisponible} / {sku.stockMinimo}
                            </span>
                            <a
                              href={`${data.ctx}/movimientos?${restockParams.toString()}`}
                              className="inline-flex items-center gap-1 rounded-full border border-border bg-white/60 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] transition-[background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-white/85 dark:bg-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] dark:hover:bg-white/[0.14]"
                            >
                              <span>Reabastecer</span>
                              <ArrowUpRight className="size-3" />
                            </a>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : totalAlerts > 0 ? (
                  <div className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-border bg-muted/20 px-3.5 py-3 text-xs">
                    <span className="text-muted-foreground">
                      Hay {warnCount} en mínimo y {dangerCount} agotados en el
                      catálogo.
                    </span>
                    <a
                      href={`${data.ctx}/productos`}
                      className="inline-flex shrink-0 items-center gap-1 font-medium text-foreground hover:underline"
                    >
                      <span>Revisar SKUs</span>
                      <ArrowUpRight className="size-3" />
                    </a>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-border bg-muted/20 px-3.5 py-4 text-xs">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <CheckCircle2 className="size-4 text-emerald-500" />
                      <span>
                        Todos los SKUs operan sobre su stock mínimo configurado.
                      </span>
                    </span>
                    <a
                      href={`${data.ctx}/movimientos`}
                      className="shrink-0 font-medium text-foreground hover:underline"
                    >
                      Ir a Movimientos →
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>
          </CustomizableSlot>
        </div>
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <div id="areaReporteHome" className="hidden" aria-hidden="true">
            <div className="mx-auto max-w-[840px] space-y-6 p-6 font-sans text-zinc-900">
              <header className="border-b-2 border-zinc-900 pb-4">
                <p className="font-mono text-xs tracking-wider text-zinc-500 uppercase">
                  Reporte Ejecutivo de Inventario · stoNcksWeb
                </p>
                <h1 className="mt-1 text-2xl font-bold text-zinc-950">
                  {data.usuario.nombreEmpresa || "Resumen Operativo"}
                </h1>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-zinc-600">
                  <span>
                    <strong>Generado por:</strong>{" "}
                    {data.usuario.nombreCompleto || "Usuario"} (
                    {data.usuario.nombreRol || "Operativo"})
                  </span>
                  <span>
                    <strong>Periodo:</strong> {data.periodo}
                  </span>
                  <span>
                    <strong>Fecha:</strong> {todayFormatted}
                  </span>
                </div>
              </header>

              <section className="report-print-section grid grid-cols-4 gap-3">
                <div className="rounded-lg border border-zinc-300 p-3">
                  <p className="text-[11px] text-zinc-500">Stock disponible</p>
                  <p className="mt-1 font-mono text-xl font-bold text-zinc-950">
                    {okCount.toLocaleString("es-MX")}
                  </p>
                </div>
                <div className="rounded-lg border border-zinc-300 p-3">
                  <p className="text-[11px] text-zinc-500">Stock bajo</p>
                  <p className="mt-1 font-mono text-xl font-bold text-zinc-950">
                    {warnCount.toLocaleString("es-MX")}
                  </p>
                </div>
                <div className="rounded-lg border border-zinc-300 p-3">
                  <p className="text-[11px] text-zinc-500">Agotados</p>
                  <p className="mt-1 font-mono text-xl font-bold text-zinc-950">
                    {dangerCount.toLocaleString("es-MX")}
                  </p>
                </div>
                <div className="rounded-lg border border-zinc-300 p-3">
                  <p className="text-[11px] text-zinc-500">Salud operativa</p>
                  <p className="mt-1 font-mono text-xl font-bold text-zinc-950">
                    {sumWeight === 0 ? "—" : `${pOk}%`}
                  </p>
                </div>
              </section>

              <section className="report-print-section space-y-2">
                <h2 className="text-sm font-bold text-zinc-950">
                  Distribución de existencias por categoría
                </h2>
                {data.pastel.length === 0 ? (
                  <p className="text-xs text-zinc-600">
                    Sin existencias registradas.
                  </p>
                ) : (
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-300 text-left text-zinc-600">
                        <th className="py-1.5">Categoría</th>
                        <th className="py-1.5 text-right">Unidades</th>
                        <th className="py-1.5 text-right">Participación</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.pastel.map((pt) => (
                        <tr key={pt.categoria} className="border-b border-zinc-200">
                          <td className="py-1.5 font-medium text-zinc-900">
                            {pt.categoria}
                          </td>
                          <td className="py-1.5 text-right font-mono">
                            {pt.stockCategoria.toLocaleString("es-MX")}
                          </td>
                          <td className="py-1.5 text-right font-mono">
                            {pt.porcentaje}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              <section className="report-print-section space-y-2">
                <h2 className="text-sm font-bold text-zinc-950">
                  Tendencia de movimientos ({data.periodo})
                </h2>
                {data.tendencia.length === 0 ? (
                  <p className="text-xs text-zinc-600">
                    Sin movimientos en este periodo.
                  </p>
                ) : (
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-300 text-left text-zinc-600">
                        <th className="py-1.5">Fecha / Etiqueta</th>
                        <th className="py-1.5 text-right">Entradas</th>
                        <th className="py-1.5 text-right">Salidas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.tendencia.map((t) => (
                        <tr key={t.fecha} className="border-b border-zinc-200">
                          <td className="py-1.5 font-medium text-zinc-900">
                            {t.fecha}
                          </td>
                          <td className="py-1.5 text-right font-mono">
                            {t.entradas}
                          </td>
                          <td className="py-1.5 text-right font-mono">
                            {t.salidas}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              <section className="report-print-section space-y-2">
                <h2 className="text-sm font-bold text-zinc-950">
                  SKUs prioritarios para reposición
                </h2>
                {actionableSkus.length === 0 ? (
                  <p className="text-xs text-zinc-600">
                    {totalAlerts > 0
                      ? `${warnCount} SKUs en stock bajo y ${dangerCount} agotados.`
                      : "Todos los SKUs operan sobre su stock mínimo."}
                  </p>
                ) : (
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-300 text-left text-zinc-600">
                        <th className="py-1.5">SKU</th>
                        <th className="py-1.5">Producto</th>
                        <th className="py-1.5 text-right">Disponible / Mínimo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {actionableSkus.map((sku) => (
                        <tr key={sku.id} className="border-b border-zinc-200">
                          <td className="py-1.5 font-mono text-zinc-900">
                            {sku.codigoSKU}
                          </td>
                          <td className="py-1.5 font-medium text-zinc-900">
                            {sku.nombre}
                          </td>
                          <td className="py-1.5 text-right font-mono">
                            {sku.stockDisponible} / {sku.stockMinimo}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              {isAdmin && data.empleados.length > 0 && (
                <section className="report-print-section space-y-2">
                  <h2 className="text-sm font-bold text-zinc-950">
                    Equipo operativo registrado
                  </h2>
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-300 text-left text-zinc-600">
                        <th className="py-1.5">Nombre</th>
                        <th className="py-1.5">Rol</th>
                        <th className="py-1.5 text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.empleados.map((emp, idx) => (
                        <tr
                          key={`${emp.nombre}-${idx}`}
                          className="border-b border-zinc-200"
                        >
                          <td className="py-1.5 font-medium text-zinc-900">
                            {emp.nombre}
                          </td>
                          <td className="py-1.5 text-zinc-700">{emp.rol}</td>
                          <td className="py-1.5 text-right text-zinc-700">
                            {emp.actividad}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
            </div>
          </div>,
          document.body
        )}
    </AppShell>
  )
}
