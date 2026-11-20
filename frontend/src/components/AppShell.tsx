import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  createContext,
  type ReactNode,
} from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, LayoutGroup, motion } from "motion/react"
import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  CircleHelp,
  Command,
  Compass,
  CornerDownLeft,
  Home,
  LogOut,
  Menu,
  Moon,
  MousePointerClick,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sliders,
  Sun,
  Users,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { CustomizationStudio } from "@/components/CustomizationStudio"
import { StockAlertsBell } from "@/components/StockAlertsBell"
import { StoncksLogo } from "@/components/StoncksLogo"
import { ThemeToggleIcon, useTheme } from "@/components/theme-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  LiquidNavbar,
  NimbusIcons,
  type LiquidNavItem,
  type NimbusFx,
} from "@/components/ui/liquid-navbar"
import { CustomizableSlot, useCustomization } from "@/lib/customization"
import { useNavigation } from "@/lib/navigation"
import { useOnboarding } from "@/lib/onboarding"
import type { TourPageKey } from "@/lib/onboarding-content"
import type { PageKey, SsrPayload } from "@/lib/ssr"
import { useSubmitPending } from "@/lib/use-submit-pending"
import { cn } from "@/lib/utils"

interface AppShellProps {
  data: SsrPayload
  title: string
  subtitle: string
  actions?: ReactNode
  children: ReactNode
}

interface CommandItem {
  id: string
  group: "Navegación" | "Acciones" | "Catálogo"
  label: string
  hint?: string
  shortcut?: string
  icon: ReactNode
  onSelect: () => void
}

interface PersistentShellContextValue {
  setHeaderMeta: (title: string, subtitle: string) => void
  actionsHost: HTMLDivElement | null
}

const PersistentShellContext = createContext<PersistentShellContextValue | null>(null)

