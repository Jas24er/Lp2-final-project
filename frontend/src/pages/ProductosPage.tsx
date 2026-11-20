import { useEffect, useMemo, useRef, useState } from "react"
import gsap from "gsap"
import { LayoutGroup, motion } from "motion/react"
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Download,
  FolderTree,
  ImagePlus,
  Package,
  Plus,
  Ruler,
  Search,
  Trash2,
  X,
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
import type { ProductoItem, SsrPayload } from "@/lib/ssr"
import { useSubmitPending } from "@/lib/use-submit-pending"
import { cn } from "@/lib/utils"

type StockFilter = "all" | "ok" | "low" | "out"
type ProductSortKey =
  | "nombre"
  | "codigoSKU"
  | "nombreCategoria"
  | "precio"
  | "stockDisponible"
  | "stockMinimo"
  | "estado"

function stockStatusRank(p: ProductoItem): number {
  if (p.stockDisponible <= 0) return 0
  if (p.stockDisponible <= p.stockMinimo) return 1
  return 2
}

function stockStatusBadge(p: ProductoItem) {
  if (p.stockDisponible <= 0) {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-rose-500/25 bg-rose-500/10 font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
      >
        <span className="size-1.5 rounded-full bg-rose-500" />
        Agotado
      </Badge>
    )
  }
  if (p.stockDisponible <= p.stockMinimo) {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-amber-500/25 bg-amber-500/10 font-medium text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
      >
        <span className="size-1.5 rounded-full bg-amber-500" />
        Stock bajo
      </Badge>
    )
  }
  return (
    <Badge
      variant="outline"
      className="gap-1.5 border-emerald-500/25 bg-emerald-500/10 font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
    >
      <span className="size-1.5 rounded-full bg-emerald-500" />
      En stock
    </Badge>
  )
}

function CopySkuButton({
  sku,
  className,
}: {
  sku: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard?.writeText(sku)
    setCopied(true)
    toast.success(`SKU copiado: ${sku}`)
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "SKU copiado" : "Copiar SKU"}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-background/85 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out)] hover:border-foreground/25 hover:bg-muted active:scale-[0.97]",
        copied &&
          "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        className
      )}
    >
      <span>{sku}</span>
      <span className="relative inline-flex size-3 items-center justify-center">
        <Copy
          className={cn(
            "size-2.5 transition-[opacity,transform,filter] duration-[180ms] ease-[var(--ease-out)]",
            copied
              ? "scale-75 opacity-0 blur-[2px]"
              : "scale-100 opacity-60 blur-0"
          )}
        />
        <Check
          className={cn(
            "absolute size-3 text-emerald-500 transition-[opacity,transform,filter] duration-[180ms] ease-[var(--ease-out)]",
            copied
              ? "scale-100 opacity-100 blur-0"
              : "scale-75 opacity-0 blur-[2px]"
          )}
        />
      </span>
    </button>
  )
}

function imgSrc(ctx: string, ruta: string): string {
  if (!ruta) return ""
  if (ruta.startsWith("http") || ruta.startsWith("blob:") || ruta.startsWith("/")) {
    return ruta
  }
  return `${ctx}/${ruta}`
}

