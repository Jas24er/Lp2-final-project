import * as React from "react"
import { Eye, EyeOff } from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

export type NavLayoutMode = "sidebar" | "topbar"
export type AccentPreset =
  | "stoncks"
  | "navy"
  | "emerald"
  | "indigo"
  | "amber"
  | "rose"
  | "custom"
export type RadiusPreset = "sharp" | "balanced" | "rounded"
export type DensityPreset = "comfortable" | "compact"
export type GlassIntensity = "subtle" | "balanced" | "vivid"

export interface UiSlotMeta {
  id: string
  label: string
  category: "Navegación" | "Inicio" | "Productos" | "Movimientos" | "Personal"
  description: string
}

export const UI_SLOTS_CATALOG: UiSlotMeta[] = [
  // Navegación
  { id: "nav-home", label: "Módulo Inicio", category: "Navegación", description: "Acceso al panel de métricas" },
  { id: "nav-productos", label: "Módulo Productos", category: "Navegación", description: "Acceso al catálogo e inventario" },
  { id: "nav-movimientos", label: "Módulo Movimientos", category: "Navegación", description: "Acceso al historial de movimientos" },
  { id: "nav-personal", label: "Módulo Personal", category: "Navegación", description: "Acceso a directorio y roles" },
  { id: "nav-theme-toggle", label: "Selector Claro / Oscuro", category: "Navegación", description: "Botón para cambiar tema visual" },

  // Inicio
  { id: "home-btn-movimientos", label: "Botón Movimientos", category: "Inicio", description: "Acceso rápido a movimientos en cabecera" },
  { id: "home-btn-productos", label: "Botón Ver inventario", category: "Inicio", description: "Acceso rápido a productos en cabecera" },
  { id: "home-kpi-strip", label: "Banda de KPIs", category: "Inicio", description: "Tarjetas numéricas superiores" },
  { id: "home-card-distribucion", label: "Gráfica Distribución", category: "Inicio", description: "Gráfica de dona por categoría" },
  { id: "home-card-tendencia", label: "Gráfica Tendencia", category: "Inicio", description: "Barras de entradas vs salidas" },
  { id: "home-card-equipo", label: "Tarjeta Equipo", category: "Inicio", description: "Resumen de personal activo" },
  { id: "home-card-estado", label: "Tarjeta Estado de Stock", category: "Inicio", description: "Salud del inventario y alertas" },

  // Productos
  { id: "prod-btn-categorias", label: "Botón Categorías", category: "Productos", description: "Gestión de categorías" },
  { id: "prod-btn-unidades", label: "Botón Unidades", category: "Productos", description: "Gestión de unidades de medida" },
  { id: "prod-btn-exportar", label: "Botón Exportar CSV", category: "Productos", description: "Descarga del catálogo en CSV" },
  { id: "prod-btn-agregar", label: "Botón Agregar producto", category: "Productos", description: "Alta de nuevos SKU" },
  { id: "prod-quick-filters", label: "Filtros de estado", category: "Productos", description: "Chips En stock / Stock bajo / Agotados" },
  { id: "prod-view-toggle", label: "Selector Catálogo / Tabla", category: "Productos", description: "Cambio de vista de productos" },
  { id: "prod-btn-eliminar", label: "Botón Eliminar producto", category: "Productos", description: "Opción destructiva en modal de producto" },

  // Movimientos
  { id: "mov-btn-escaner", label: "Botón Escáner", category: "Movimientos", description: "Foco rápido para lector de barras" },
  { id: "mov-btn-exportar", label: "Botón Exportar CSV", category: "Movimientos", description: "Exportación de movimientos" },
  { id: "mov-btn-masiva", label: "Botón Carga masiva", category: "Movimientos", description: "Registro de varios productos a la vez" },
  { id: "mov-btn-nuevo", label: "Botón Nuevo movimiento", category: "Movimientos", description: "Registro unitario de movimiento" },
  { id: "mov-kpi-strip", label: "Resumen de movimientos", category: "Movimientos", description: "Entradas, Salidas, Transferencias y Ajustes" },
  { id: "mov-view-toggle", label: "Selector Tabla / Tarjetas", category: "Movimientos", description: "Cambio de vista de movimientos" },
  { id: "mov-btn-imprimir", label: "Botón Imprimir", category: "Movimientos", description: "Impresión de comprobante" },
  { id: "mov-btn-anular", label: "Botón Anular movimiento", category: "Movimientos", description: "Anular y devolver stock" },

  // Personal
  { id: "per-btn-agregar", label: "Botón Agregar colaborador", category: "Personal", description: "Alta de nuevos usuarios" },
  { id: "per-quick-filters", label: "Filtros de equipo", category: "Personal", description: "Chips Activos / Inactivos / Clave pendiente" },
  { id: "per-view-toggle", label: "Selector Tabla / Tarjetas", category: "Personal", description: "Cambio de vista de personal" },
  { id: "per-btn-eliminar", label: "Botón Eliminar cuenta", category: "Personal", description: "Baja de usuario en modal" },
]