function ShellFrame({
  data,
  title,
  subtitle,
  actions,
  actionsRef,
  children,
}: {
  data: SsrPayload
  title: string
  subtitle: string
  actions?: ReactNode
  actionsRef?: (el: HTMLDivElement | null) => void
  children: ReactNode
}) {
  const { resolvedTheme, toggleTheme } = useTheme()
  const { navigate, pendingPage, isNavigating } = useNavigation()
  const { openManual, startTour } = useOnboarding()
  const {
    config,
    isAdmin,
    liveEditMode,
    setLiveEditMode,
    setStudioOpen,
    updateConfig,
    isSlotHidden,
  } = useCustomization()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [commandQuery, setCommandQuery] = useState("")
  const [commandIndex, setCommandIndex] = useState(0)
  const [dismissedError, setDismissedError] = useState<string>("")
  const logoutSubmit = useSubmitPending()

  const accountMenuRef = useRef<HTMLDivElement>(null)
  const commandInputRef = useRef<HTMLInputElement>(null)
  const commandListRef = useRef<HTMLDivElement>(null)
  const keyboardNavRef = useRef(false)

  const errorKey = `${data.page}|${data.error}`
  const showPersistentError = Boolean(data.error) && dismissedError !== errorKey

  useEffect(() => {
    if (data.flashSuccess) toast.success(data.flashSuccess)
    if (data.flashError) toast.error(data.flashError)
  }, [data.flashSuccess, data.flashError])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setAccountMenuOpen(false)
        setCommandOpen((prev) => {
          const next = !prev
          if (next) {
            setCommandQuery("")
            setCommandIndex(0)
          }
          return next
        })
        return
      }

      if (e.key === "Escape") {
        if (commandOpen) {
          e.preventDefault()
          setCommandOpen(false)
          return
        }
        if (accountMenuOpen) {
          setAccountMenuOpen(false)
          return
        }
      }

      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !commandOpen) {
        const tag = (document.activeElement?.tagName || "").toUpperCase()
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          const search = document.querySelector<HTMLInputElement>(
            'input[name="buscar"]'
          )
          if (search) {
            e.preventDefault()
            search.focus()
            search.select()
          }
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [commandOpen, accountMenuOpen])

  useEffect(() => {
    if (!accountMenuOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    return () => document.removeEventListener("mousedown", onPointerDown)
  }, [accountMenuOpen])

  useEffect(() => {
    if (commandOpen) {
      requestAnimationFrame(() => {
        commandInputRef.current?.focus()
      })
    }
  }, [commandOpen])

  const navItems = useMemo<
    {
      key: PageKey
      slotId: string
      label: string
      href: string
      icon: ReactNode
      liquidIcon: ReactNode
      fx: NimbusFx
    }[]
  >(
    () => [
      {
        key: "home",
        slotId: "nav-home",
        label: "Inicio",
        href: `${data.ctx}/inicio`,
        icon: <Home className="size-4 shrink-0" />,
        liquidIcon: NimbusIcons.home,
        fx: "glow",
      },
      {
        key: "productos",
        slotId: "nav-productos",
        label: "Productos",
        href: `${data.ctx}/productos`,
        icon: <Package className="size-4 shrink-0" />,
        liquidIcon: NimbusIcons.package,
        fx: "pop",
      },
      {
        key: "movimientos",
        slotId: "nav-movimientos",
        label: "Movimientos",
        href: `${data.ctx}/movimientos`,
        icon: <ArrowLeftRight className="size-4 shrink-0" />,
        liquidIcon: NimbusIcons.arrows,
        fx: "wave",
      },
      ...(isAdmin
        ? [
            {
              key: "personal" as const,
              slotId: "nav-personal",
              label: "Personal",
              href: `${data.ctx}/personal`,
              icon: <Users className="size-4 shrink-0" />,
              liquidIcon: NimbusIcons.users,
              fx: "drop" as const,
            },
          ]
        : []),
    ],
    [data.ctx, isAdmin]
  )

  const openPalette = useCallback(() => {
    setAccountMenuOpen(false)
    setCommandQuery("")
    setCommandIndex(0)
    setCommandOpen(true)
  }, [])

  const commandItems = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = navItems
      .filter((item) => liveEditMode || !isSlotHidden(item.slotId))
      .map((item) => ({
        id: `nav-${item.key}`,
        group: "Navegación" as const,
        label: item.label,
        hint: data.page === item.key ? "Actual" : "Ir al módulo",
        icon: item.icon,
        onSelect: () => {
          setCommandOpen(false)
          navigate(item.href)
        },
      }))

    items.push({
      id: "act-theme",
      group: "Acciones",
      label:
        resolvedTheme === "dark"
          ? "Cambiar a modo claro"
          : "Cambiar a modo oscuro",
      shortcut: "D",
      icon:
        resolvedTheme === "dark" ? (
          <Sun className="size-4 shrink-0" />
        ) : (
          <Moon className="size-4 shrink-0" />
        ),
      onSelect: () => {
        setCommandOpen(false)
        toggleTheme()
      },
    })

    items.push(
      {
        id: "act-manual",
        group: "Acciones",
        label: "Abrir manual de uso",
        hint: "Guía por módulos",
        shortcut: "?",
        icon: <BookOpen className="size-4 shrink-0" />,
        onSelect: () => {
          setCommandOpen(false)
          openManual()
        },
      },
      {
        id: "act-tour-full",
        group: "Acciones",
        label: "Iniciar guía interactiva completa",
        hint: isAdmin ? "Tour 4 módulos" : "Tour 3 módulos",
        icon: <Compass className="size-4 shrink-0" />,
        onSelect: () => {
          setCommandOpen(false)
          startTour("full")
        },
      },
      ...(data.page !== "personal" || isAdmin
        ? [
            {
              id: "act-tour-page",
              group: "Acciones" as const,
              label: "Tour de esta pantalla",
              hint: "Módulo actual",
              icon: <Compass className="size-4 shrink-0" />,
              onSelect: () => {
                setCommandOpen(false)
                startTour(data.page as TourPageKey)
              },
            },
          ]
        : [])
    )

    if (typeof document !== "undefined" && document.querySelector('input[name="buscar"]')) {
      items.push({
        id: "act-focus-search",
        group: "Acciones",
        label: "Enfocar buscador de página",
        shortcut: "/",
        icon: <Search className="size-4 shrink-0" />,
        onSelect: () => {
          setCommandOpen(false)
          requestAnimationFrame(() => {
            const search = document.querySelector<HTMLInputElement>(
              'input[name="buscar"]'
            )
            search?.focus()
            search?.select()
          })
        },
      })
    }

    if (isAdmin) {
      items.push(
        {
          id: "act-studio",
          group: "Acciones",
          label: "Personalizar interfaz de empresa",
          hint: "Marca y cristal",
          icon: <Sliders className="size-4 shrink-0" />,
          onSelect: () => {
            setCommandOpen(false)
            setStudioOpen(true)
          },
        },
        {
          id: "act-live-edit",
          group: "Acciones",
          label: liveEditMode
            ? "Terminar edición de botones"
            : "Editar botones en pantalla",
          hint: "Visibilidad de módulos",
          icon: <MousePointerClick className="size-4 shrink-0" />,
          onSelect: () => {
            setCommandOpen(false)
            setLiveEditMode((v) => !v)
          },
        }
      )
    }

    for (const p of data.productos.slice(0, 24)) {
      items.push({
        id: `sku-${p.id}`,
        group: "Catálogo",
        label: p.nombre,
        hint: `${p.codigoSKU} · ${p.stockDisponible} uds`,
        icon: <Package className="size-4 shrink-0" />,
        onSelect: () => {
          setCommandOpen(false)
          navigate(
            `${data.ctx}/productos?buscar=${encodeURIComponent(p.codigoSKU)}`
          )
        },
      })
    }

    const q = commandQuery.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        (it.hint ?? "").toLowerCase().includes(q) ||
        it.group.toLowerCase().includes(q)
    )
  }, [
    navItems,
    liveEditMode,
    isSlotHidden,
    data.page,
    data.productos,
    data.ctx,
    resolvedTheme,
    toggleTheme,
    openManual,
    startTour,
    isAdmin,
    setStudioOpen,
    setLiveEditMode,
    commandQuery,
    navigate,
  ])

  const safeCommandIndex =
    commandItems.length > 0 ? Math.min(commandIndex, commandItems.length - 1) : 0

  const handleCommandKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      if (commandItems.length > 0) {
        keyboardNavRef.current = true
        setCommandIndex((prev) => (prev + 1) % commandItems.length)
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      if (commandItems.length > 0) {
        keyboardNavRef.current = true
        setCommandIndex(
          (prev) => (prev - 1 + commandItems.length) % commandItems.length
        )
      }
    } else if (e.key === "Enter") {
      e.preventDefault()
      commandItems[safeCommandIndex]?.onSelect()
    }
  }

  useEffect(() => {
    if (!commandOpen || !keyboardNavRef.current) return
    keyboardNavRef.current = false
    const activeEl = commandListRef.current?.querySelector<HTMLElement>(
      `[data-cmd-index="${safeCommandIndex}"]`
    )
    activeEl?.scrollIntoView({ block: "nearest" })
  }, [commandOpen, safeCommandIndex])

  const initials = (data.usuario.nombreCompleto || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")

  const collapsed = config.sidebarCollapsed
  const useSidebar = config.navLayout === "sidebar"

  const visibleNavItems = useMemo(
    () => navItems.filter((item) => liveEditMode || !isSlotHidden(item.slotId)),
    [navItems, liveEditMode, isSlotHidden]
  )

  const liquidNavItems = useMemo<LiquidNavItem[]>(
    () =>
      visibleNavItems.map((item) => ({
        label: item.label,
        href: item.href,
        icon: item.liquidIcon,
        fx: item.fx,
      })),
    [visibleNavItems]
  )

  const visualPage = pendingPage ?? data.page

  const activeLiquidIndex = Math.max(
    0,
    visibleNavItems.findIndex((item) => item.key === visualPage)
  )

  const groupedCommands = useMemo(() => {
    const groups: { name: CommandItem["group"]; items: CommandItem[] }[] = []
    const order: CommandItem["group"][] = ["Navegación", "Acciones", "Catálogo"]
    for (const g of order) {
      const list = commandItems.filter((it) => it.group === g)
      if (list.length > 0) groups.push({ name: g, items: list })
    }
    return groups
  }, [commandItems])

  const handleLiquidNavigate = useCallback(
    (item: LiquidNavItem, _idx: number, e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
      if (!item.href) return
      e.preventDefault()
      navigate(item.href)
    },
    [navigate]
  )

  const currentPageLabel =
    data.page === "home"
      ? "Inicio"
      : data.page === "productos"
        ? "Productos"
        : data.page === "movimientos"
          ? "Movimientos"
          : data.page === "personal"
            ? "Personal"
            : "Panel"

  return (
    <div className="liquid-canvas-bg min-h-dvh flex flex-col text-foreground">
      {/* Barra superior de progreso en navegación suave */}
      <AnimatePresence>
        {isNavigating && (
          <motion.div
            key="route-progress"
            aria-hidden="true"
            initial={{ scaleX: 0.08, opacity: 1 }}
            animate={{ scaleX: 0.86, opacity: 1 }}
            exit={{ scaleX: 1, opacity: 0 }}
            transition={{
              scaleX: { duration: 0.55, ease: [0.23, 1, 0.32, 1] },
              opacity: { duration: 0.22 },
            }}
            style={{ transformOrigin: "left" }}
            className="pointer-events-none fixed inset-x-0 top-0 z-[65] h-[2.5px] bg-primary shadow-[0_0_10px_color-mix(in_srgb,var(--primary)_55%,transparent)]"
          />
        )}
      </AnimatePresence>

      <CustomizationStudio
        ctx={data.ctx}
        companyName={data.usuario.nombreEmpresa}
      />

      {/* PALETA DE COMANDOS (Cmd/Ctrl+K) */}
      {commandOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Paleta de comandos"
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-[14vh] backdrop-blur-md dark:bg-black/60"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCommandOpen(false)
          }}
        >
          <div className="liquid-glass-elevated w-full max-w-[540px] overflow-hidden rounded-2xl border text-popover-foreground">
            <div className="flex items-center gap-2.5 border-b border-border/70 px-3.5 py-2.5">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                ref={commandInputRef}
                type="text"
                value={commandQuery}
                onChange={(e) => {
                  setCommandQuery(e.target.value)
                  setCommandIndex(0)
                }}
                onKeyDown={handleCommandKeyDown}
                placeholder="Ir a módulo, ejecutar acción o buscar SKU…"
                className="h-7 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="rounded-lg border border-border bg-white/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground dark:bg-white/[0.06]"
              >
                ESC
              </button>
            </div>

            <div ref={commandListRef} className="max-h-[340px] overflow-y-auto p-1.5">
              {groupedCommands.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  Sin coincidencias para "{commandQuery}".
                </div>
              ) : (
                groupedCommands.map((group) => (
                  <div key={group.name} className="mb-1.5 last:mb-0">
                    <div className="px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground">
                      {group.name}
                    </div>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const globalIdx = commandItems.indexOf(item)
                        const selected = globalIdx === safeCommandIndex
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-cmd-index={globalIdx}
                            onMouseEnter={() => setCommandIndex(globalIdx)}
                            onClick={item.onSelect}
                            className={cn(
                              "flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-sm transition-colors",
                              selected
                                ? "bg-white/75 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] dark:bg-white/[0.12] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                                : "text-foreground/85 hover:bg-white/40 dark:hover:bg-white/[0.06]"
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={cn(
                                  "shrink-0",
                                  selected
                                    ? "text-foreground"
                                    : "text-muted-foreground"
                                )}
                              >
                                {item.icon}
                              </span>
                              <span className="truncate font-medium">
                                {item.label}
                              </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              {item.hint && (
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  {item.hint}
                                </span>
                              )}
                              {item.shortcut ? (
                                <kbd className="rounded-md border border-border bg-white/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground dark:bg-white/[0.08]">
                                  {item.shortcut}
                                </kbd>
                              ) : (
                                selected && (
                                  <CornerDownLeft className="size-3.5 text-muted-foreground" />
                                )
                              )}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border/70 bg-white/30 px-3.5 py-2 text-[11px] text-muted-foreground dark:bg-white/[0.03]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-border bg-white/60 px-1 font-mono text-[10px] dark:bg-white/[0.08]">
                    ↑↓
                  </kbd>
                  Navegar
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-border bg-white/60 px-1 font-mono text-[10px] dark:bg-white/[0.08]">
                    ↵
                  </kbd>
                  Ejecutar
                </span>
              </div>
              <span className="font-mono">stoNcks · Liquid Glass</span>
            </div>
          </div>
        </div>
      )}

      {/* TOPBAR (en móvil siempre como cabecera compacta; en escritorio cuando navLayout === "topbar") */}
      <header
        className={cn(
          "sticky top-0 z-40 px-3 pt-2.5 sm:px-5",
          useSidebar ? "md:hidden" : "block"
        )}
      >
        <div className="liquid-glass-chrome mx-auto flex max-w-[1400px] items-center justify-between gap-3 rounded-2xl border px-3.5 py-2 sm:px-4">
          <div className="flex min-w-0 items-center gap-4">
            <a
              href={`${data.ctx}/inicio`}
              className="flex min-w-0 items-center transition-opacity duration-150 ease-[var(--ease-out)] hover:opacity-85"
            >
              <StoncksLogo
                ctx={data.ctx}
                size="md"
                customLogoUrl={config.companyCustomLogo}
                companyName={data.usuario.nombreEmpresa}
                tagline={
                  config.companyTagline ||
                  (config.companyCustomLogo ? undefined : data.usuario.nombreEmpresa)
                }
              />
            </a>
          </div>

          {!useSidebar && (
            <div data-tour="topbar-nav" className="hidden items-center md:flex">
              {liveEditMode ? (
                <nav className="flex items-center gap-1.5" aria-label="Navegación editable">
                  {navItems.map((item) => (
                    <CustomizableSlot
                      key={item.key}
                      id={item.slotId}
                      label={item.label}
                    >
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/60 px-3 py-1.5 text-xs font-medium dark:bg-white/[0.08]">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                    </CustomizableSlot>
                  ))}
                </nav>
              ) : (
                visibleNavItems.length > 0 && (
                  <LiquidNavbar
                    items={liquidNavItems}
                    active={activeLiquidIndex}
                    tone={resolvedTheme}
                    size="sm"
                    compact={false}
                    responsiveCompact={false}
                    onNavigate={handleLiquidNavigate}
                    ariaLabel="Navegación principal superior"
                  />
                )
              )}
            </div>
          )}

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-tour="topbar-cmd"
              onClick={openPalette}
              className="hidden h-8 gap-2 rounded-full px-2.5 text-xs text-muted-foreground sm:inline-flex"
              title="Abrir paleta de comandos (Ctrl+K)"
            >
              <Command className="size-3.5" />
              <span className="hidden xl:inline">Buscar…</span>
              <kbd className="rounded-md border border-border bg-white/60 px-1 font-mono text-[10px] text-foreground dark:bg-white/[0.08]">
                ⌘K
              </kbd>
            </Button>

            <StockAlertsBell data={data} variant="topbar" />

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              data-tour="topbar-help"
              onClick={() => openManual()}
              className="rounded-full"
              aria-label="Abrir manual de uso"
              title="Manual de uso y guía (?)"
            >
              <CircleHelp className="size-4 text-muted-foreground" />
            </Button>

            <CustomizableSlot id="nav-theme-toggle" label="Tema">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                data-theme-toggle="true"
                onClick={toggleTheme}
                className="rounded-full"
                aria-label={
                  resolvedTheme === "dark"
                    ? "Cambiar a modo claro"
                    : "Cambiar a modo oscuro"
                }
                title="Cambiar tema (tecla D)"
              >
                <ThemeToggleIcon
                  theme={resolvedTheme}
                  className="size-4"
                  moonClassName="text-slate-700"
                />
              </Button>
            </CustomizableSlot>

            {isAdmin && (
              <div data-tour="topbar-customize" className="hidden items-center gap-1 sm:flex">
                <Button
                  type="button"
                  variant={liveEditMode ? "default" : "outline"}
                  size="sm"
                  onClick={() => setLiveEditMode((v) => !v)}
                  className="gap-1.5 rounded-full text-xs"
                  title="Activar selección directa de botones"
                >
                  <MousePointerClick className="size-3.5" />
                  <span className="hidden xl:inline">
                    {liveEditMode ? "Editando" : "Editar botones"}
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="liquid"
                  size="sm"
                  onClick={() => setStudioOpen(true)}
                  className="gap-1.5 rounded-full text-xs"
                  title="Personalizar interfaz de empresa"
                >
                  <Sliders className="size-3.5" />
                  <span className="hidden lg:inline">Personalizar</span>
                </Button>
              </div>
            )}

            <div className="liquid-glass-pill hidden items-center gap-2 py-1 pr-2.5 pl-1 sm:flex">
              <Avatar className="size-6 border border-white/60 dark:border-white/15">
                <AvatarFallback className="bg-primary text-[10px] font-bold text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="max-w-[120px] truncate text-xs font-medium text-foreground">
                {data.usuario.nombreCompleto}
              </span>
              <Badge
                variant="secondary"
                className="px-1.5 py-0 text-[10px] font-medium"
              >
                {data.usuario.nombreRol}
              </Badge>
            </div>

            <form
              action={`${data.ctx}/cerrarSesion`}
              method="post"
              onSubmit={(e) => logoutSubmit.handleSubmit(e)}
              className="hidden sm:block"
            >
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                pending={logoutSubmit.pending}
                className="gap-1.5 rounded-full text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
              >
                <LogOut className="size-3.5" />
                <span className="hidden xl:inline">Salir</span>
              </Button>
            </form>

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              data-tour="mobile-menu-btn"
              className="rounded-full md:hidden"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Panel desplegable móvil */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
              className="liquid-glass-elevated mt-2 space-y-3 rounded-2xl border p-3.5 md:hidden"
            >
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-white/40 p-2.5 dark:bg-white/[0.04]">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar className="size-8 border border-border">
                  <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {data.usuario.nombreCompleto}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {data.usuario.nombreRol} · {data.usuario.nombreEmpresa}
                  </p>
                </div>
              </div>
              <form
                action={`${data.ctx}/cerrarSesion`}
                method="post"
                onSubmit={(e) => logoutSubmit.handleSubmit(e)}
              >
                <Button
                  type="submit"
                  variant="outline"
                  size="xs"
                  pending={logoutSubmit.pending}
                  className="gap-1 border-destructive/30 text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="size-3" />
                  Salir
                </Button>
              </form>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setMobileMenuOpen(false)
                  openManual()
                }}
                className="gap-1.5 text-xs"
              >
                <BookOpen className="size-3.5" />
                Manual de uso
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setMobileMenuOpen(false)
                  startTour("full")
                }}
                className="gap-1.5 text-xs"
              >
                <Compass className="size-3.5" />
                Guía interactiva
              </Button>
            </div>

            {isAdmin && (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={liveEditMode ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setLiveEditMode((v) => !v)
                  }}
                  className="gap-1.5 text-xs"
                >
                  <MousePointerClick className="size-3.5" />
                  {liveEditMode ? "Terminar edición" : "Editar botones"}
                </Button>
                <Button
                  type="button"
                  variant="liquid"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setStudioOpen(true)
                  }}
                  className="gap-1.5 text-xs"
                >
                  <Sliders className="size-3.5" />
                  Marca y cristal
                </Button>
              </div>
            )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* BODY WRAPPER (Sidebar flotante + Content en Desktop cuando navLayout === "sidebar") */}
      <div className="flex min-h-0 flex-1">
        {useSidebar && (
          <aside
            className={cn(
              "liquid-glass-chrome sticky top-3 z-30 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] shrink-0 flex-col rounded-2xl border transition-[width] duration-200 ease-[var(--ease-out)] md:flex",
              collapsed ? "w-[70px]" : "w-[252px]"
            )}
          >
            {/* Brand + Collapse button */}
            <div
              className={cn(
                "flex items-center border-b border-border/60 px-3.5 py-3.5",
                collapsed ? "justify-center" : "justify-between gap-2"
              )}
            >
              <a
                href={`${data.ctx}/inicio`}
                className="flex min-w-0 items-center transition-opacity duration-150 ease-[var(--ease-out)] hover:opacity-85"
              >
                <StoncksLogo
                  ctx={data.ctx}
                  variant={collapsed ? "icon" : "full"}
                  size="md"
                  customLogoUrl={config.companyCustomLogo}
                  companyName={data.usuario.nombreEmpresa}
                  tagline={
                    config.companyTagline ||
                    (config.companyCustomLogo
                      ? undefined
                      : data.usuario.nombreEmpresa)
                  }
                />
              </a>

              {!collapsed && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => updateConfig({ sidebarCollapsed: true })}
                  title="Contraer panel lateral"
                  aria-label="Contraer barra lateral"
                  className="shrink-0 text-muted-foreground hover:text-foreground"
                >
                  <PanelLeftClose className="size-4" />
                </Button>
              )}
            </div>

            {collapsed && (
              <div className="flex justify-center pt-2.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => updateConfig({ sidebarCollapsed: false })}
                  title="Expandir panel lateral"
                  aria-label="Expandir barra lateral"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <PanelLeftOpen className="size-4" />
                </Button>
              </div>
            )}

            {/* Command Palette Trigger */}
            <div className={cn("px-2.5 pt-3", collapsed && "flex justify-center")}>
              <button
                type="button"
                data-tour="sidebar-cmd"
                onClick={openPalette}
                title="Buscar o ir a… (Ctrl+K)"
                aria-label="Abrir paleta de comandos"
                className={cn(
                  "flex items-center rounded-xl border border-border/80 bg-white/45 text-xs text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-[border-color,background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-white/70 hover:text-foreground dark:bg-white/[0.05] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:hover:bg-white/[0.09]",
                  collapsed
                    ? "size-9 justify-center"
                    : "h-8.5 w-full justify-between px-2.5"
                )}
              >
                <span className="flex items-center gap-2">
                  <Search className="size-3.5 shrink-0" />
                  {!collapsed && <span>Buscar…</span>}
                </span>
                {!collapsed && (
                  <kbd className="rounded-md border border-border bg-white/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground dark:bg-white/[0.08]">
                    ⌘K
                  </kbd>
                )}
              </button>
            </div>

            {/* Main Nav */}
            <LayoutGroup id="sidebar-nav">
              <nav
                data-tour="sidebar-nav"
                className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3"
                aria-label="Navegación lateral"
              >
                {navItems.map((item) => {
                  const active = visualPage === item.key
                  return (
                    <CustomizableSlot
                      key={item.key}
                      id={item.slotId}
                      label={item.label}
                      block
                    >
                      <a
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors duration-150 ease-[var(--ease-out)]",
                          collapsed && "justify-center px-0",
                          active
                            ? "font-semibold text-foreground"
                            : "text-muted-foreground hover:bg-white/45 hover:text-foreground dark:hover:bg-white/[0.06]"
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="sidebar-active-pill"
                            aria-hidden="true"
                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                            className="pointer-events-none absolute inset-0 rounded-xl bg-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_14px_-4px_rgba(15,35,75,0.16)] dark:bg-white/[0.14] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_16px_-6px_rgba(0,0,0,0.5)]"
                          />
                        )}
                        {active && (
                          <motion.span
                            layoutId="sidebar-active-bar"
                            aria-hidden="true"
                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                            className="pointer-events-none absolute left-0 top-1/2 z-10 h-4 w-0.5 -translate-y-1/2 rounded-r-full bg-primary"
                          />
                        )}
                        <span
                          className={cn(
                            "relative z-10",
                            active
                              ? "text-foreground"
                              : "text-muted-foreground group-hover:text-foreground"
                          )}
                        >
                          {item.icon}
                        </span>
                        {!collapsed && (
                          <span className="relative z-10 truncate">{item.label}</span>
                        )}
                      </a>
                    </CustomizableSlot>
                  )
                })}
              </nav>
            </LayoutGroup>

            {/* Alertas & Ayuda en Sidebar */}
            <div className={cn("px-2.5 pb-1", collapsed && "flex justify-center")}>
              <StockAlertsBell
                data={data}
                variant="sidebar"
                collapsed={collapsed}
              />
            </div>

            <div className={cn("px-2.5 pb-2", collapsed && "flex justify-center")}>
              <button
                type="button"
                data-tour="sidebar-help"
                onClick={() => openManual()}
                title="Manual de uso y guía (?)"
                aria-label="Abrir manual de uso y guía"
                className={cn(
                  "flex items-center rounded-xl border border-transparent text-xs font-medium text-muted-foreground transition-[border-color,background-color,color] duration-150 ease-[var(--ease-out)] hover:border-border/60 hover:bg-white/50 hover:text-foreground dark:hover:bg-white/[0.07]",
                  collapsed
                    ? "size-9 justify-center"
                    : "h-8.5 w-full justify-between px-2.5"
                )}
              >
                <span className="flex items-center gap-2">
                  <CircleHelp className="size-4 shrink-0" />
                  {!collapsed && <span>Manual / Ayuda</span>}
                </span>
                {!collapsed && (
                  <kbd className="rounded-md border border-border bg-white/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground dark:bg-white/[0.08]">
                    ?
                  </kbd>
                )}
              </button>
            </div>

            {/* Footer Account Menu */}
            <div
              ref={accountMenuRef}
              data-tour="sidebar-account"
              className="relative border-t border-border/60 p-2.5"
            >
              <div
                role="menu"
                aria-hidden={!accountMenuOpen}
                style={
                  {
                    "--popover-transform-origin": "bottom left",
                    transformOrigin: "var(--popover-transform-origin)",
                  } as React.CSSProperties
                }
                className={cn(
                  "liquid-glass-elevated absolute z-50 w-[236px] rounded-2xl border p-1.5 text-popover-foreground transition-[opacity,transform,visibility] duration-150 ease-[var(--ease-out)]",
                  collapsed
                    ? "bottom-2.5 left-full ml-2"
                    : "bottom-full left-2.5 right-2.5 mb-2 w-auto",
                  accountMenuOpen
                    ? "visible scale-100 opacity-100"
                    : "pointer-events-none invisible scale-95 opacity-0"
                )}
              >
                <div className="border-b border-border/70 px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {data.usuario.nombreCompleto}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    @{data.usuario.alias || "usuario"} · {data.usuario.nombreRol}
                  </p>
                </div>

                <div className="space-y-0.5 py-1">
                  <CustomizableSlot id="nav-theme-toggle" label="Tema" block>
                    <button
                      type="button"
                      role="menuitem"
                      data-theme-toggle="true"
                      onClick={toggleTheme}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium text-foreground transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/50 dark:hover:bg-white/[0.08]"
                    >
                      <span className="flex items-center gap-2">
                        <ThemeToggleIcon
                          theme={resolvedTheme}
                          className="size-3.5"
                          moonClassName="text-muted-foreground"
                        />
                        <span>
                          {resolvedTheme === "dark" ? "Modo claro" : "Modo oscuro"}
                        </span>
                      </span>
                      <kbd className="rounded border border-border bg-white/60 px-1 font-mono text-[10px] text-muted-foreground dark:bg-white/[0.08]">
                        D
                      </kbd>
                    </button>
                  </CustomizableSlot>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={openPalette}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium text-foreground transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/50 dark:hover:bg-white/[0.08]"
                  >
                    <span className="flex items-center gap-2">
                      <Command className="size-3.5 text-muted-foreground" />
                      <span>Paleta de comandos</span>
                    </span>
                    <kbd className="rounded border border-border bg-white/60 px-1 font-mono text-[10px] text-muted-foreground dark:bg-white/[0.08]">
                      ⌘K
                    </kbd>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false)
                      openManual()
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium text-foreground transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/50 dark:hover:bg-white/[0.08]"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="size-3.5 text-muted-foreground" />
                      <span>Manual de uso</span>
                    </span>
                    <kbd className="rounded border border-border bg-white/60 px-1 font-mono text-[10px] text-muted-foreground dark:bg-white/[0.08]">
                      ?
                    </kbd>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false)
                      startTour("full")
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-foreground transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/50 dark:hover:bg-white/[0.08]"
                  >
                    <Compass className="size-3.5 text-muted-foreground" />
                    <span>Repetir guía interactiva</span>
                  </button>

                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false)
                          setStudioOpen(true)
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-foreground transition-[background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/50 dark:hover:bg-white/[0.08]"
                      >
                        <Sliders className="size-3.5 text-muted-foreground" />
                        <span>Personalizar UI</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false)
                          setLiveEditMode((v) => !v)
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition-[background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-white/50 dark:hover:bg-white/[0.08]",
                          liveEditMode ? "text-emerald-600 dark:text-emerald-400" : "text-foreground"
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <MousePointerClick className="size-3.5 text-muted-foreground" />
                          <span>
                            {liveEditMode ? "Edición activa" : "Editar botones"}
                          </span>
                        </span>
                        {liveEditMode && (
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                        )}
                      </button>
                    </>
                  )}
                </div>

                <div className="border-t border-border/70 pt-1">
                  <form
                    action={`${data.ctx}/cerrarSesion`}
                    method="post"
                    onSubmit={(e) => logoutSubmit.handleSubmit(e)}
                  >
                    <button
                      type="submit"
                      role="menuitem"
                      disabled={logoutSubmit.pending}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-rose-600 transition-[background-color,opacity] duration-150 ease-[var(--ease-out)] hover:bg-rose-500/15 disabled:pointer-events-none disabled:opacity-60 dark:text-rose-400"
                    >
                      <LogOut className="size-3.5" />
                      <span>
                        {logoutSubmit.pending ? "Cerrando sesión…" : "Cerrar sesión"}
                      </span>
                    </button>
                  </form>
                </div>
              </div>

              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((v) => !v)}
                title={
                  collapsed
                    ? `${data.usuario.nombreCompleto} (${data.usuario.nombreRol})`
                    : undefined
                }
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl border border-transparent p-1.5 text-left transition-[background-color,border-color] duration-150 ease-[var(--ease-out)] hover:border-border/60 hover:bg-white/50 dark:hover:bg-white/[0.07]",
                  accountMenuOpen && "border-border/60 bg-white/55 dark:bg-white/[0.08]",
                  collapsed && "justify-center p-1"
                )}
              >
                <Avatar className="size-7.5 shrink-0 border border-white/60 dark:border-white/15">
                  <AvatarFallback className="bg-primary text-[11px] font-bold text-primary-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                {!collapsed && (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {data.usuario.nombreCompleto}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {data.usuario.nombreRol}
                      </p>
                    </div>
                    <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
                  </>
                )}
              </button>
            </div>
          </aside>
        )}

        {/* MAIN CONTENT AREA */}
        <main
          className={cn(
            "min-w-0 flex-1 pb-28 transition-opacity duration-150 ease-[var(--ease-out)] md:pb-10",
            isNavigating ? "opacity-65" : "opacity-100"
          )}
        >
          <div className="mx-auto w-full max-w-[1380px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
            <div className="mb-6 flex flex-col gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0 space-y-1">
                <nav
                  aria-label="Ruta de navegación"
                  className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
                >
                  {data.page === "home" ? (
                    <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                      <Building2 className="size-3.5 shrink-0" />
                      <span className="max-w-[200px] truncate">
                        {data.usuario.nombreEmpresa || "stoNcks"}
                      </span>
                    </span>
                  ) : (
                    <a
                      href={`${data.ctx}/inicio`}
                      className="inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground hover:underline"
                    >
                      <Building2 className="size-3.5 shrink-0" />
                      <span className="max-w-[200px] truncate">
                        {data.usuario.nombreEmpresa || "stoNcks"}
                      </span>
                    </a>
                  )}
                  <ChevronRight className="size-3 shrink-0 opacity-60" />
                  <span className="font-semibold text-foreground">
                    {currentPageLabel}
                  </span>
                  {isNavigating && (
                    <span className="ml-1 inline-flex items-center rounded-full border border-border bg-white/50 px-2 py-0 text-[10px] font-medium text-muted-foreground dark:bg-white/[0.06]">
                      Cargando…
                    </span>
                  )}
                </nav>
                <h1 className="text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                  {title}
                </h1>
                <p className="text-sm text-muted-foreground">{subtitle}</p>
              </div>
              {actionsRef ? (
                <div ref={actionsRef} className="flex shrink-0 flex-wrap items-center gap-2 empty:hidden" />
              ) : (
                actions && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {actions}
                  </div>
                )
              )}
            </div>

            {showPersistentError && data.error && (
              <Alert
                variant="destructive"
                className="mb-5 border-rose-500/30 bg-rose-500/10 text-rose-950 dark:text-rose-100"
              >
                <CircleAlert className="size-4 text-rose-600 dark:text-rose-400" />
                <AlertTitle className="sr-only">Error</AlertTitle>
                <AlertDescription className="flex items-center justify-between gap-4 text-rose-900 dark:text-rose-200">
                  <span>{data.error}</span>
                  <button
                    type="button"
                    onClick={() => setDismissedError(errorKey)}
                    className="rounded p-1 hover:bg-rose-500/15"
                    aria-label="Cerrar aviso"
                  >
                    <X className="size-3.5" />
                  </button>
                </AlertDescription>
              </Alert>
            )}

            {children}
          </div>
        </main>
      </div>

      {/* MOBILE FLOATING LIQUID NAVBAR ("Waterline") */}
      {liveEditMode ? (
        <nav
          data-tour="mobile-nav"
          aria-label="Edición de navegación móvil"
          className="pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 md:hidden"
        >
          <div className="liquid-glass-elevated pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border px-2.5 py-1.5">
            {navItems.map((item) => (
              <CustomizableSlot
                key={item.key}
                id={item.slotId}
                label={item.label}
              >
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
              </CustomizableSlot>
            ))}
          </div>
        </nav>
      ) : (
        visibleNavItems.length > 0 && (
          <div
            data-tour="mobile-nav"
            className="pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 md:hidden"
          >
            <LiquidNavbar
              className="pointer-events-auto max-w-full"
              items={liquidNavItems}
              active={activeLiquidIndex}
              tone={resolvedTheme}
              responsiveCompact
              onNavigate={handleLiquidNavigate}
              ariaLabel="Navegación inferior móvil"
            />
          </div>
        )
      )}
    </div>
  )
}