export function ProductosPage({ data }: { data: SsrPayload }) {
  const { resolvedTheme } = useTheme()
  const { navVersion } = useNavigation()
  const scopeRef = useRef<HTMLDivElement>(null)

  const [vista, setVista] = useState<string>(
    data.vista === "tabla" ? "tabla" : "catalogo"
  )
  const [stockFilter, setStockFilter] = useState<StockFilter>("all")
  const [catFilter, setCatFilter] = useState<string>("__ALL__")
  const [sortKey, setSortKey] = useState<ProductSortKey>("nombre")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [syncedNav, setSyncedNav] = useState(navVersion)
  if (syncedNav !== navVersion) {
    setSyncedNav(navVersion)
    setVista(data.vista === "tabla" ? "tabla" : "catalogo")
    setPage(1)
  }

  const [modalAgregar, setModalAgregar] = useState(false)
  const [modalCategorias, setModalCategorias] = useState(
    data.openModal === "categorias"
  )
  const [modalUnidades, setModalUnidades] = useState(
    data.openModal === "unidades"
  )

  const [selected, setSelected] = useState<ProductoItem | null>(null)
  const createSubmit = useSubmitPending()
  const editSubmit = useSubmitPending()
  const catSubmit = useSubmitPending()
  const unitSubmit = useSubmitPending()

  // Form states for Radix Select synchronization & inline validation
  const defaultCatId = data.categorias[0]?.id ?? ""
  const defaultUnitId = data.unidades[0]?.id ?? ""

  const [createCatId, setCreateCatId] = useState(defaultCatId)
  const [createPreview, setCreatePreview] = useState("")
  const [createNombre, setCreateNombre] = useState("")
  const [createSku, setCreateSku] = useState("")
  const [createPrecio, setCreatePrecio] = useState("0.00")
  const [createStockIni, setCreateStockIni] = useState("0")
  const [createStockMin, setCreateStockMin] = useState("5")

  const [editCatId, setEditCatId] = useState("")
  const [editPreview, setEditPreview] = useState("")
  const [editSku, setEditSku] = useState("")
  const [editPrecio, setEditPrecio] = useState("")
  const [editStockMin, setEditStockMin] = useState("")

  const [catUnitId, setCatUnitId] = useState(defaultUnitId)
  const [unitBase, setUnitBase] = useState("Unidad")

  const createSkuDuplicate = useMemo(() => {
    const sku = createSku.trim().toUpperCase()
    if (!sku) return false
    return data.productos.some((p) => p.codigoSKU.toUpperCase() === sku)
  }, [createSku, data.productos])

  const createPrecioInvalid =
    createPrecio !== "" &&
    (!Number.isFinite(Number(createPrecio)) || Number(createPrecio) < 0)
  const createStockIniInvalid =
    createStockIni !== "" &&
    (!Number.isFinite(Number(createStockIni)) || Number(createStockIni) < 0)
  const createStockMinInvalid =
    createStockMin !== "" &&
    (!Number.isFinite(Number(createStockMin)) || Number(createStockMin) < 0)
  const createStockLowWarn =
    !createStockIniInvalid &&
    !createStockMinInvalid &&
    createStockIni !== "" &&
    createStockMin !== "" &&
    Number(createStockIni) <= Number(createStockMin)

  const editSkuDuplicate = useMemo(() => {
    if (!selected) return false
    const sku = editSku.trim().toUpperCase()
    if (!sku) return false
    return data.productos.some(
      (p) => p.id !== selected.id && p.codigoSKU.toUpperCase() === sku
    )
  }, [editSku, selected, data.productos])

  const editPrecioInvalid =
    editPrecio !== "" &&
    (!Number.isFinite(Number(editPrecio)) || Number(editPrecio) < 0)
  const editStockMinInvalid =
    editStockMin !== "" &&
    (!Number.isFinite(Number(editStockMin)) || Number(editStockMin) < 0)

  const counts = useMemo(() => {
    let ok = 0
    let low = 0
    let out = 0
    for (const p of data.productos) {
      if (p.stockDisponible <= 0) out++
      else if (p.stockDisponible <= p.stockMinimo) low++
      else ok++
    }
    return { all: data.productos.length, ok, low, out }
  }, [data.productos])

  const filteredProducts = useMemo(() => {
    return data.productos.filter((p) => {
      if (catFilter !== "__ALL__" && p.idCategoria !== catFilter) return false
      if (stockFilter === "out") return p.stockDisponible <= 0
      if (stockFilter === "low")
        return p.stockDisponible > 0 && p.stockDisponible <= p.stockMinimo
      if (stockFilter === "ok") return p.stockDisponible > p.stockMinimo
      return true
    })
  }, [data.productos, catFilter, stockFilter])

  const sortedProducts = useMemo(() => {
    const copy = [...filteredProducts]
    const mult = sortDir === "asc" ? 1 : -1
    copy.sort((a, b) => {
      if (sortKey === "precio") {
        return ((Number(a.precio) || 0) - (Number(b.precio) || 0)) * mult
      }
      if (sortKey === "stockDisponible") {
        return (a.stockDisponible - b.stockDisponible) * mult
      }
      if (sortKey === "stockMinimo") {
        return (a.stockMinimo - b.stockMinimo) * mult
      }
      if (sortKey === "estado") {
        return (stockStatusRank(a) - stockStatusRank(b)) * mult
      }
      const av = (a[sortKey] || "").toLowerCase()
      const bv = (b[sortKey] || "").toLowerCase()
      return av.localeCompare(bv, "es") * mult
    })
    return copy
  }, [filteredProducts, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return sortedProducts.slice(start, start + pageSize)
  }, [sortedProducts, safePage, pageSize])

  const handleSort = (key: ProductSortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setSortDir("asc")
    }
    setPage(1)
  }

  const openCreateModal = (prefillName = "") => {
    setCreatePreview("")
    setCreateCatId(defaultCatId)
    setCreateNombre(prefillName)
    setCreateSku("")
    setCreatePrecio("0.00")
    setCreateStockIni("0")
    setCreateStockMin("5")
    createSubmit.resetPending()
    setModalAgregar(true)
  }

  const openProductDetail = (p: ProductoItem) => {
    setEditCatId(p.idCategoria || defaultCatId)
    setEditPreview("")
    setEditSku(p.codigoSKU)
    setEditPrecio(p.precio)
    setEditStockMin(String(p.stockMinimo))
    editSubmit.resetPending()
    setSelected(p)
  }

  const exportProductsCsv = () => {
    if (filteredProducts.length === 0) {
      toast.error("No hay productos visibles para exportar.")
      return
    }
    const headers = [
      "SKU",
      "Nombre",
      "Categoría",
      "Precio",
      "StockDisponible",
      "StockMinimo",
      "Descripción",
    ]
    const esc = (v: string | number) =>
      `"${String(v ?? "").replace(/"/g, '""')}"`
    const rows = filteredProducts.map((p) =>
      [
        p.codigoSKU,
        p.nombre,
        p.nombreCategoria || "Sin categoría",
        p.precio,
        p.stockDisponible,
        p.stockMinimo,
        p.descripcion,
      ]
        .map(esc)
        .join(",")
    )
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "stoncks-productos.csv"
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Catálogo exportado (${filteredProducts.length} SKUs).`)
  }

  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      if (vista === "catalogo") {
        const cards = gsap.utils.toArray<HTMLElement>(
          ".st-catalog-card",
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
              stagger: (i) => Math.min(i * 0.024, 0.14),
              ease: "power3.out",
              clearProps: "transform,opacity",
            }
          )
        }
      }
    })
    return () => mm.revert()
  }, [vista])

  useEffect(() => {
    return () => {
      if (createPreview.startsWith("blob:")) URL.revokeObjectURL(createPreview)
    }
  }, [createPreview])

  useEffect(() => {
    return () => {
      if (editPreview.startsWith("blob:")) URL.revokeObjectURL(editPreview)
    }
  }, [editPreview])

  const handleFilePreview = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0]
    if (file) {
      setter(URL.createObjectURL(file))
    } else {
      setter("")
    }
  }

  return (
    <AppShell
      data={data}
      title="Productos"
      subtitle="Catálogo operativo, existencias mínimas, categorías y unidades."
      actions={
        <div data-tour="prod-actions" className="flex flex-wrap items-center gap-2">
          <CustomizableSlot id="prod-btn-categorias" label="Botón Categorías">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalCategorias(true)}
              className="gap-1.5"
            >
              <FolderTree className="size-4 text-muted-foreground" />
              Categorías
              <span className="ml-0.5 rounded bg-muted px-1.5 py-0.2 font-mono text-[11px] text-muted-foreground">
                {data.categorias.length}
              </span>
            </Button>
          </CustomizableSlot>

          <CustomizableSlot id="prod-btn-unidades" label="Botón Unidades">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalUnidades(true)}
              className="gap-1.5"
            >
              <Ruler className="size-4 text-muted-foreground" />
              Unidades
              <span className="ml-0.5 rounded bg-muted px-1.5 py-0.2 font-mono text-[11px] text-muted-foreground">
                {data.unidades.length}
              </span>
            </Button>
          </CustomizableSlot>

          <CustomizableSlot id="prod-btn-exportar" label="Botón Exportar CSV">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={exportProductsCsv}
              className="gap-1.5"
            >
              <Download className="size-4 text-muted-foreground" />
              <span className="hidden sm:inline">Exportar CSV</span>
            </Button>
          </CustomizableSlot>

          <CustomizableSlot id="prod-btn-agregar" label="Botón Agregar">
            <Button
              type="button"
              variant="liquidPrimary"
              size="sm"
              onClick={() => openCreateModal()}
              className="gap-1.5"
            >
              <Plus className="size-4" />
              Agregar producto
            </Button>
          </CustomizableSlot>
        </div>
      }
    >
      <div ref={scopeRef} className="space-y-4">
        {/* Toolbar: Search + Quick filters + View toggle */}
        <Card data-tour="prod-toolbar" className="border-border/90 py-0 shadow-xs">
          <CardContent className="space-y-3 p-3.5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <form
                key={navVersion}
                action={`${data.ctx}/productos`}
                method="get"
                className="flex flex-1 items-center gap-2"
              >
                <input type="hidden" name="vista" value={vista} />
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    data-search-input
                    name="buscar"
                    defaultValue={data.buscar}
                    placeholder="Buscar por nombre o SKU… (/)"
                    className="pl-9 pr-8"
                  />
                  {data.buscar && (
                    <a
                      href={`${data.ctx}/productos?vista=${vista}`}
                      title="Limpiar búsqueda"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </a>
                  )}
                </div>
                <Button type="submit" variant="secondary" size="sm">
                  Buscar
                </Button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
                <Select
                  value={catFilter}
                  onValueChange={(val) => {
                    setCatFilter(val)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className="h-9 w-[165px] text-xs">
                    <SelectValue placeholder="Categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">Todas las categorías</SelectItem>
                    {data.categorias.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={`${sortKey}|${sortDir}`}
                  onValueChange={(val) => {
                    const [k, d] = val.split("|") as [ProductSortKey, SortDir]
                    setSortKey(k)
                    setSortDir(d)
                    setPage(1)
                  }}
                >
                  <SelectTrigger
                    className="h-9 w-[165px] text-xs"
                    aria-label="Ordenar productos"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nombre|asc">Nombre (A–Z)</SelectItem>
                    <SelectItem value="nombre|desc">Nombre (Z–A)</SelectItem>
                    <SelectItem value="stockDisponible|asc">
                      Menor stock primero
                    </SelectItem>
                    <SelectItem value="stockDisponible|desc">
                      Mayor stock primero
                    </SelectItem>
                    <SelectItem value="precio|desc">Mayor precio</SelectItem>
                    <SelectItem value="precio|asc">Menor precio</SelectItem>
                    <SelectItem value="estado|asc">Críticos primero</SelectItem>
                  </SelectContent>
                </Select>

                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {filteredProducts.length}{" "}
                  {filteredProducts.length === 1 ? "producto" : "productos"}
                </span>

                <CustomizableSlot
                  id="prod-view-toggle"
                  label="Selector de vista"
                >
                  <LiquidNavbar
                    items={[
                      { label: "Catálogo", icon: NimbusIcons.grid, fx: "pop" },
                      { label: "Tabla", icon: NimbusIcons.table, fx: "wave" },
                    ]}
                    active={vista === "catalogo" ? 0 : 1}
                    onChange={(idx) => setVista(idx === 0 ? "catalogo" : "tabla")}
                    tone={resolvedTheme}
                    size="sm"
                    compact={false}
                    responsiveCompact={false}
                    ariaLabel="Selector de vista de productos"
                  />
                </CustomizableSlot>
              </div>
            </div>

            <CustomizableSlot
              id="prod-quick-filters"
              label="Filtros de estado"
              block
            >
              <LayoutGroup id="prod-quick-filters">
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
                  {(
                    [
                      { id: "all", label: "Todos", count: counts.all },
                      { id: "ok", label: "En stock", count: counts.ok },
                      { id: "low", label: "Stock bajo", count: counts.low },
                      { id: "out", label: "Agotados", count: counts.out },
                    ] as { id: StockFilter; label: string; count: number }[]
                  ).map((chip) => {
                    const active = stockFilter === chip.id
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => {
                          setStockFilter(chip.id)
                          setPage(1)
                        }}
                        className={cn(
                          "relative inline-flex items-center gap-1.5 overflow-hidden rounded-full border px-2.5 py-1 text-xs font-medium transition-[color,border-color] duration-150 ease-[var(--ease-out)]",
                          active
                            ? "border-primary text-primary-foreground"
                            : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="prod-chip-pill"
                            aria-hidden="true"
                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                            className="pointer-events-none absolute inset-0 rounded-full bg-primary shadow-2xs"
                          />
                        )}
                        <span className="relative z-10">{chip.label}</span>
                        <span
                          className={cn(
                            "relative z-10 rounded-full px-1.5 font-mono text-[10px] tabular-nums",
                            active
                              ? "bg-primary-foreground/15 text-primary-foreground"
                              : "bg-background text-muted-foreground"
                          )}
                        >
                          {chip.count}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </LayoutGroup>
            </CustomizableSlot>
          </CardContent>
        </Card>

        {/* Empty State */}
        {filteredProducts.length === 0 ? (
          <Card className="border-dashed border-border bg-card/60">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Package className="size-6" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                {data.buscar || stockFilter !== "all" || catFilter !== "__ALL__"
                  ? "Sin coincidencias para este filtro"
                  : "Catálogo vacío"}
              </h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {data.buscar
                  ? `No hay resultados para "${data.buscar}".`
                  : stockFilter !== "all" || catFilter !== "__ALL__"
                    ? "Prueba restablecer los filtros de estado o categoría."
                    : "Registra tu primer SKU para controlar existencias mínimas."}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {(stockFilter !== "all" || catFilter !== "__ALL__") && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setStockFilter("all")
                      setCatFilter("__ALL__")
                      setPage(1)
                    }}
                  >
                    Mostrar todos
                  </Button>
                )}
                {data.buscar && (
                  <>
                    <Button asChild variant="outline" size="sm">
                      <a href={`${data.ctx}/productos?vista=${vista}`}>
                        Limpiar búsqueda
                      </a>
                    </Button>
                    <Button
                      type="button"
                      variant="liquidPrimary"
                      size="sm"
                      onClick={() => openCreateModal(data.buscar)}
                    >
                      <Plus className="mr-1.5 size-4" />
                      Crear «{data.buscar}»
                    </Button>
                  </>
                )}
                {!data.buscar && data.productos.length === 0 && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openCreateModal()}
                  >
                    <Plus className="mr-1.5 size-4" />
                    Agregar primer producto
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : vista === "tabla" ? (
          <div className="space-y-3">
            <Card className="overflow-hidden border-border/90 py-0 shadow-xs">
              <Table>
                <TableHeader className="bg-muted/60">
                  <TableRow>
                    <TableHead className="w-[64px]">Imagen</TableHead>
                    <SortableHead
                      label="Producto"
                      active={sortKey === "nombre"}
                      dir={sortDir}
                      onSort={() => handleSort("nombre")}
                    />
                    <SortableHead
                      label="SKU"
                      active={sortKey === "codigoSKU"}
                      dir={sortDir}
                      onSort={() => handleSort("codigoSKU")}
                    />
                    <SortableHead
                      label="Categoría"
                      active={sortKey === "nombreCategoria"}
                      dir={sortDir}
                      onSort={() => handleSort("nombreCategoria")}
                    />
                    <SortableHead
                      label="Precio"
                      active={sortKey === "precio"}
                      dir={sortDir}
                      onSort={() => handleSort("precio")}
                      align="right"
                    />
                    <SortableHead
                      label="Disponible"
                      active={sortKey === "stockDisponible"}
                      dir={sortDir}
                      onSort={() => handleSort("stockDisponible")}
                      align="right"
                    />
                    <SortableHead
                      label="Mínimo"
                      active={sortKey === "stockMinimo"}
                      dir={sortDir}
                      onSort={() => handleSort("stockMinimo")}
                      align="right"
                    />
                    <SortableHead
                      label="Estado"
                      active={sortKey === "estado"}
                      dir={sortDir}
                      onSort={() => handleSort("estado")}
                    />
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedProducts.map((p) => (
                  <TableRow
                    key={p.id}
                    className="group cursor-pointer hover:bg-muted/50"
                    onClick={() => openProductDetail(p)}
                  >
                    <TableCell>
                      {p.rutaImagen ? (
                        <img
                          src={imgSrc(data.ctx, p.rutaImagen)}
                          alt={p.nombre}
                          className="size-10 rounded-lg border border-border bg-card object-cover"
                        />
                      ) : (
                        <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                          <Package className="size-4" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-foreground transition-colors group-hover:text-primary">
                        {p.nombre}
                      </div>
                      {p.descripcion && (
                        <div className="max-w-[260px] truncate text-xs text-muted-foreground">
                          {p.descripcion}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <CopySkuButton sku={p.codigoSKU} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {p.nombreCategoria || "Sin categoría"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-medium tabular-nums text-foreground">
                      ${p.precio}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums text-foreground">
                      {p.stockDisponible}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                      {p.stockMinimo}
                    </TableCell>
                    <TableCell>{stockStatusBadge(p)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          openProductDetail(p)
                        }}
                      >
                        Editar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <TablePagination
            totalItems={sortedProducts.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
            itemLabel="productos"
          />
        </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {paginatedProducts.map((p) => {
              const ratio =
                p.stockMinimo > 0
                  ? Math.min(
                      100,
                      Math.round((p.stockDisponible / (p.stockMinimo * 2)) * 100)
                    )
                  : p.stockDisponible > 0
                    ? 100
                    : 0
              const barColor =
                p.stockDisponible <= 0
                  ? "bg-rose-500"
                  : p.stockDisponible <= p.stockMinimo
                    ? "bg-amber-500"
                    : "bg-emerald-500"

              return (
                <Card
                  key={p.id}
                  onClick={() => openProductDetail(p)}
                  className="st-catalog-card st-interactive-card group flex cursor-pointer flex-col justify-between gap-0 overflow-hidden border-border py-0"
                >
                  <div>
                    {p.rutaImagen ? (
                      <div className="relative h-36 w-full overflow-hidden border-b border-border/80 bg-muted/40">
                        <img
                          src={imgSrc(data.ctx, p.rutaImagen)}
                          alt={p.nombre}
                          className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.02]"
                        />
                        <div className="absolute right-2.5 top-2.5">
                          {stockStatusBadge(p)}
                        </div>
                      </div>
                    ) : (
                      <div className="app-surface-grid relative flex h-36 w-full items-center justify-center overflow-hidden border-b border-border/80 bg-muted/30">
                        <div className="pointer-events-none flex flex-col items-center gap-1.5 select-none">
                          <div className="flex size-10 items-center justify-center rounded-xl border border-border/70 bg-background/75 text-muted-foreground shadow-2xs backdrop-blur-xs">
                            <Package className="size-4.5" />
                          </div>
                          <span className="rounded-md border border-border/60 bg-background/70 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                            {p.codigoSKU.slice(0, 8)}
                          </span>
                        </div>
                        <div className="absolute right-2.5 top-2.5">
                          {stockStatusBadge(p)}
                        </div>
                      </div>
                    )}

                    <CardContent className="space-y-3.5 p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <CopySkuButton sku={p.codigoSKU} />
                          <span className="truncate text-[11px] font-medium text-muted-foreground">
                            {p.nombreCategoria || "Sin categoría"}
                          </span>
                        </div>
                        <h3 className="mt-1.5 line-clamp-1 text-sm font-semibold tracking-tight text-foreground">
                          {p.nombre}
                        </h3>
                        <p
                          className={cn(
                            "mt-0.5 line-clamp-1 h-4 text-xs text-muted-foreground",
                            !p.descripcion && "opacity-55"
                          )}
                        >
                          {p.descripcion || "Sin descripción"}
                        </p>
                      </div>

                      <div className="flex items-baseline justify-between gap-2 border-t border-border/60 pt-3">
                        <span className="font-mono text-base font-semibold tracking-tight tabular-nums text-foreground">
                          ${p.precio}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Stock{" "}
                          <strong className="font-mono font-semibold tabular-nums text-foreground">
                            {p.stockDisponible}
                          </strong>
                          <span className="font-mono text-[11px] opacity-75">
                            /{p.stockMinimo} mín.
                          </span>
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground">
                            Cobertura de stock
                          </span>
                          <span className="font-mono font-medium tabular-nums text-foreground/85">
                            {ratio}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out)] ${barColor}`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </div>
                </Card>
              )
            })}
          </div>
          <TablePagination
            totalItems={sortedProducts.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
            itemLabel="productos"
          />
        </div>
        )}
      </div>

      {/* Modal: Agregar Producto */}
      <Dialog
        open={modalAgregar}
        onOpenChange={(open) => {
          setModalAgregar(open)
          if (!open) {
            setCreatePreview("")
            createSubmit.resetPending()
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Agregar producto</DialogTitle>
            <DialogDescription>
              Registra un producto con su código, categoría y stock mínimo.
            </DialogDescription>
          </DialogHeader>

          <form
            action={`${data.ctx}/productos`}
            method="post"
            encType="multipart/form-data"
            onSubmit={(e) =>
              createSubmit.handleSubmit(e, () => {
                if (!createCatId) {
                  toast.error(
                    "Primero crea o selecciona una categoría antes de guardar."
                  )
                  return false
                }
                if (createSkuDuplicate) {
                  toast.error(`El SKU ${createSku.trim().toUpperCase()} ya existe.`)
                  return false
                }
                if (
                  createPrecioInvalid ||
                  createStockIniInvalid ||
                  createStockMinInvalid
                ) {
                  toast.error("Revisa los valores numéricos marcados en rojo.")
                  return false
                }
                return true
              })
            }
            className="space-y-4"
          >
            <input type="hidden" name="accion" value="crear" />
            <input type="hidden" name="vista" value={vista} />
            <input type="hidden" name="idCategoria" value={createCatId} />

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prod-nombre">Nombre del producto</Label>
                <Input
                  id="prod-nombre"
                  name="nombre"
                  required
                  value={createNombre}
                  onChange={(e) => setCreateNombre(e.target.value)}
                  placeholder="Ej. Laptop Dell Latitude 5440"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-sku">Código SKU</Label>
                <Input
                  id="prod-sku"
                  name="codigoSKU"
                  required
                  value={createSku}
                  onChange={(e) => setCreateSku(e.target.value)}
                  aria-invalid={createSkuDuplicate}
                  autoCapitalize="characters"
                  placeholder="TEC-001"
                  className={cn(
                    "font-mono uppercase",
                    createSkuDuplicate && "border-rose-500"
                  )}
                />
                {createSkuDuplicate && (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="size-3 shrink-0" />
                    Ya existe un producto con ese SKU.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Categoría</Label>
                {data.categorias.length > 0 ? (
                  <Select value={createCatId} onValueChange={setCreateCatId}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecciona categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      {data.categorias.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="flex items-center justify-between rounded-md border border-amber-300/60 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                    <span>Sin categorías.</span>
                    <button
                      type="button"
                      className="font-semibold underline"
                      onClick={() => {
                        setModalAgregar(false)
                        setModalCategorias(true)
                      }}
                    >
                      Crear una
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-precio">Precio unitario ($)</Label>
                <Input
                  id="prod-precio"
                  name="precio"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={createPrecio}
                  onChange={(e) => setCreatePrecio(e.target.value)}
                  aria-invalid={createPrecioInvalid}
                  required
                  className={cn(
                    "font-mono",
                    createPrecioInvalid && "border-rose-500"
                  )}
                />
                {createPrecioInvalid && (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="size-3 shrink-0" />
                    El precio no puede ser negativo.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-stock-ini">Stock inicial</Label>
                  <Input
                    id="prod-stock-ini"
                    name="stockInicial"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    value={createStockIni}
                    onChange={(e) => setCreateStockIni(e.target.value)}
                    aria-invalid={createStockIniInvalid}
                    required
                    className={cn(
                      "font-mono",
                      createStockIniInvalid && "border-rose-500"
                    )}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prod-stock-min">Stock mínimo</Label>
                  <Input
                    id="prod-stock-min"
                    name="stockMinimo"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    value={createStockMin}
                    onChange={(e) => setCreateStockMin(e.target.value)}
                    aria-invalid={createStockMinInvalid}
                    required
                    className={cn(
                      "font-mono",
                      createStockMinInvalid && "border-rose-500"
                    )}
                  />
                </div>
                {(createStockIniInvalid || createStockMinInvalid) && (
                  <p className="col-span-2 flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="size-3 shrink-0" />
                    Las existencias deben ser mayores o iguales a 0.
                  </p>
                )}
                {createStockLowWarn && (
                  <p className="col-span-2 flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="size-3 shrink-0" />
                    Nacerá en alerta de stock bajo / agotado.
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prod-desc">Descripción</Label>
                <Textarea
                  id="prod-desc"
                  name="descripcion"
                  rows={2}
                  placeholder="Especificaciones, empaque o notas operativas..."
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prod-img">Fotografía (opcional)</Label>
                <div className="flex items-center gap-3">
                  {createPreview ? (
                    <img
                      src={createPreview}
                      alt="Vista previa"
                      className="size-14 rounded-lg border border-border object-cover"
                    />
                  ) : (
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-muted text-muted-foreground">
                      <ImagePlus className="size-5" />
                    </div>
                  )}
                  <Input
                    id="prod-img"
                    name="imagen"
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFilePreview(e, setCreatePreview)}
                    className="cursor-pointer file:mr-3 file:rounded file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-foreground"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalAgregar(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="liquidPrimary"
                pending={createSubmit.pending}
              >
                Guardar producto
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Detalle / Editar / Eliminar Producto */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null)
            setEditPreview("")
            editSubmit.resetPending()
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[620px]">
          {selected && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="font-mono text-xs">
                    {selected.codigoSKU}
                  </Badge>
                  {stockStatusBadge(selected)}
                </div>
                <DialogTitle className="mt-1">{selected.nombre}</DialogTitle>
                <DialogDescription>
                  Edita los datos del producto o su fotografía. Para cambiar la cantidad en bodega, registra un movimiento.
                </DialogDescription>
              </DialogHeader>

              <form
                action={`${data.ctx}/productos`}
                method="post"
                encType="multipart/form-data"
                onSubmit={(e) =>
                  editSubmit.handleSubmit(e, () => {
                    if (editSkuDuplicate) {
                      toast.error(`El SKU ${editSku.trim().toUpperCase()} ya está asignado a otro producto.`)
                      return false
                    }
                    if (editPrecioInvalid || editStockMinInvalid) {
                      toast.error("Revisa los valores numéricos marcados en rojo.")
                      return false
                    }
                    return true
                  })
                }
                className="space-y-4"
              >
                <input type="hidden" name="accion" value="actualizar" />
                <input type="hidden" name="vista" value={vista} />
                <input type="hidden" name="idProducto" value={selected.id} />
                <input type="hidden" name="idCategoria" value={editCatId} />

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="edit-nombre">Nombre</Label>
                    <Input
                      id="edit-nombre"
                      name="nombre"
                      defaultValue={selected.nombre}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-sku">Código SKU</Label>
                    <Input
                      id="edit-sku"
                      name="codigoSKU"
                      value={editSku}
                      onChange={(e) => setEditSku(e.target.value)}
                      aria-invalid={editSkuDuplicate}
                      required
                      className={cn(
                        "font-mono uppercase",
                        editSkuDuplicate && "border-rose-500"
                      )}
                    />
                    {editSkuDuplicate && (
                      <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        <AlertCircle className="size-3 shrink-0" />
                        Ese SKU ya pertenece a otro producto.
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Categoría</Label>
                    <Select value={editCatId} onValueChange={setEditCatId}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {data.categorias.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-precio">Precio ($)</Label>
                    <Input
                      id="edit-precio"
                      name="precio"
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      value={editPrecio}
                      onChange={(e) => setEditPrecio(e.target.value)}
                      aria-invalid={editPrecioInvalid}
                      required
                      className={cn(
                        "font-mono",
                        editPrecioInvalid && "border-rose-500"
                      )}
                    />
                    {editPrecioInvalid && (
                      <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        <AlertCircle className="size-3 shrink-0" />
                        El precio debe ser mayor o igual a 0.
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1.5">
                      <Label>Stock actual</Label>
                      <Input
                        value={String(selected.stockDisponible)}
                        readOnly
                        disabled
                        className="bg-muted font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-min">Stock mínimo</Label>
                      <Input
                        id="edit-min"
                        name="stockMinimo"
                        type="number"
                        min="0"
                        inputMode="numeric"
                        value={editStockMin}
                        onChange={(e) => setEditStockMin(e.target.value)}
                        aria-invalid={editStockMinInvalid}
                        required
                        className={cn(
                          "font-mono",
                          editStockMinInvalid && "border-rose-500"
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="edit-desc">Descripción</Label>
                    <Textarea
                      id="edit-desc"
                      name="descripcion"
                      rows={2}
                      defaultValue={selected.descripcion}
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="edit-img">Reemplazar fotografía</Label>
                    <div className="flex items-center gap-3">
                      {editPreview || selected.rutaImagen ? (
                        <img
                          src={editPreview || imgSrc(data.ctx, selected.rutaImagen)}
                          alt={selected.nombre}
                          className="size-14 rounded-lg border border-border object-cover"
                        />
                      ) : (
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-muted text-muted-foreground">
                          <ImagePlus className="size-5" />
                        </div>
                      )}
                      <Input
                        id="edit-img"
                        name="imagen"
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFilePreview(e, setEditPreview)}
                        className="cursor-pointer file:mr-3 file:rounded file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-foreground"
                      />
                    </div>
                  </div>
                </div>

                <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <CustomizableSlot
                    id="prod-btn-eliminar"
                    label="Botón Eliminar producto"
                  >
                    <HoldConfirmButton
                      key={selected.id}
                      formId="form-eliminar-producto"
                      label="Eliminar producto"
                      icon={<Trash2 className="size-4" />}
                    />
                  </CustomizableSlot>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelected(null)}
                    >
                      Cerrar
                    </Button>
                    <Button type="submit" pending={editSubmit.pending}>
                      Guardar cambios
                    </Button>
                  </div>
                </DialogFooter>
              </form>

              <form
                id="form-eliminar-producto"
                action={`${data.ctx}/productos`}
                method="post"
                className="hidden"
              >
                <input type="hidden" name="accion" value="eliminar" />
                <input type="hidden" name="vista" value={vista} />
                <input type="hidden" name="idProducto" value={selected.id} />
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Categorías */}
      <Dialog
        open={modalCategorias}
        onOpenChange={(open) => {
          setModalCategorias(open)
          if (!open) catSubmit.resetPending()
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>Gestión de categorías</DialogTitle>
            <DialogDescription>
              Organiza el catálogo por familia operativa y asigna su unidad de medida base.
            </DialogDescription>
          </DialogHeader>

          <form
            action={`${data.ctx}/categorias`}
            method="post"
            onSubmit={(e) => catSubmit.handleSubmit(e)}
            className="space-y-3 rounded-xl border border-border bg-muted/40 p-3.5"
          >
            <input type="hidden" name="accion" value="crear" />
            <input type="hidden" name="idUnidadMedida" value={catUnitId} />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="cat-nombre">Nombre de categoría</Label>
                <Input
                  id="cat-nombre"
                  name="nombre"
                  required
                  placeholder="Ej. Electrónica"
                />
              </div>

              <div className="space-y-1">
                <Label>Unidad por defecto</Label>
                <Select value={catUnitId} onValueChange={setCatUnitId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona unidad" />
                  </SelectTrigger>
                  <SelectContent>
                    {data.unidades.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.nombre} ({u.simbolo})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="cat-desc">Descripción</Label>
                <div className="flex gap-2">
                  <Input
                    id="cat-desc"
                    name="descripcion"
                    placeholder="Descripción corta..."
                  />
                  <Button
                    type="submit"
                    size="sm"
                    pending={catSubmit.pending}
                    className="shrink-0"
                  >
                    Crear
                  </Button>
                </div>
              </div>
            </div>
          </form>

          <Separator />

          <div className="max-h-[260px] overflow-y-auto rounded-xl border border-border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead>Categoría</TableHead>
                  <TableHead>Unidad</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.categorias.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="py-6 text-center text-xs text-muted-foreground"
                    >
                      No hay categorías registradas.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.categorias.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <div className="font-medium text-foreground">
                          {c.nombre}
                        </div>
                        {c.descripcion && (
                          <div className="text-xs text-muted-foreground">
                            {c.descripcion}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {c.nombreUnidad}{" "}
                        {c.simboloUnidad && (
                          <span className="font-mono opacity-80">
                            ({c.simboloUnidad})
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <form
                          id={`form-del-cat-${c.id}`}
                          action={`${data.ctx}/categorias`}
                          method="post"
                          className="hidden"
                        >
                          <input type="hidden" name="accion" value="eliminar" />
                          <input type="hidden" name="idCategoria" value={c.id} />
                        </form>
                        <HoldConfirmButton
                          size="xs"
                          formId={`form-del-cat-${c.id}`}
                          label="Eliminar"
                          icon={<Trash2 className="size-3" />}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal: Unidades de Medida */}
      <Dialog
        open={modalUnidades}
        onOpenChange={(open) => {
          setModalUnidades(open)
          if (!open) unitSubmit.resetPending()
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>Unidades de medida</DialogTitle>
            <DialogDescription>
              Define unidades de conteo, empaques y factores de equivalencia.
            </DialogDescription>
          </DialogHeader>

          <form
            action={`${data.ctx}/unidades`}
            method="post"
            onSubmit={(e) => unitSubmit.handleSubmit(e)}
            className="space-y-3 rounded-xl border border-border bg-muted/40 p-3.5"
          >
            <input type="hidden" name="accion" value="crear" />
            <input type="hidden" name="unidadBase" value={unitBase} />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="uni-nombre">Nombre</Label>
                <Input
                  id="uni-nombre"
                  name="nombre"
                  required
                  placeholder="Ej. Caja x12"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="uni-simbolo">Símbolo</Label>
                <Input
                  id="uni-simbolo"
                  name="simbolo"
                  required
                  placeholder="CJ12"
                  className="font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label>Unidad base</Label>
                <Select value={unitBase} onValueChange={setUnitBase}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Unidad">Unidad</SelectItem>
                    <SelectItem value="Kilogramo">Kilogramo</SelectItem>
                    <SelectItem value="Litro">Litro</SelectItem>
                    <SelectItem value="Metro">Metro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="uni-equiv">Factor equivalente</Label>
                <div className="flex gap-2">
                  <Input
                    id="uni-equiv"
                    name="valorEquivalente"
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue="1"
                    required
                    className="font-mono"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    pending={unitSubmit.pending}
                    className="shrink-0"
                  >
                    Crear
                  </Button>
                </div>
              </div>
            </div>
          </form>

          <Separator />

          <div className="max-h-[260px] overflow-y-auto rounded-xl border border-border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead>Unidad</TableHead>
                  <TableHead>Símbolo</TableHead>
                  <TableHead>Equivalencia</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.unidades.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-6 text-center text-xs text-muted-foreground"
                    >
                      No hay unidades registradas.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.unidades.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium text-foreground">
                        {u.nombre}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {u.simbolo}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums text-muted-foreground">
                        {u.valorEquivalente} {u.unidadBase}
                      </TableCell>
                      <TableCell className="text-right">
                        <form
                          id={`form-del-unit-${u.id}`}
                          action={`${data.ctx}/unidades`}
                          method="post"
                          className="hidden"
                        >
                          <input type="hidden" name="accion" value="eliminar" />
                          <input
                            type="hidden"
                            name="idUnidadMedida"
                            value={u.id}
                          />
                        </form>
                        <HoldConfirmButton
                          size="xs"
                          formId={`form-del-unit-${u.id}`}
                          label="Eliminar"
                          icon={<Trash2 className="size-3" />}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