export interface CompanyUiConfig {
  navLayout: NavLayoutMode
  sidebarCollapsed: boolean
  accentPreset: AccentPreset
  customPrimaryHex: string
  radius: RadiusPreset
  density: DensityPreset
  glassIntensity: GlassIntensity
  companyCustomLogo: string
  companyTagline: string
  hiddenIds: Record<string, boolean>
}

export const DEFAULT_UI_CONFIG: CompanyUiConfig = {
  navLayout: "sidebar",
  sidebarCollapsed: false,
  accentPreset: "stoncks",
  customPrimaryHex: "#0f172a",
  radius: "balanced",
  density: "comfortable",
  glassIntensity: "balanced",
  companyCustomLogo: "",
  companyTagline: "",
  hiddenIds: {},
}

export const ACCENT_PRESETS: Record<
  Exclude<AccentPreset, "custom">,
  { label: string; light: string; dark: string; swatch: string }
> = {
  stoncks: {
    label: "Geist Carbono",
    light: "#18181b",
    dark: "#fafafa",
    swatch: "#18181b",
  },
  navy: {
    label: "Cielo Técnico",
    light: "#0284c7",
    dark: "#38bdf8",
    swatch: "#0284c7",
  },
  emerald: {
    label: "Esmeralda",
    light: "#059669",
    dark: "#10b981",
    swatch: "#10b981",
  },
  indigo: {
    label: "Índigo",
    light: "#4f46e5",
    dark: "#818cf8",
    swatch: "#4f46e5",
  },
  amber: {
    label: "Ámbar",
    light: "#d97706",
    dark: "#f59e0b",
    swatch: "#d97706",
  },
  rose: {
    label: "Carmesí",
    light: "#e11d48",
    dark: "#fb7185",
    swatch: "#e11d48",
  },
}

const RADIUS_VALUES: Record<RadiusPreset, string> = {
  sharp: "0.45rem",
  balanced: "0.75rem",
  rounded: "1.05rem",
}

function normalizeHex(hex: string): string {
  const clean = hex.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      "#" +
      clean[1] +
      clean[1] +
      clean[2] +
      clean[2] +
      clean[3] +
      clean[3]
    )
  }
  return "#18181b"
}

function contrastForegroundForHex(hex: string): string {
  const norm = normalizeHex(hex)
  const r = parseInt(norm.slice(1, 3), 16) / 255
  const g = parseInt(norm.slice(3, 5), 16) / 255
  const b = parseInt(norm.slice(5, 7), 16) / 255
  const toLin = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b)
  return lum > 0.36 ? "#09090b" : "#fafafa"
}

function getStorageKey(companyName: string): string {
  const slug = companyName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return `stoncks_ui_config_${slug || "default"}`
}

interface CustomizationContextValue {
  config: CompanyUiConfig
  isAdmin: boolean
  liveEditMode: boolean
  studioOpen: boolean
  activePrimaryHex: string
  setLiveEditMode: (v: boolean | ((prev: boolean) => boolean)) => void
  setStudioOpen: (v: boolean) => void
  updateConfig: (patch: Partial<CompanyUiConfig>) => void
  toggleSlotVisibility: (slotId: string) => void
  setSlotVisible: (slotId: string, visible: boolean) => void
  isSlotHidden: (slotId: string) => boolean
  resetConfig: () => void
  hiddenCount: number
}

const CustomizationContext = React.createContext<
  CustomizationContextValue | undefined
>(undefined)