export function PersistentAppShell({
  data,
  children,
}: {
  data: SsrPayload
  children: ReactNode
}) {
  const [meta, setMeta] = useState({ title: "", subtitle: "" })
  const [actionsHost, setActionsHost] = useState<HTMLDivElement | null>(null)

  const setHeaderMeta = useCallback((title: string, subtitle: string) => {
    setMeta((prev) =>
      prev.title === title && prev.subtitle === subtitle
        ? prev
        : { title, subtitle }
    )
  }, [])

  const ctxValue = useMemo<PersistentShellContextValue>(
    () => ({ setHeaderMeta, actionsHost }),
    [setHeaderMeta, actionsHost]
  )

  return (
    <PersistentShellContext.Provider value={ctxValue}>
      <ShellFrame
        data={data}
        title={meta.title}
        subtitle={meta.subtitle}
        actionsRef={setActionsHost}
      >
        {children}
      </ShellFrame>
    </PersistentShellContext.Provider>
  )
}

export function AppShell({
  data,
  title,
  subtitle,
  actions,
  children,
}: AppShellProps) {
  const persistent = useContext(PersistentShellContext)

  useLayoutEffect(() => {
    persistent?.setHeaderMeta(title, subtitle)
  }, [persistent, title, subtitle])

  if (persistent) {
    return (
      <>
        {actions && persistent.actionsHost
          ? createPortal(actions, persistent.actionsHost)
          : null}
        {children}
      </>
    )
  }

  return (
    <ShellFrame data={data} title={title} subtitle={subtitle} actions={actions}>
      {children}
    </ShellFrame>
  )
}
