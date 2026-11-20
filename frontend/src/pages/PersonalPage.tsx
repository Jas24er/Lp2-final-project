import { useEffect, useMemo, useRef, useState } from "react"
import gsap from "gsap"
import { LayoutGroup, motion } from "motion/react"
import {
  AlertCircle,
  Copy,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { AppShell } from "@/components/AppShell"
import { useTheme } from "@/components/theme-provider"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  composeFullAlias,
  MAX_ALIAS_PREFIX,
  MIN_ALIAS_SEGMENT,
  resolveCompanySlug,
  sanitizeAliasSegment,
  suggestAliasPrefixFromName,
} from "@/lib/alias"
import { CustomizableSlot } from "@/lib/customization"
import { useNavigation } from "@/lib/navigation"
import type { PersonalItem, SsrPayload } from "@/lib/ssr"
import { useSubmitPending } from "@/lib/use-submit-pending"
import { cn } from "@/lib/utils"

type TeamFilter = "all" | "active" | "inactive" | "pending"
type TeamSortKey =
  | "nombreCompleto"
  | "alias"
  | "correo"
  | "nombreRol"
  | "actividad"

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "ST"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function actividadBadge(act: string) {
  const active = !act || act.toLowerCase() === "activo"
  return active ? (
    <Badge className="border-emerald-300/60 bg-emerald-500/15 text-emerald-800 hover:bg-emerald-500/20 dark:border-emerald-500/40 dark:text-emerald-300">
      Activo
    </Badge>
  ) : (
    <Badge variant="outline" className="border-border text-muted-foreground">
      {act}
    </Badge>
  )
}