export function CustomizationProvider({
  companyName,
  isAdmin,
  children,
}: {
  companyName: string
  isAdmin: boolean
  children: React.ReactNode
}) {
  const { resolvedTheme } = useTheme()
  const storageKey = React.useMemo(
    () => getStorageKey(companyName),
    [companyName]
  )

  const [config, setConfig] = React.useState<CompanyUiConfig>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CompanyUiConfig>
        return {
          ...DEFAULT_UI_CONFIG,
          ...parsed,
          hiddenIds: { ...(parsed.hiddenIds ?? {}) },
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_UI_CONFIG
  })

  const [liveEditMode, setLiveEditModeState] = React.useState(false)
  const [studioOpen, setStudioOpenState] = React.useState(false)

  const setLiveEditMode = React.useCallback(
    (v: boolean | ((prev: boolean) => boolean)) => {
      if (!isAdmin) return
      setLiveEditModeState(v)
    },
    [isAdmin]
  )

  const setStudioOpen = React.useCallback(
    (v: boolean) => {
      if (!isAdmin) return
      setStudioOpenState(v)
    },
    [isAdmin]
  )

  // Persist config
  const persistConfig = React.useCallback(
    (next: CompanyUiConfig) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {
        // ignore quota errors
      }
    },
    [storageKey]
  )

  const updateConfig = React.useCallback(
    (patch: Partial<CompanyUiConfig>) => {
      if (!isAdmin) return
      setConfig((prev) => {
        const next: CompanyUiConfig = {
          ...prev,
          ...patch,
          hiddenIds: patch.hiddenIds ?? prev.hiddenIds,
        }
        persistConfig(next)
        return next
      })
    },
    [isAdmin, persistConfig]
  )

  const toggleSlotVisibility = React.useCallback(
    (slotId: string) => {
      if (!isAdmin) return
      setConfig((prev) => {
        const nextHidden = { ...prev.hiddenIds }
        if (nextHidden[slotId]) {
          delete nextHidden[slotId]
        } else {
          nextHidden[slotId] = true
        }
        const next = { ...prev, hiddenIds: nextHidden }
        persistConfig(next)
        return next
      })
    },
    [isAdmin, persistConfig]
  )

  const setSlotVisible = React.useCallback(
    (slotId: string, visible: boolean) => {
      if (!isAdmin) return
      setConfig((prev) => {
        const nextHidden = { ...prev.hiddenIds }
        if (visible) {
          delete nextHidden[slotId]
        } else {
          nextHidden[slotId] = true
        }
        const next = { ...prev, hiddenIds: nextHidden }
        persistConfig(next)
        return next
      })
    },
    [isAdmin, persistConfig]
  )

  const resetConfig = React.useCallback(() => {
    if (!isAdmin) return
    setConfig(DEFAULT_UI_CONFIG)
    persistConfig(DEFAULT_UI_CONFIG)
  }, [isAdmin, persistConfig])

  const isSlotHidden = React.useCallback(
    (slotId: string) => Boolean(config.hiddenIds[slotId]),
    [config.hiddenIds]
  )

  const activePrimaryHex = React.useMemo(() => {
    if (config.accentPreset === "custom") {
      return normalizeHex(config.customPrimaryHex)
    }
    const preset = ACCENT_PRESETS[config.accentPreset] ?? ACCENT_PRESETS.stoncks
    return resolvedTheme === "dark" ? preset.dark : preset.light
  }, [config.accentPreset, config.customPrimaryHex, resolvedTheme])

  // Apply CSS custom properties to documentElement
  React.useLayoutEffect(() => {
    const root = document.documentElement
    const fg = contrastForegroundForHex(activePrimaryHex)
    const isMono = config.accentPreset === "stoncks"
    root.style.setProperty("--primary", activePrimaryHex)
    root.style.setProperty("--primary-foreground", fg)
    root.style.setProperty("--ring", isMono ? (resolvedTheme === "dark" ? "#d4d4d8" : "#18181b") : activePrimaryHex)
    root.style.setProperty("--radius", RADIUS_VALUES[config.radius] ?? "0.5rem")
    root.style.setProperty(
      "--accent",
      isMono
        ? resolvedTheme === "dark"
          ? "rgba(255, 255, 255, 0.1)"
          : "rgba(15, 23, 42, 0.07)"
        : resolvedTheme === "dark"
          ? `color-mix(in srgb, ${activePrimaryHex} 22%, rgba(15, 23, 42, 0.45))`
          : `color-mix(in srgb, ${activePrimaryHex} 14%, rgba(255, 255, 255, 0.65))`
    )
    root.style.setProperty(
      "--accent-foreground",
      isMono
        ? resolvedTheme === "dark"
          ? "#f1f7ff"
          : "#0b132b"
        : resolvedTheme === "dark"
          ? "#f1f7ff"
          : activePrimaryHex
    )
    root.dataset.density = config.density
    root.dataset.glass = config.glassIntensity ?? "balanced"
  }, [activePrimaryHex, config.accentPreset, config.radius, config.density, config.glassIntensity, resolvedTheme])

  // Sync across tabs
  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === storageKey && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as Partial<CompanyUiConfig>
          setConfig({
            ...DEFAULT_UI_CONFIG,
            ...parsed,
            hiddenIds: { ...(parsed.hiddenIds ?? {}) },
          })
        } catch {
          // ignore
        }
      }
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [storageKey])

  const hiddenCount = Object.values(config.hiddenIds).filter(Boolean).length

  const value = React.useMemo<CustomizationContextValue>(
    () => ({
      config,
      isAdmin,
      liveEditMode: isAdmin && liveEditMode,
      studioOpen: isAdmin && studioOpen,
      activePrimaryHex,
      setLiveEditMode,
      setStudioOpen,
      updateConfig,
      toggleSlotVisibility,
      setSlotVisible,
      isSlotHidden,
      resetConfig,
      hiddenCount,
    }),
    [
      config,
      isAdmin,
      liveEditMode,
      studioOpen,
      activePrimaryHex,
      setLiveEditMode,
      setStudioOpen,
      updateConfig,
      toggleSlotVisibility,
      setSlotVisible,
      isSlotHidden,
      resetConfig,
      hiddenCount,
    ]
  )

  return (
    <CustomizationContext.Provider value={value}>
      {children}
    </CustomizationContext.Provider>
  )
}

