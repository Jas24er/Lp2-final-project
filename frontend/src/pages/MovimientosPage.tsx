import { useEffect, useMemo, useRef, useState } from "react"
import gsap from "gsap"
import { AnimatePresence, motion } from "motion/react"
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Ban,
  Download,
  FileText,
  Layers,
  Plus,
  Printer,
  RotateCcw,
  ScanBarcode,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"

import { AppShell } from "@/components/AppShell"
import { useTheme } from "@/components/theme-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  SortableHead,
  TablePagination,
  type SortDir,
} from "@/components/ui/data-table-controls"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { HoldConfirmButton } from "@/components/ui/hold-confirm-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LiquidNavbar, NimbusIcons } from "@/components/ui/liquid-navbar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { CustomizableSlot } from "@/lib/customization"
import { useNavigation } from "@/lib/navigation"
import type { MovimientoItem, SsrPayload } from "@/lib/ssr"
import { useSubmitPending } from "@/lib/use-submit-pending"
import { cn } from "@/lib/utils"

const BODEGAS = [
  "Bodega Central",
  "Almacén Central",
  "Sucursal Norte",
  "Bodega Tránsito",
  "Área Merma",
]

const TIPOS = ["Entrada", "Salida", "Transferencia", "Ajuste"]

interface MasivaRow {
  uid: number
  idProducto: string
  tipo: string
  cantidad: number
}

type MovSortKey =
  | "fechaHora"
  | "tipoMovimiento"
  | "nombreProducto"
  | "cantidad"
  | "estado"

function isAnulado(estado?: string) {
  return (estado ?? "").toUpperCase() === "ANULADO"
}

function tipoBadge(tipo: string, estado?: string) {
  if (isAnulado(estado)) {
    return (
      <Badge
        variant="outline"
        className="border-border text-muted-foreground line-through"
      >
        {tipo} (ANULADO)
      </Badge>
    )
  }
  switch (tipo) {
    case "Entrada":
      return (
        <Badge className="border-emerald-300/60 bg-emerald-500/15 text-emerald-800 hover:bg-emerald-500/20 dark:border-emerald-500/40 dark:text-emerald-300">
          Entrada
        </Badge>
      )
    case "Salida":
      return (
        <Badge className="border-rose-300/60 bg-rose-500/15 text-rose-800 hover:bg-rose-500/20 dark:border-rose-500/40 dark:text-rose-300">
          Salida
        </Badge>
      )
    case "Transferencia":
      return (
        <Badge className="border-sky-300/60 bg-sky-500/15 text-sky-800 hover:bg-sky-500/20 dark:border-sky-500/40 dark:text-sky-300">
          Transferencia
        </Badge>
      )
    default:
      return (
        <Badge className="border-amber-300/60 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:border-amber-500/40 dark:text-amber-300">
          {tipo || "Ajuste"}
        </Badge>
      )
  }
}