export function PersonalPage({ data }: { data: SsrPayload }) {
  const { resolvedTheme } = useTheme()
  const { navVersion } = useNavigation()
  const isAdmin = data.usuario.nombreRol === "Administrador"
  const scopeRef = useRef<HTMLDivElement>(null)

  const [vista, setVista] = useState<string>(
    data.vista === "tarjetas" || data.vista === "catalogo" ? "tarjetas" : "tabla"
  )
  const [statusFilter, setStatusFilter] = useState<TeamFilter>("all")
  const [searchQuery, setSearchQuery] = useState(data.buscar || "")
  const [sortKey, setSortKey] = useState<TeamSortKey>("nombreCompleto")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [syncedNav, setSyncedNav] = useState(navVersion)
  if (syncedNav !== navVersion) {
    setSyncedNav(navVersion)
    setVista(
      data.vista === "tarjetas" || data.vista === "catalogo"
        ? "tarjetas"
        : "tabla"
    )
    setSearchQuery(data.buscar || "")
    setPage(1)
  }
  const [modalAgregar, setModalAgregar] = useState(false)
  const [selected, setSelected] = useState<PersonalItem | null>(null)
  const createSubmit = useSubmitPending()
  const editSubmit = useSubmitPending()

  const defaultRolId = data.roles[0]?.id ?? "2"
  const [createRolId, setCreateRolId] = useState(defaultRolId)
  const [createActividad, setCreateActividad] = useState("Activo")
  const [createNombre, setCreateNombre] = useState("")
  const [createAlias, setCreateAlias] = useState("")
  const [createAliasTouched, setCreateAliasTouched] = useState(false)
  const [createCorreo, setCreateCorreo] = useState("")
  const [createClave, setCreateClave] = useState("Stoncks2026!")

  const [editRolId, setEditRolId] = useState(defaultRolId)
  const [editActividad, setEditActividad] = useState("Activo")

  const companySlug = useMemo(
    () => resolveCompanySlug(data.usuario.alias, data.usuario.nombreEmpresa),
    [data.usuario.alias, data.usuario.nombreEmpresa]
  )

  const cleanCreatePrefix = useMemo(
    () => sanitizeAliasSegment(createAlias, MAX_ALIAS_PREFIX),
    [createAlias]
  )

  const fullCreateAlias = useMemo(() => {
    if (!cleanCreatePrefix) return ""
    return companySlug
      ? composeFullAlias(cleanCreatePrefix, companySlug)
      : cleanCreatePrefix
  }, [cleanCreatePrefix, companySlug])

  const createAliasTooShort =
    cleanCreatePrefix.length > 0 && cleanCreatePrefix.length < MIN_ALIAS_SEGMENT

  const aliasDuplicate = useMemo(() => {
    const clean = fullCreateAlias.trim().toLowerCase()
    if (!clean) return false
    return data.personal.some((u) => u.alias.toLowerCase() === clean)
  }, [fullCreateAlias, data.personal])

  const correoDuplicate = useMemo(() => {
    const clean = createCorreo.trim().toLowerCase()
    if (!clean) return false
    return data.personal.some((u) => u.correo.toLowerCase() === clean)
  }, [createCorreo, data.personal])

  const claveTooShort =
    createClave.length > 0 && createClave.length < 6

  const counts = useMemo(() => {
    let active = 0
    let inactive = 0
    let pending = 0
    for (const u of data.personal) {
      const isAct = !u.actividad || u.actividad.toLowerCase() === "activo"
      if (isAct) active++
      else inactive++
      if (u.resetearClave) pending++
    }
    return { all: data.personal.length, active, inactive, pending }
  }, [data.personal])

  const filteredPersonal = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return data.personal.filter((u) => {
      const isAct = !u.actividad || u.actividad.toLowerCase() === "activo"
      if (statusFilter === "active" && !isAct) return false
      if (statusFilter === "inactive" && isAct) return false
      if (statusFilter === "pending" && !u.resetearClave) return false
      if (!q) return true
      return (
        u.nombreCompleto.toLowerCase().includes(q) ||
        u.alias.toLowerCase().includes(q) ||
        u.correo.toLowerCase().includes(q) ||
        u.nombreRol.toLowerCase().includes(q)
      )
    })
  }, [data.personal, statusFilter, searchQuery])

  const sortedPersonal = useMemo(() => {
    const copy = [...filteredPersonal]
    const mult = sortDir === "asc" ? 1 : -1
    copy.sort((a, b) => {
      const av = (a[sortKey] || "").toLowerCase()
      const bv = (b[sortKey] || "").toLowerCase()
      return av.localeCompare(bv, "es") * mult
    })
    return copy
  }, [filteredPersonal, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sortedPersonal.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedPersonal = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return sortedPersonal.slice(start, start + pageSize)
  }, [sortedPersonal, safePage, pageSize])

  const handleSort = (key: TeamSortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setSortDir("asc")
    }
    setPage(1)
  }

  const openCreateModal = () => {
    setCreateRolId(defaultRolId)
    setCreateActividad("Activo")
    setCreateNombre("")
    setCreateAlias("")
    setCreateAliasTouched(false)
    setCreateCorreo("")
    setCreateClave("Stoncks2026!")
    createSubmit.resetPending()
    setModalAgregar(true)
  }

  const openPersonalDetail = (u: PersonalItem) => {
    setEditRolId(u.idRol || defaultRolId)
    setEditActividad(u.actividad || "Activo")
    editSubmit.resetPending()
    setSelected(u)
  }

  const copyText = (e: React.MouseEvent, text: string, label: string) => {
    e.stopPropagation()
    navigator.clipboard?.writeText(text)
    toast.success(`${label} copiado: ${text}`)
  }

  useEffect(() => {
    if (vista !== "tarjetas") return
    const mm = gsap.matchMedia()
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const cards = gsap.utils.toArray<HTMLElement>(
        ".st-team-card",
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

  return (
    <AppShell
      data={data}
      title="Personal y Accesos"
      subtitle="Control de equipo, roles operativos y claves temporales de tu organización."
      actions={
        <div data-tour="per-actions" className="flex items-center">
          {isAdmin ? (
            <CustomizableSlot
              id="per-btn-agregar"
              label="Botón Agregar colaborador"
            >
              <Button
                type="button"
                variant="liquidPrimary"
                size="sm"
                onClick={openCreateModal}
                className="gap-1.5"
              >
                <UserPlus className="size-4" />
                Agregar colaborador
              </Button>
            </CustomizableSlot>
          ) : (
            <Badge
              variant="outline"
              className="gap-1.5 bg-[var(--glass-bg-subtle)] text-muted-foreground backdrop-blur-md"
            >
              <ShieldCheck className="size-3.5" />
              Solo lectura ({data.usuario.nombreRol})
            </Badge>
          )}
        </div>
      }
    >
      <div ref={scopeRef} className="space-y-4">
        {/* Toolbar */}
        <Card data-tour="per-toolbar" className="py-0">
          <CardContent className="space-y-3 p-3.5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <form
                action={`${data.ctx}/personal`}
                method="get"
                className="flex flex-1 items-center gap-2"
              >
                <input type="hidden" name="vista" value={vista} />
                <div className="relative max-w-md flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    data-search-input
                    name="buscar"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setPage(1)
                    }}
                    placeholder="Buscar por nombre, alias o correo… (/)"
                    className="pl-9 pr-8"
                  />
                  {data.buscar ? (
                    <a
                      href={`${data.ctx}/personal?vista=${vista}`}
                      title="Limpiar búsqueda"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-[background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </a>
                  ) : searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      title="Limpiar búsqueda"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-[background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  ) : null}
                </div>
                <Button type="submit" variant="secondary" size="sm">
                  Buscar
                </Button>
              </form>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="text-xs font-medium tabular-nums text-muted-foreground">
                  {filteredPersonal.length}{" "}
                  {filteredPersonal.length === 1 ? "miembro" : "miembros"}
                </span>

                <CustomizableSlot
                  id="per-view-toggle"
                  label="Selector de vista"
                >
                  <LiquidNavbar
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
                    ariaLabel="Selector de vista de personal"
                  />
                </CustomizableSlot>
              </div>
            </div>

            <CustomizableSlot
              id="per-quick-filters"
              label="Filtros de equipo"
              block
            >
              <LayoutGroup id="per-quick-filters">
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
                  {(
                    [
                      { id: "all", label: "Todos", count: counts.all },
                      { id: "active", label: "Activos", count: counts.active },
                      { id: "inactive", label: "Inactivos", count: counts.inactive },
                      {
                        id: "pending",
                        label: "Clave pendiente",
                        count: counts.pending,
                      },
                    ] as { id: TeamFilter; label: string; count: number }[]
                  ).map((chip) => {
                    const active = statusFilter === chip.id
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => {
                          setStatusFilter(chip.id)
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
                            layoutId="per-chip-pill"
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

        {/* Data View */}
        {filteredPersonal.length === 0 ? (
          <Card className="border-dashed border-border bg-card/60">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Users className="size-6" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                Sin colaboradores encontrados
              </h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {searchQuery.trim()
                  ? `No hay coincidencias para "${searchQuery.trim()}".`
                  : statusFilter !== "all"
                    ? "Prueba cambiar el filtro de estado."
                    : "Agrega miembros asignando roles y claves temporales."}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {searchQuery.trim() && !data.buscar && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSearchQuery("")}
                  >
                    Limpiar búsqueda
                  </Button>
                )}
                {statusFilter !== "all" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setStatusFilter("all")}
                  >
                    Mostrar todos
                  </Button>
                )}
                {isAdmin && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={openCreateModal}
                  >
                    <Plus className="mr-1.5 size-4" />
                    Agregar colaborador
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
                    <SortableHead
                      label="Colaborador"
                      active={sortKey === "nombreCompleto"}
                      dir={sortDir}
                      onSort={() => handleSort("nombreCompleto")}
                    />
                    <SortableHead
                      label="Alias"
                      active={sortKey === "alias"}
                      dir={sortDir}
                      onSort={() => handleSort("alias")}
                    />
                    <SortableHead
                      label="Correo"
                      active={sortKey === "correo"}
                      dir={sortDir}
                      onSort={() => handleSort("correo")}
                    />
                    <SortableHead
                      label="Rol"
                      active={sortKey === "nombreRol"}
                      dir={sortDir}
                      onSort={() => handleSort("nombreRol")}
                    />
                    <SortableHead
                      label="Estado"
                      active={sortKey === "actividad"}
                      dir={sortDir}
                      onSort={() => handleSort("actividad")}
                    />
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedPersonal.map((u) => (
                  <TableRow
                    key={u.id}
                    onClick={() => openPersonalDetail(u)}
                    className="cursor-pointer hover:bg-muted/50"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8 border border-border">
                          <AvatarFallback className="bg-primary/15 text-[11px] font-bold text-primary">
                            {initials(u.nombreCompleto)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold text-foreground">
                            {u.nombreCompleto}
                          </div>
                          {u.resetearClave && (
                            <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                              Cambio de clave pendiente
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={(e) => copyText(e, `@${u.alias}`, "Alias")}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <span>@{u.alias}</span>
                        <Copy className="size-2.5 opacity-60" />
                      </button>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {u.correo}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs font-medium">
                        {u.nombreRol}
                      </Badge>
                    </TableCell>
                    <TableCell>{actividadBadge(u.actividad)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          openPersonalDetail(u)
                        }}
                      >
                        {isAdmin ? "Gestionar" : "Ver"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <TablePagination
            totalItems={sortedPersonal.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
            itemLabel="colaboradores"
          />
        </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedPersonal.map((u) => (
              <Card
                key={u.id}
                onClick={() => openPersonalDetail(u)}
                className="st-team-card st-interactive-card cursor-pointer border-border/90 py-0"
              >
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="size-10 shrink-0 border border-border">
                        <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                          {initials(u.nombreCompleto)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {u.nombreCompleto}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          @{u.alias}
                        </p>
                      </div>
                    </div>
                    {actividadBadge(u.actividad)}
                  </div>

                  {u.resetearClave && (
                    <div className="rounded-md bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      Cambio de clave pendiente
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
                    <button
                      type="button"
                      onClick={(e) => copyText(e, u.correo, "Correo")}
                      className="inline-flex min-w-0 items-center gap-1.5 truncate text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Mail className="size-3.5 shrink-0 opacity-70" />
                      <span className="truncate">{u.correo}</span>
                    </button>
                    <Badge
                      variant="secondary"
                      className="ml-2 shrink-0 text-[11px]"
                    >
                      {u.nombreRol}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <TablePagination
            totalItems={sortedPersonal.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
            itemLabel="colaboradores"
          />
        </div>
        )}
      </div>

      {/* Modal: Agregar Colaborador (Admin) */}
      <Dialog
        open={modalAgregar}
        onOpenChange={(open) => {
          setModalAgregar(open)
          if (!open) createSubmit.resetPending()
        }}
      >
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Agregar colaborador</DialogTitle>
            <DialogDescription>
              El nuevo miembro iniciará sesión con la clave temporal y deberá cambiarla al entrar.
            </DialogDescription>
          </DialogHeader>

          <form
            action={`${data.ctx}/personal`}
            method="post"
            onSubmit={(e) =>
              createSubmit.handleSubmit(e, () => {
                if (cleanCreatePrefix.length < MIN_ALIAS_SEGMENT) {
                  toast.error(
                    `El alias debe tener al menos ${MIN_ALIAS_SEGMENT} letras o números.`
                  )
                  return false
                }
                if (aliasDuplicate) {
                  toast.error("Ese alias ya está asignado a otro colaborador.")
                  return false
                }
                if (correoDuplicate) {
                  toast.error("Ese correo ya pertenece a otro colaborador.")
                  return false
                }
                if (createClave.length < 6) {
                  toast.error("La clave temporal debe tener al menos 6 caracteres.")
                  return false
                }
                return true
              })
            }
            className="space-y-4"
          >
            <input type="hidden" name="accion" value="crear" />
            <input type="hidden" name="vista" value={vista} />
            <input type="hidden" name="idRol" value={createRolId} />
            <input type="hidden" name="actividad" value={createActividad} />
            <input type="hidden" name="alias" value={fullCreateAlias} />

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="per-nombre">Nombre completo</Label>
                <Input
                  id="per-nombre"
                  name="nombre"
                  required
                  value={createNombre}
                  onChange={(e) => {
                    const v = e.target.value
                    setCreateNombre(v)
                    if (!createAliasTouched) {
                      setCreateAlias(suggestAliasPrefixFromName(v))
                    }
                  }}
                  placeholder="Ej. Valeria Mendoza"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="per-alias">Alias</Label>
                <div
                  className={cn(
                    "flex h-9 w-full min-w-0 items-center overflow-hidden rounded-xl border border-border bg-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-sm transition-[color,box-shadow,background-color,border-color] focus-within:border-ring focus-within:bg-white/85 focus-within:ring-[3px] focus-within:ring-ring/40 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:focus-within:bg-white/[0.1]",
                    (aliasDuplicate || createAliasTooShort) &&
                      "border-destructive focus-within:border-destructive focus-within:ring-destructive/20 dark:focus-within:ring-destructive/40"
                  )}
                >
                  <input
                    id="per-alias"
                    type="text"
                    required
                    value={createAlias}
                    onChange={(e) => {
                      const cleaned = sanitizeAliasSegment(
                        e.target.value,
                        MAX_ALIAS_PREFIX
                      )
                      setCreateAlias(cleaned)
                      setCreateAliasTouched(Boolean(cleaned))
                    }}
                    aria-invalid={aliasDuplicate || createAliasTooShort}
                    autoCapitalize="none"
                    autoCorrect="off"
                    placeholder="vmendoza"
                    className="h-full min-w-0 flex-1 bg-transparent px-3 py-1 font-mono text-sm outline-none placeholder:text-muted-foreground"
                  />
                  {companySlug && (
                    <span className="flex h-full shrink-0 items-center border-l border-border/70 bg-muted/60 px-2.5 font-mono text-xs text-muted-foreground select-none">
                      .{companySlug}
                    </span>
                  )}
                </div>
                {aliasDuplicate ? (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="size-3 shrink-0" />
                    Este usuario (@{fullCreateAlias}) ya está en uso.
                  </p>
                ) : createAliasTooShort ? (
                  <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    Escribe al menos {MIN_ALIAS_SEGMENT} letras o números.
                  </p>
                ) : fullCreateAlias ? (
                  <p className="text-[11px] text-muted-foreground">
                    Iniciará sesión como{" "}
                    <span className="font-mono font-semibold text-foreground">
                      @{fullCreateAlias}
                    </span>
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="per-correo">Correo electrónico</Label>
                <Input
                  id="per-correo"
                  name="correo"
                  type="email"
                  required
                  value={createCorreo}
                  onChange={(e) => setCreateCorreo(e.target.value)}
                  aria-invalid={correoDuplicate}
                  placeholder="valeria@empresa.com"
                  className={cn(correoDuplicate && "border-rose-500")}
                />
                {correoDuplicate && (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="size-3 shrink-0" />
                    Este correo ya está registrado.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Rol asignado</Label>
                <Select value={createRolId} onValueChange={setCreateRolId}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {data.roles.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Estado inicial</Label>
                <Select
                  value={createActividad}
                  onValueChange={setCreateActividad}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Activo">Activo</SelectItem>
                    <SelectItem value="Inactivo">Inactivo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="per-clave">Contraseña temporal</Label>
                <Input
                  id="per-clave"
                  name="claveTemporal"
                  type="text"
                  required
                  minLength={6}
                  value={createClave}
                  onChange={(e) => setCreateClave(e.target.value)}
                  aria-invalid={claveTooShort}
                  className={cn("font-mono", claveTooShort && "border-rose-500")}
                />
                {claveTooShort && (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="size-3 shrink-0" />
                    Mínimo 6 caracteres para la clave temporal.
                  </p>
                )}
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
                Crear colaborador
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Detalle / Editar Colaborador */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null)
            editSubmit.resetPending()
          }
        }}
      >
        <DialogContent className="sm:max-w-[520px]">
          {selected && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <Avatar className="size-10 border border-border">
                    <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                      {initials(selected.nombreCompleto)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <DialogTitle>{selected.nombreCompleto}</DialogTitle>
                    <DialogDescription className="font-mono text-xs">
                      @{selected.alias} · {selected.nombreRol}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <form
                key={selected.id}
                action={`${data.ctx}/personal`}
                method="post"
                onSubmit={(e) => editSubmit.handleSubmit(e)}
                className="space-y-4"
              >
                <input type="hidden" name="accion" value="actualizar" />
                <input type="hidden" name="vista" value={vista} />
                <input type="hidden" name="idUsuario" value={selected.id} />
                <input type="hidden" name="idRol" value={editRolId} />
                <input type="hidden" name="actividad" value={editActividad} />

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="edit-per-nombre">Nombre completo</Label>
                    <Input
                      id="edit-per-nombre"
                      name="nombre"
                      defaultValue={selected.nombreCompleto}
                      disabled={!isAdmin}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-per-alias">Alias</Label>
                    <Input
                      id="edit-per-alias"
                      name="alias"
                      defaultValue={selected.alias}
                      disabled={!isAdmin}
                      required
                      className="font-mono"
                    />
                    {companySlug && (
                      <p className="text-[11px] text-muted-foreground">
                        {selected.alias.includes(".")
                          ? `Se conservará el sufijo organizacional .${companySlug}.`
                          : `Si modificas el alias se aplicará el sufijo .${companySlug}.`}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-per-correo">Correo electrónico</Label>
                    <Input
                      id="edit-per-correo"
                      name="correo"
                      type="email"
                      defaultValue={selected.correo}
                      disabled={!isAdmin}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Rol</Label>
                    <Select
                      value={editRolId}
                      onValueChange={setEditRolId}
                      disabled={!isAdmin}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {data.roles.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Estado operativo</Label>
                    <Select
                      value={editActividad}
                      onValueChange={setEditActividad}
                      disabled={!isAdmin}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Activo">Activo</SelectItem>
                        <SelectItem value="Inactivo">Inactivo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <CustomizableSlot
                    id="per-btn-eliminar"
                    label="Botón Eliminar cuenta"
                  >
                    <div>
                      {isAdmin && (
                        <HoldConfirmButton
                          key={selected.id}
                          formId="form-eliminar-personal"
                          label="Eliminar cuenta"
                          icon={<Trash2 className="size-4" />}
                        />
                      )}
                    </div>
                  </CustomizableSlot>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelected(null)}
                    >
                      Cerrar
                    </Button>
                    {isAdmin && (
                      <Button type="submit" pending={editSubmit.pending}>
                        Guardar cambios
                      </Button>
                    )}
                  </div>
                </DialogFooter>
              </form>

              {isAdmin && (
                <form
                  id="form-eliminar-personal"
                  action={`${data.ctx}/personal`}
                  method="post"
                  className="hidden"
                >
                  <input type="hidden" name="accion" value="eliminar" />
                  <input type="hidden" name="vista" value={vista} />
                  <input type="hidden" name="idUsuario" value={selected.id} />
                </form>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