export function useCustomization() {
  const ctx = React.useContext(CustomizationContext)
  if (!ctx) {
    throw new Error("useCustomization must be used within CustomizationProvider")
  }
  return ctx
}

export function CustomizableSlot({
  id,
  label,
  block = false,
  className,
  children,
}: {
  id: string
  label?: string
  block?: boolean
  className?: string
  children: React.ReactNode
}) {
  const { isAdmin, liveEditMode, isSlotHidden, toggleSlotVisibility } =
    useCustomization()
  const hidden = isSlotHidden(id)

  if (hidden && !liveEditMode) {
    return null
  }

  if (!isAdmin || !liveEditMode) {
    return <>{children}</>
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={!hidden}
      aria-label={`${hidden ? "Mostrar" : "Ocultar"} ${label ?? id}`}
      onClickCapture={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggleSlotVisibility(id)
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          e.stopPropagation()
          toggleSlotVisibility(id)
        }
      }}
      className={cn(
        "group/slot relative cursor-pointer rounded-xl outline-2 outline-dashed outline-offset-2 transition-[outline-color,background-color,opacity] duration-150 ease-[var(--ease-out)] focus-visible:ring-2 focus-visible:ring-ring",
        block ? "block w-full min-w-0" : "inline-flex",
        hidden
          ? "bg-rose-500/5 opacity-55 outline-rose-500/60 hover:opacity-85"
          : "bg-zinc-500/5 outline-zinc-500/60 hover:outline-foreground/60",
        className
      )}
    >
      <div className={cn("pointer-events-none", block ? "w-full" : "inline-flex items-center")}>
        {children}
      </div>
      <span
        className={cn(
          "pointer-events-none absolute -top-2.5 right-1.5 z-20 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold shadow-sm transition-transform group-hover/slot:scale-105",
          hidden
            ? "bg-rose-600 text-white"
            : "bg-sky-600 text-white"
        )}
      >
        {hidden ? <EyeOff className="size-2.5" /> : <Eye className="size-2.5" />}
        <span>{hidden ? "Oculto" : label || "Visible"}</span>
      </span>
    </div>
  )
}