export function MovimientosPage({ data }: { data: SsrPayload }) {
  const { resolvedTheme } = useTheme()
  const { navVersion } = useNavigation()
  const scopeRef = useRef<HTMLDivElement>(null)

  const [vista, setVista] = useState<string>(
    data.vista === "tarjetas" || data.vista === "catalogo" ? "tarjetas" : "tabla"
  )
  const [filterTipo, setFilterTipo] = useState(data.tipo || "__ALL__")
  const [quickTipo, setQuickTipo] = useState<string>("__ALL__")
  const [sortKey, setSortKey] = useState<MovSortKey>("fechaHora")
  const [sortDir, setSortDir] = useState<SortDir>("desc")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [modalNuevo, setModalNuevo] = useState(false)
  const [modalMasiva, setModalMasiva] = useState(false)
  const [selected, setSelected] = useState<MovimientoItem | null>(null)
  const nuevoSubmit = useSubmitPending()
  const masivaSubmit = useSubmitPending()

  // Nuevo movimiento state
  const defaultProdId = data.productos[0]?.id ?? ""
  const [nuevoTipo, setNuevoTipo] = useState("Entrada")
  const [nuevoProdId, setNuevoProdId] = useState(defaultProdId)
  const [nuevoCant, setNuevoCant] = useState(1)
  const [nuevoMotivo, setNuevoMotivo] = useState("")

  // Sincronizar filtros tras navegación suave dentro de /movimientos
  const [syncedNav, setSyncedNav] = useState(navVersion)
  if (syncedNav !== navVersion) {
    setSyncedNav(navVersion)
    setVista(
      data.vista === "tarjetas" || data.vista === "catalogo"
        ? "tarjetas"
        : "tabla"
    )
    setFilterTipo(data.tipo || "__ALL__")
    setQuickTipo("__ALL__")
    setPage(1)
  }

  // Prellenar modal de Nuevo Movimiento si viene desde "Reabastecer" en Home (?nuevo=1...)
  useEffect(() => {
    if (typeof window === "undefined") return
    const url = new URL(window.location.href)
    if (url.searchParams.get("nuevo") !== "1") return

    const reqTipo = url.searchParams.get("tipo")
    const reqProd = url.searchParams.get("idProducto")
    const reqCant = Number(url.searchParams.get("cant") || "1")
    const reqMotivo = url.searchParams.get("motivo") || ""

    const validTipo = reqTipo && TIPOS.includes(reqTipo) ? reqTipo : "Entrada"
    const validProd =
      reqProd && data.productos.some((p) => p.id === reqProd)
        ? reqProd
        : defaultProdId
    const validCant = Number.isFinite(reqCant) && reqCant > 0 ? Math.round(reqCant) : 1

    url.searchParams.delete("nuevo")
    url.searchParams.delete("tipo")
    url.searchParams.delete("idProducto")
    url.searchParams.delete("cant")
    url.searchParams.delete("motivo")
    window.history.replaceState(null, "", url.href)

    queueMicrotask(() => {
      setNuevoTipo(validTipo)
      setNuevoProdId(validProd)
      setNuevoCant(validCant)
      setNuevoMotivo(reqMotivo)
      nuevoSubmit.resetPending()
      setModalNuevo(true)
    })
  }, [navVersion, data.productos, defaultProdId, nuevoSubmit])

  // Masiva state
  const [masivaRows, setMasivaRows] = useState<MasivaRow[]>(() => [
    { uid: 1, idProducto: defaultProdId, tipo: "Entrada", cantidad: 10 },
  ])
  const nextUidRef = useRef(2)
  const masivaListRef = useRef<HTMLDivElement>(null)

  const visibleMovements = useMemo(() => {
    if (quickTipo === "__ALL__") return data.movimientos
    return data.movimientos.filter((m) => m.tipoMovimiento === quickTipo)
  }, [data.movimientos, quickTipo])

  const sortedMovements = useMemo(() => {
    const copy = [...visibleMovements]
    const mult = sortDir === "asc" ? 1 : -1
    copy.sort((a, b) => {
      if (sortKey === "cantidad") {
        return (a.cantidad - b.cantidad) * mult
      }
      const av = (a[sortKey] || "").toLowerCase()
      const bv = (b[sortKey] || "").toLowerCase()
      return av.localeCompare(bv, "es") * mult
    })
    return copy
  }, [visibleMovements, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sortedMovements.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedMovements = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return sortedMovements.slice(start, start + pageSize)
  }, [sortedMovements, safePage, pageSize])

  const handleSort = (key: MovSortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setSortDir(key === "fechaHora" ? "desc" : "asc")
    }
    setPage(1)
  }

  const selectedNuevoProd = useMemo(
    () => data.productos.find((p) => p.id === nuevoProdId) ?? null,
    [data.productos, nuevoProdId]
  )

  const projectedNuevoStock = useMemo(() => {
    if (!selectedNuevoProd) return null
    const base = selectedNuevoProd.stockDisponible
    if (nuevoTipo === "Entrada") return base + nuevoCant
    if (nuevoTipo === "Salida") return base - nuevoCant
    if (nuevoTipo === "Transferencia") return base
    return nuevoCant
  }, [selectedNuevoProd, nuevoTipo, nuevoCant])

  const insufficientNuevoStock = Boolean(
    selectedNuevoProd &&
      (nuevoTipo === "Salida" || nuevoTipo === "Transferencia") &&
      nuevoCant > selectedNuevoProd.stockDisponible
  )

  const masivaAnalysis = useMemo(() => {
    const stockMap = new Map<string, number>()
    for (const p of data.productos) {
      stockMap.set(p.id, p.stockDisponible)
    }
    const rows = masivaRows.map((r) => {
      const availableBefore = stockMap.get(r.idProducto) ?? 0
      const after =
        r.tipo === "Salida"
          ? availableBefore - r.cantidad
          : availableBefore + r.cantidad
      const insufficient = r.tipo === "Salida" && r.cantidad > availableBefore
      if (r.idProducto) {
        stockMap.set(r.idProducto, after)
      }
      return { availableBefore, after, insufficient }
    })
    return { rows, hasInsufficient: rows.some((row) => row.insufficient) }
  }, [masivaRows, data.productos])

  const openComprobante = (m: MovimientoItem) => {
    setSelected(m)
  }

  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils
        .toArray<HTMLElement>("[data-kpi-val]", scopeRef.current)
        .forEach((el) => {
          const target = Number(el.dataset.kpiVal ?? "0")
          const obj = { val: 0 }
          gsap.to(obj, {
            val: target,
            duration: 0.65,
            ease: "power2.out",
            onUpdate: () => {
              el.textContent = String(Math.round(obj.val))
            },
          })
        })
    })
    return () => mm.revert()
  }, [])

  useEffect(() => {
    if (vista !== "tarjetas") return
    const mm = gsap.matchMedia()
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const cards = gsap.utils.toArray<HTMLElement>(
        ".st-mov-card",
        scopeRef.current
      )
      if (cards.length > 0) {
        gsap.fromTo(
          cards.slice(0, 12),
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.24,
            stagger: (i) => Math.min(i * 0.022, 0.12),
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        )
      }
    })
    return () => mm.revert()
  }, [vista])

  const focusScanner = () => {
    const input = document.querySelector<HTMLInputElement>("[data-search-input]")
    if (input) {
      input.focus()
      input.select()
    }
    toast.info("Escáner listo: lee el código de barras o escribe el SKU.")
  }

  const exportCsv = () => {
    if (visibleMovements.length === 0) {
      toast.error("No hay registros visibles para exportar.")
      return
    }
    const headers = [
      "Referencia",
      "Fecha",
      "Tipo",
      "SKU",
      "Producto",
      "Origen",
      "Destino",
      "SaldoAnterior",
      "Cantidad",
      "SaldoResultante",
      "LoteVencimiento",
      "Autor",
      "Estado",
      "Motivo",
    ]
    const escape = (v: string | number) =>
      `"${String(v ?? "").replace(/"/g, '""')}"`
    const rows = visibleMovements.map((m) =>
      [
        m.referencia,
        m.fechaHora,
        m.tipoMovimiento,
        m.codigoSKU,
        m.nombreProducto,
        m.bodegaOrigen,
        m.bodegaDestino,
        m.saldoAnterior,
        m.cantidad,
        m.saldoResultante,
        m.loteVencimiento,
        m.nombreUsuarioAutor,
        m.estado,
        m.motivo,
      ]
        .map(escape)
        .join(",")
    )
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "stoncks-kardex.csv"
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Kardex exportado (${visibleMovements.length} registros).`)
  }

  const addMasivaRow = () => {
    const uid = nextUidRef.current++
    setMasivaRows((prev) => [
      ...prev,
      { uid, idProducto: defaultProdId, tipo: "Entrada", cantidad: 1 },
    ])
    requestAnimationFrame(() => {
      const list = masivaListRef.current
      if (list) {
        list.scrollTo({ top: list.scrollHeight, behavior: "smooth" })
      }
    })
  }

  const showOrigen =
    nuevoTipo === "Salida" ||
    nuevoTipo === "Transferencia" ||
    nuevoTipo === "Ajuste"
  const showDestino =
    nuevoTipo === "Entrada" ||
    nuevoTipo === "Transferencia" ||
    nuevoTipo === "Ajuste"

  const hasFilters = Boolean(data.buscar || data.tipo || data.bodega || data.fecha)

  const toggleQuickTipo = (t: string) => {
    setQuickTipo((curr) => (curr === t ? "__ALL__" : t))
    setPage(1)
  }

  return (
    <AppShell
      data={data}
      title="Movimientos de Inventario"
      subtitle="Kardex auditable de entradas, salidas, transferencias entre bodegas y ajustes."
      actions={
        <div data-tour="mov-actions" className="flex flex-wrap items-center gap-2">
          <CustomizableSlot id="mov-btn-escaner" label="Botón Escáner">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={focusScanner}
              className="gap-1.5"
            >
              <ScanBarcode className="size-4 text-muted-foreground" />
              Escáner
            </Button>
          </CustomizableSlot>

          <CustomizableSlot id="mov-btn-exportar" label="Botón Exportar CSV">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={exportCsv}
              className="gap-1.5"
            >
              <Download className="size-4 text-muted-foreground" />
              Exportar CSV
            </Button>
          </CustomizableSlot>

          <CustomizableSlot id="mov-btn-masiva" label="Botón Carga masiva">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalMasiva(true)}
              className="gap-1.5"
            >
              <Layers className="size-4 text-muted-foreground" />
              Carga masiva
            </Button>
          </CustomizableSlot>

          <CustomizableSlot id="mov-btn-nuevo" label="Botón Nuevo movimiento">
            <Button
              type="button"
              variant="liquidPrimary"
              size="sm"
              onClick={() => {
                setNuevoTipo("Entrada")
                setNuevoProdId(defaultProdId)
                setNuevoCant(1)
                setNuevoMotivo("")
                nuevoSubmit.resetPending()
                setModalNuevo(true)
              }}
              className="gap-1.5"
            >
              <Plus className="size-4" />
              Nuevo movimiento
            </Button>
          </CustomizableSlot>
        </div>
      }
    >
      <div ref={scopeRef} className="space-y-4">
        {/* KPI Strip (también actúa como filtro rápido) */}
        <CustomizableSlot
          id="mov-kpi-strip"
          label="Tarjetas KPI Kardex"
          block
        >
          <div data-tour="mov-kpis" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                tipo: "Entrada",
                label: "Entradas",
                val: data.cntEntradas,
                icon: ArrowDownLeft,
                iconCls: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
                ringCls: "border-emerald-500 ring-2 ring-emerald-500/20",
              },
              {
                tipo: "Salida",
                label: "Salidas",
                val: data.cntSalidas,
                icon: ArrowUpRight,
                iconCls: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
                ringCls: "border-rose-500 ring-2 ring-rose-500/20",
              },
              {
                tipo: "Transferencia",
                label: "Transferencias",
                val: data.cntTransf,
                icon: ArrowLeftRight,
                iconCls: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
                ringCls: "border-sky-500 ring-2 ring-sky-500/20",
              },
              {
                tipo: "Ajuste",
                label: "Ajustes",
                val: data.cntAjustes,
                icon: SlidersHorizontal,
                iconCls: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
                ringCls: "border-amber-500 ring-2 ring-amber-500/20",
              },
            ].map((kpi) => {
              const Icon = kpi.icon
              const active = quickTipo === kpi.tipo
              return (
                <button
                  key={kpi.tipo}
                  type="button"
                  onClick={() => toggleQuickTipo(kpi.tipo)}
                  className="w-full text-left focus:outline-none"
                >
                  <Card
                    className={cn(
                      "st-interactive-card border-border/90 py-0 shadow-xs transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-out)]",
                      active && kpi.ringCls
                    )}
                  >
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          {kpi.label}
                        </p>
                        <p
                          data-kpi-val={kpi.val}
                          className="mt-1 font-mono text-2xl font-bold tracking-tight tabular-nums text-foreground"
                        >
                          {kpi.val}
                        </p>
                      </div>
                      <div
                        className={cn(
                          "flex size-9 items-center justify-center rounded-xl",
                          kpi.iconCls
                        )}
                      >
                        <Icon className="size-4" />
                      </div>
                    </CardContent>
                  </Card>
                </button>
              )
            })}
          </div>
        </CustomizableSlot>

        {/* Filter Bar */}
        <Card data-tour="mov-filters" className="border-border/90 py-0 shadow-xs">
          <CardContent className="p-3.5">
            <form
              key={navVersion}
              action={`${data.ctx}/movimientos`}
              method="get"
              className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
            >
              <input type="hidden" name="vista" value={vista} />
              <input
                type="hidden"
                name="tipo"
                value={filterTipo === "__ALL__" ? "" : filterTipo}
              />

              <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    data-search-input
                    name="buscar"
                    defaultValue={data.buscar}
                    placeholder="Buscar ref, producto o SKU… (/)"
                    className="pl-9"
                  />
                </div>

                <Select value={filterTipo} onValueChange={setFilterTipo}>
                  <SelectTrigger className="w-full lg:w-[155px]">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">Todos los tipos</SelectItem>
                    {TIPOS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  name="bodega"
                  list="bodegas-list"
                  defaultValue={data.bodega}
                  placeholder="Bodega..."
                  className="w-full lg:w-[165px]"
                />

                <Input
                  type="date"
                  name="fecha"
                  defaultValue={data.fecha}
                  className="w-full font-mono text-xs lg:w-[155px]"
                />

                <div className="flex items-center gap-2">
                  <Button type="submit" variant="secondary" size="sm">
                    Filtrar
                  </Button>
                  {(hasFilters || quickTipo !== "__ALL__") && (
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      title="Limpiar filtros"
                      onClick={() => setQuickTipo("__ALL__")}
                    >
                      <a href={`${data.ctx}/movimientos?vista=${vista}`}>
                        <RotateCcw className="mr-1 size-3.5" />
                        Limpiar
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              <CustomizableSlot
                id="mov-view-toggle"
                label="Selector de vista"
              >
                <LiquidNavbar
                  className="shrink-0"
                  items={[
                    { label: "Tabla", icon: NimbusIcons.table, fx: "wave" },
                    { label: "Tarjetas", icon: NimbusIcons.grid, fx: "pop" },
                  ]}
                  active={vista === "tabla" ? 0 : 1}
                  onChange={(idx) => setVista(idx === 0 ? "tabla" : "tarjetas")}
                  tone={resolvedTheme}
                  size="sm"
                  compact={false}
                  responsiveCompact={false}
                  ariaLabel="Selector de vista de movimientos"
                />
              </CustomizableSlot>
            </form>
          </CardContent>
        </Card>

        {/* Empty State or Data View */}
        {visibleMovements.length === 0 ? (
          <Card className="border-dashed border-border bg-card/60">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <FileText className="size-6" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                Sin movimientos para esta selección
              </h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {quickTipo !== "__ALL__"
                  ? `No hay registros de tipo "${quickTipo}" en la consulta actual.`
                  : "Registra una entrada, salida o transferencia entre bodegas para generar el kardex."}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {quickTipo !== "__ALL__" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setQuickTipo("__ALL__")}
                  >
                    Mostrar todos
                  </Button>
                )}
                {hasFilters && (
                  <Button asChild variant="outline" size="sm">
                    <a href={`${data.ctx}/movimientos?vista=${vista}`}>
                      Ver todo
                    </a>
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setNuevoTipo(quickTipo !== "__ALL__" ? quickTipo : "Entrada")
                    setNuevoProdId(defaultProdId)
                    setNuevoCant(1)
                    setNuevoMotivo("")
                    nuevoSubmit.resetPending()
                    setModalNuevo(true)
                  }}
                >
                  <Plus className="mr-1.5 size-4" />
                  {quickTipo !== "__ALL__"
                    ? `Registrar ${quickTipo}`
                    : "Nuevo movimiento"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : vista === "tabla" ? (
          <div className="space-y-3">
            <Card className="overflow-hidden border-border/90 py-0 shadow-xs">
              <Table>
                <TableHeader className="bg-muted/60">
                  <TableRow>
                    <SortableHead
                      label="Folio / Fecha"
                      active={sortKey === "fechaHora"}
                      dir={sortDir}
                      onSort={() => handleSort("fechaHora")}
                      className="w-[155px]"
                    />
                    <SortableHead
                      label="Tipo"
                      active={sortKey === "tipoMovimiento"}
                      dir={sortDir}
                      onSort={() => handleSort("tipoMovimiento")}
                      className="w-[125px]"
                    />
                    <SortableHead
                      label="Producto / SKU"
                      active={sortKey === "nombreProducto"}
                      dir={sortDir}
                      onSort={() => handleSort("nombreProducto")}
                    />
                    <TableHead>Ruta / Autor</TableHead>
                    <SortableHead
                      label="Cant. / Saldo"
                      active={sortKey === "cantidad"}
                      dir={sortDir}
                      onSort={() => handleSort("cantidad")}
                      align="right"
                    />
                    <SortableHead
                      label="Estado"
                      active={sortKey === "estado"}
                      dir={sortDir}
                      onSort={() => handleSort("estado")}
                      align="right"
                      className="w-[110px]"
                    />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedMovements.map((m) => (
                  <TableRow
                    key={m.id}
                    onClick={() => openComprobante(m)}
                    className={cn(
                      "cursor-pointer transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-muted/50",
                      isAnulado(m.estado) && "opacity-60"
                    )}
                  >
                    <TableCell>
                      <div className="font-mono text-xs font-semibold text-foreground">
                        {m.referencia}
                      </div>
                      <div className="mt-0.5 whitespace-nowrap font-mono text-[11px] tabular-nums text-muted-foreground">
                        {m.fechaHora}
                      </div>
                    </TableCell>
                    <TableCell>{tipoBadge(m.tipoMovimiento, m.estado)}</TableCell>
                    <TableCell className="max-w-[260px]">
                      <div className="truncate font-medium text-foreground">
                        {m.nombreProducto}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                        <span>{m.codigoSKU}</span>
                        {m.loteVencimiento && (
                          <span className="rounded border border-border/80 bg-muted/60 px-1.5 py-0 text-[10px] text-foreground/80">
                            Lote: {m.loteVencimiento}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <div className="truncate text-xs text-foreground/90">
                        <span>{m.bodegaOrigen || "Externo"}</span>
                        <span className="mx-1.5 text-muted-foreground">→</span>
                        <span>{m.bodegaDestino || "Externo"}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        Por {m.nombreUsuarioAutor}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      <div className="text-xs font-semibold text-foreground">
                        {m.cantidad} u.
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {m.saldoAnterior} →{" "}
                        <strong className="font-medium text-foreground">
                          {m.saldoResultante}
                        </strong>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {isAnulado(m.estado) ? (
                        <Badge
                          variant="outline"
                          className="gap-1.5 text-xs text-muted-foreground"
                        >
                          <span className="size-1.5 rounded-full bg-zinc-400" />
                          Anulado
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="gap-1.5 border-emerald-500/25 bg-emerald-500/10 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                        >
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          Confirmado
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <TablePagination
            totalItems={sortedMovements.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
            itemLabel="movimientos"
          />
        </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
              {paginatedMovements.map((m) => (
              <Card
                key={m.id}
                onClick={() => openComprobante(m)}
                className={cn(
                  "st-mov-card st-interactive-card cursor-pointer border-border/90 py-0",
                  isAnulado(m.estado) && "opacity-65"
                )}
              >
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {m.referencia}
                    </span>
                    {tipoBadge(m.tipoMovimiento, m.estado)}
                  </div>
                  <div>
                    <p className="line-clamp-1 text-sm font-semibold text-foreground">
                      {m.nombreProducto}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted-foreground">
                      <span>{m.codigoSKU}</span>
                      {m.loteVencimiento && (
                        <span className="rounded border border-border/80 bg-muted/60 px-1.5 py-0 text-[10px] text-foreground/80">
                          Lote: {m.loteVencimiento}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs text-muted-foreground">
                    <span className="truncate">
                      {m.bodegaOrigen || "Ext."} → {m.bodegaDestino || "Ext."}
                    </span>
                    <span className="ml-2 shrink-0 font-mono font-bold tabular-nums text-foreground">
                      ×{m.cantidad}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{m.nombreUsuarioAutor}</span>
                    <span className="tabular-nums">{m.fechaHora}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <TablePagination
            totalItems={sortedMovements.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
            itemLabel="movimientos"
          />
        </div>
        )}
      </div>

      {/* Modal: Nuevo Movimiento */}
      <Dialog
        open={modalNuevo}
        onOpenChange={(open) => {
          setModalNuevo(open)
          if (!open) nuevoSubmit.resetPending()
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[580px]">
          <DialogHeader>
            <DialogTitle>Registrar movimiento</DialogTitle>
            <DialogDescription>
              Actualiza el stock en línea y genera un folio trazable en el kardex.
            </DialogDescription>
          </DialogHeader>

          <form
            action={`${data.ctx}/movimientos`}
            method="post"
            encType="multipart/form-data"
            onSubmit={(e) =>
              nuevoSubmit.handleSubmit(e, () => {
                if (!nuevoProdId) {
                  toast.error(
                    "Selecciona un producto para registrar el movimiento."
                  )
                  return false
                }
                if (insufficientNuevoStock && selectedNuevoProd) {
                  toast.error(
                    `Stock insuficiente: solo hay ${selectedNuevoProd.stockDisponible} unidades disponibles.`
                  )
                  return false
                }
                return true
              })
            }
            className="space-y-4"
          >
            <input type="hidden" name="vista" value={vista} />
            <input type="hidden" name="tipoMovimiento" value={nuevoTipo} />
            <input type="hidden" name="idProducto" value={nuevoProdId} />

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Tipo de operación</Label>
                <Select value={nuevoTipo} onValueChange={setNuevoTipo}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIPOS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Producto</Label>
                <Select value={nuevoProdId} onValueChange={setNuevoProdId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona SKU" />
                  </SelectTrigger>
                  <SelectContent>
                    {data.productos.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.codigoSKU} — {p.nombre} ({p.stockDisponible})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {showOrigen && (
                <div className="space-y-1.5">
                  <Label htmlFor="mov-bod-orig">Bodega origen</Label>
                  <Input
                    id="mov-bod-orig"
                    name="bodegaOrigen"
                    list="bodegas-list"
                    defaultValue="Bodega Central"
                    required
                  />
                </div>
              )}

              {showDestino && (
                <div className="space-y-1.5">
                  <Label htmlFor="mov-bod-dest">Bodega destino</Label>
                  <Input
                    id="mov-bod-dest"
                    name="bodegaDestino"
                    list="bodegas-list"
                    defaultValue="Bodega Central"
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mov-cant">Cantidad</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNuevoCant((c) => Math.max(1, c - 10))}
                    className="font-mono text-xs"
                  >
                    -10
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNuevoCant((c) => Math.max(1, c - 1))}
                    className="font-mono text-xs"
                  >
                    -1
                  </Button>
                  <Input
                    id="mov-cant"
                    name="cantidad"
                    type="number"
                    min="1"
                    inputMode="numeric"
                    value={nuevoCant}
                    onChange={(e) =>
                      setNuevoCant(Math.max(1, Number(e.target.value) || 1))
                    }
                    required
                    className="w-24 text-center font-mono font-semibold"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNuevoCant((c) => c + 1)}
                    className="font-mono text-xs"
                  >
                    +1
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNuevoCant((c) => c + 10)}
                    className="font-mono text-xs"
                  >
                    +10
                  </Button>
                </div>

                {selectedNuevoProd && projectedNuevoStock !== null && (
                  <div
                    className={cn(
                      "mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs",
                      insufficientNuevoStock
                        ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        : "border-border/70 bg-muted/45 text-muted-foreground"
                    )}
                  >
                    {insufficientNuevoStock ? (
                      <span className="flex items-center gap-1.5 font-medium">
                        <AlertCircle className="size-3.5 shrink-0" />
                        Stock insuficiente: solo hay{" "}
                        <strong className="font-mono">
                          {selectedNuevoProd.stockDisponible}
                        </strong>{" "}
                        u. disponibles.
                      </span>
                    ) : (
                      <span>
                        Stock actual:{" "}
                        <strong className="font-mono text-foreground">
                          {selectedNuevoProd.stockDisponible} u.
                        </strong>
                      </span>
                    )}
                    <span className="font-mono font-semibold text-foreground">
                      Saldo estimado: {projectedNuevoStock} u.
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mov-lote">Lote / Vencimiento (opcional)</Label>
                <Input
                  id="mov-lote"
                  name="loteVencimiento"
                  placeholder="LOTE-2026-A"
                  className="font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mov-evidencia">
                  Evidencia / Remisión (opcional)
                </Label>
                <Input
                  id="mov-evidencia"
                  name="evidencia"
                  type="file"
                  accept="image/*,.pdf"
                  className="cursor-pointer file:mr-2 file:rounded file:border-0 file:bg-muted file:px-2 file:py-1 file:text-xs file:text-foreground"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mov-motivo">Motivo / Justificación</Label>
                <Textarea
                  id="mov-motivo"
                  name="motivo"
                  rows={2}
                  required
                  value={nuevoMotivo}
                  onChange={(e) => setNuevoMotivo(e.target.value)}
                  placeholder="Orden de compra, despacho a cliente o reposición interna..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalNuevo(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="liquidPrimary"
                pending={nuevoSubmit.pending}
              >
                Registrar movimiento
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Carga Masiva FIFO */}
      <Dialog
        open={modalMasiva}
        onOpenChange={(open) => {
          setModalMasiva(open)
          if (!open) masivaSubmit.resetPending()
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Carga masiva de lote FIFO</DialogTitle>
            <DialogDescription>
              Procesa múltiples SKUs en una sola operación compartiendo bodega y motivo.
            </DialogDescription>
          </DialogHeader>

          <form
            action={`${data.ctx}/movimientos`}
            method="post"
            onSubmit={(e) =>
              masivaSubmit.handleSubmit(e, () => {
                if (masivaAnalysis.hasInsufficient) {
                  toast.error(
                    "Hay líneas de salida que superan el stock disponible. Corrígelas antes de procesar."
                  )
                  return false
                }
                return true
              })
            }
            className="space-y-4"
          >
            <input type="hidden" name="accion" value="masiva" />
            <input type="hidden" name="vista" value={vista} />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="masiva-bodega">Bodega del lote</Label>
                <Input
                  id="masiva-bodega"
                  name="masivaBodega"
                  list="bodegas-list"
                  defaultValue="Bodega Central"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="masiva-motivo">Motivo general</Label>
                <Input
                  id="masiva-motivo"
                  name="masivaMotivo"
                  required
                  defaultValue="Recepción masiva de mercancía"
                />
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Líneas del lote ({masivaRows.length})
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addMasivaRow}
                  className="h-7 text-xs"
                >
                  <Plus className="mr-1 size-3.5" />
                  Añadir línea
                </Button>
              </div>

              <div
                ref={masivaListRef}
                className="max-h-[260px] space-y-2 overflow-y-auto pr-1"
              >
                <AnimatePresence initial={false}>
                  {masivaRows.map((row, idx) => {
                    const info = masivaAnalysis.rows[idx]
                    const bad = Boolean(info?.insufficient)
                    return (
                    <motion.div
                      key={row.uid}
                      layout
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                      className={cn(
                        "grid grid-cols-12 items-center gap-2 rounded-lg border p-2",
                        bad
                          ? "border-rose-500/50 bg-rose-500/8"
                          : "border-border/70 bg-[var(--glass-bg-subtle)]"
                      )}
                    >
                    <input
                      type="hidden"
                      name="masivaProducto"
                      value={row.idProducto}
                    />
                    <input type="hidden" name="masivaTipo" value={row.tipo} />
                    <input
                      type="hidden"
                      name="masivaCantidad"
                      value={row.cantidad}
                    />

                    <div className="col-span-6">
                      <Select
                        value={row.idProducto}
                        onValueChange={(v) =>
                          setMasivaRows((prev) =>
                            prev.map((r) =>
                              r.uid === row.uid ? { ...r, idProducto: v } : r
                            )
                          )
                        }
                      >
                        <SelectTrigger className="h-8 w-full text-xs">
                          <SelectValue placeholder="Producto" />
                        </SelectTrigger>
                        <SelectContent>
                          {data.productos.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.codigoSKU} — {p.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="col-span-3">
                      <Select
                        value={row.tipo}
                        onValueChange={(v) =>
                          setMasivaRows((prev) =>
                            prev.map((r) =>
                              r.uid === row.uid ? { ...r, tipo: v } : r
                            )
                          )
                        }
                      >
                        <SelectTrigger className="h-8 w-full text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Entrada">Entrada</SelectItem>
                          <SelectItem value="Salida">Salida</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="col-span-2">
                      <Input
                        type="number"
                        min="1"
                        inputMode="numeric"
                        value={row.cantidad}
                        onChange={(e) => {
                          const qty = Math.max(1, Number(e.target.value) || 1)
                          setMasivaRows((prev) =>
                            prev.map((r) =>
                              r.uid === row.uid ? { ...r, cantidad: qty } : r
                            )
                          )
                        }}
                        className="h-8 text-center font-mono text-xs"
                      />
                    </div>

                    <div className="col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={masivaRows.length <= 1}
                        onClick={() =>
                          setMasivaRows((prev) =>
                            prev.filter((r) => r.uid !== row.uid)
                          )
                        }
                        className="size-8 text-muted-foreground hover:text-rose-600"
                        title="Quitar línea"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                    </motion.div>
                    )
                  })}
                </AnimatePresence>
              </div>
              {masivaAnalysis.hasInsufficient && (
                <p className="flex items-center gap-1.5 pt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  <AlertCircle className="size-3.5 shrink-0" />
                  Una o más salidas exceden el stock disponible en esa línea del lote.
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalMasiva(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" pending={masivaSubmit.pending}>
                Procesar carga masiva
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Comprobante de Movimiento (#areaComprobante) */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        <DialogContent className="sm:max-w-[560px]">
          {selected && (
            <>
              <div id="areaComprobante" className="space-y-4">
                <DialogHeader>
                  <div className="flex items-center justify-between pr-6">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Folio {selected.referencia}
                    </span>
                    {tipoBadge(selected.tipoMovimiento, selected.estado)}
                  </div>
                  <DialogTitle className="mt-1">
                    {selected.nombreProducto}
                  </DialogTitle>
                  <DialogDescription className="font-mono text-xs">
                    SKU {selected.codigoSKU} · {selected.fechaHora}
                  </DialogDescription>
                </DialogHeader>

                <Separator />

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-muted/60 p-3">
                    <p className="text-muted-foreground">Origen</p>
                    <p className="mt-0.5 font-semibold text-foreground">
                      {selected.bodegaOrigen || "Proveedor / Externo"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/60 p-3">
                    <p className="text-muted-foreground">Destino</p>
                    <p className="mt-0.5 font-semibold text-foreground">
                      {selected.bodegaDestino || "Cliente / Externo"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-muted-foreground">Cantidad operada</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-foreground">
                      {selected.cantidad}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-muted-foreground">Traza de saldo</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                      {selected.saldoAnterior} → {selected.saldoResultante}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  {selected.loteVencimiento && (
                    <div className="mb-2 flex items-center justify-between rounded-lg border border-border/80 bg-muted/40 px-3 py-2">
                      <span className="text-muted-foreground">
                        Lote / Vencimiento
                      </span>
                      <span className="font-mono font-semibold text-foreground">
                        {selected.loteVencimiento}
                      </span>
                    </div>
                  )}
                  <p className="font-medium text-muted-foreground">
                    Autor y motivo
                  </p>
                  <p className="font-semibold text-foreground">
                    {selected.nombreUsuarioAutor}
                  </p>
                  <p className="rounded-md bg-muted/60 p-2.5 text-foreground/90">
                    {selected.motivo || "Sin notas adicionales."}
                  </p>
                </div>

                {selected.rutaEvidencia && (
                  <div className="text-xs">
                    <a
                      href={
                        selected.rutaEvidencia.startsWith("/")
                          ? selected.rutaEvidencia
                          : `${data.ctx}/${selected.rutaEvidencia}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                    >
                      <FileText className="size-3.5" />
                      Ver documento de evidencia adjunto
                    </a>
                  </div>
                )}
              </div>

              <DialogFooter className="no-print flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <CustomizableSlot
                  id="mov-btn-anular"
                  label="Botón Anular asiento"
                >
                  <div>
                    {!isAnulado(selected.estado) && (
                      <>
                        <form
                          id="form-anular-movimiento"
                          action={`${data.ctx}/movimientos`}
                          method="post"
                          className="hidden"
                        >
                          <input type="hidden" name="accion" value="anular" />
                          <input type="hidden" name="vista" value={vista} />
                          <input
                            type="hidden"
                            name="idMovimiento"
                            value={selected.id}
                          />
                        </form>
                        <HoldConfirmButton
                          key={selected.id}
                          formId="form-anular-movimiento"
                          label="Anular contra-asiento"
                          icon={<Ban className="size-4" />}
                          hintLabel="Mantén presionado 1.4s para revertir stock"
                        />
                      </>
                    )}
                  </div>
                </CustomizableSlot>

                <div className="flex items-center gap-2">
                  <CustomizableSlot
                    id="mov-btn-imprimir"
                    label="Botón Imprimir"
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => window.print()}
                      className="gap-1.5"
                    >
                      <Printer className="size-4" />
                      Imprimir
                    </Button>
                  </CustomizableSlot>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setSelected(null)}
                  >
                    Cerrar
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      <datalist id="bodegas-list">
        {BODEGAS.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>
    </AppShell>
  )
}
