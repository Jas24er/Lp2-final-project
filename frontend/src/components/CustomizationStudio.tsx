import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import {
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutPanelLeft,
  Monitor,
  Moon,
  MousePointerClick,
  Palette,
  PanelTop,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"

import { StoncksLogo } from "@/components/StoncksLogo"
import { useTheme, type Theme } from "@/components/theme-provider"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ACCENT_PRESETS,
  UI_SLOTS_CATALOG,
  useCustomization,
  type AccentPreset,
  type DensityPreset,
  type GlassIntensity,
  type RadiusPreset,
  type UiSlotMeta,
} from "@/lib/customization"
import { cn } from "@/lib/utils"

function resizeImageToDataUrl(file: File, maxDim = 220): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement("canvas")
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL("image/png"))
      }
      img.onerror = () => reject(new Error("No se pudo leer la imagen"))
      img.src = String(reader.result)
    }
    reader.onerror = () => reject(new Error("Error leyendo archivo"))
    reader.readAsDataURL(file)
  })
}

const CATEGORIES: UiSlotMeta["category"][] = [
  "Navegación",
  "Inicio",
  "Productos",
  "Movimientos",
  "Personal",
]

function normalizeValidHex(raw: string): string | null {
  const clean = raw.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean.toLowerCase()
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      "#" +
      clean[1] +
      clean[1] +
      clean[2] +
      clean[2] +
      clean[3] +
      clean[3]
    ).toLowerCase()
  }
  return null
}

const CustomHexColorControl = React.memo(function CustomHexColorControl({
  value,
  onCommit,
}: {
  value: string
  onCommit: (hex: string) => void
}) {
  const [draft, setDraft] = React.useState<{ base: string; text: string } | null>(
    null
  )
  const pickerRef = React.useRef<HTMLInputElement>(null)
  const commitTimerRef = React.useRef<number | null>(null)
  const pendingHexRef = React.useRef<string | null>(null)
  const onCommitRef = React.useRef(onCommit)

  React.useEffect(() => {
    onCommitRef.current = onCommit
  }, [onCommit])

  const displayText = draft && draft.base === value ? draft.text : value
  const pickerHex =
    normalizeValidHex(displayText) ?? normalizeValidHex(value) ?? "#0f172a"

  React.useEffect(() => {
    const el = pickerRef.current
    if (el && el.value.toLowerCase() !== pickerHex) {
      el.value = pickerHex
    }
  }, [pickerHex])

  const flushPending = React.useCallback(() => {
    if (commitTimerRef.current !== null) {
      window.clearTimeout(commitTimerRef.current)
      commitTimerRef.current = null
    }
    const next = pendingHexRef.current
    pendingHexRef.current = null
    if (next) {
      onCommitRef.current(next)
    }
  }, [])

  const scheduleCommit = React.useCallback((hex: string) => {
    pendingHexRef.current = hex
    if (commitTimerRef.current !== null) {
      window.clearTimeout(commitTimerRef.current)
    }
    commitTimerRef.current = window.setTimeout(() => {
      commitTimerRef.current = null
      const next = pendingHexRef.current
      pendingHexRef.current = null
      if (next) {
        onCommitRef.current(next)
      }
    }, 120)
  }, [])

  React.useEffect(() => {
    return () => {
      if (commitTimerRef.current !== null) {
        window.clearTimeout(commitTimerRef.current)
      }
    }
  }, [])

  return (
    <div className="flex items-center gap-2">
      <input
        ref={pickerRef}
        type="color"
        aria-label="Selector de color corporativo"
        defaultValue={pickerHex}
        onChange={(e) => {
          const next = e.currentTarget.value
          setDraft({ base: value, text: next })
          scheduleCommit(next)
        }}
        onBlur={flushPending}
        className="h-8 w-10 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
      />
      <Input
        id="custom-hex"
        value={displayText}
        onChange={(e) => {
          const raw = e.target.value
          setDraft({ base: value, text: raw })
          const valid = normalizeValidHex(raw)
          if (valid) {
            scheduleCommit(valid)
          }
        }}
        onBlur={() => {
          flushPending()
          const valid = normalizeValidHex(displayText)
          if (!valid) {
            setDraft(null)
          }
        }}
        placeholder="#0284c7"
        className="h-8 w-28 font-mono text-xs uppercase"
      />
    </div>
  )
})

export function CustomizationStudio({
  ctx,
  companyName,
}: {
  ctx: string
  companyName: string
}) {
  const {
    config,
    isAdmin,
    liveEditMode,
    studioOpen,
    hiddenCount,
    setLiveEditMode,
    setStudioOpen,
    updateConfig,
    setSlotVisible,
    isSlotHidden,
    resetConfig,
  } = useCustomization()
  const { theme, setTheme } = useTheme()
  const [activeTab, setActiveTab] = React.useState("estructura")
  const [slotFilter, setSlotFilter] = React.useState("")
  const fileRef = React.useRef<HTMLInputElement>(null)

  const handleCommitCustomHex = React.useCallback(
    (hex: string) => {
      updateConfig({
        accentPreset: "custom",
        customPrimaryHex: hex,
      })
    },
    [updateConfig]
  )

  if (!isAdmin) return null

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await resizeImageToDataUrl(file, 240)
      updateConfig({ companyCustomLogo: dataUrl })
      toast.success("Logo de empresa actualizado.")
    } catch {
      toast.error("No se pudo procesar la imagen seleccionada.")
    } finally {
      e.target.value = ""
    }
  }

  const filteredSlots = UI_SLOTS_CATALOG.filter((s) => {
    const q = slotFilter.trim().toLowerCase()
    if (!q) return true
    return (
      s.label.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q)
    )
  })

  return (
    <>
      <AnimatePresence>
        {liveEditMode && (
          <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-3 md:bottom-5">
            <motion.div
              role="region"
              aria-label="Barra de edición en vivo"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
              className="liquid-glass-elevated pointer-events-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-full border border-primary/25 px-4 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="relative flex size-2.5 shrink-0">
                  <span className="animate-st-pulse-ring absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-foreground">
                    Modo edición de interfaz
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    Haz clic en cualquier botón o bloque para mostrar u ocultar ({hiddenCount} ocultos)
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setStudioOpen(true)}
                >
                  <Sliders className="size-3" />
                  <span className="hidden sm:inline">Marca y panel</span>
                </Button>
                <Button
                  type="button"
                  size="xs"
                  onClick={() => {
                    setLiveEditMode(false)
                    toast.success("Cambios de visibilidad guardados.")
                  }}
                >
                  <Check className="size-3" />
                  <span>Listo</span>
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Dialog open={studioOpen} onOpenChange={setStudioOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[680px]">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="gap-1 font-mono text-[11px]">
                <Sparkles className="size-3 text-primary" />
                Solo Administrador
              </Badge>
            </div>
            <DialogTitle className="mt-1 text-lg font-bold">
              Personalización de interfaz — {companyName || "Empresa"}
            </DialogTitle>
            <DialogDescription>
              Ajusta la estructura de navegación, identidad visual y botones visibles para tu organización.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="estructura" className="gap-1.5 text-xs">
                <LayoutPanelLeft className="size-3.5" />
                <span>Estructura</span>
              </TabsTrigger>
              <TabsTrigger value="marca" className="gap-1.5 text-xs">
                <Palette className="size-3.5" />
                <span>Marca</span>
              </TabsTrigger>
              <TabsTrigger value="botones" className="gap-1.5 text-xs">
                <MousePointerClick className="size-3.5" />
                <span>Botones ({UI_SLOTS_CATALOG.length - hiddenCount})</span>
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: ESTRUCTURA Y APARIENCIA */}
            <TabsContent value="estructura" className="mt-4 space-y-5">
              <div className="space-y-2.5">
                <Label className="text-xs font-semibold text-foreground">
                  Disposición de navegación (computador)
                </Label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => updateConfig({ navLayout: "sidebar" })}
                    className={cn(
                      "flex flex-col gap-2.5 rounded-xl border p-3.5 text-left transition-[border-color,background-color,box-shadow] duration-150 ease-[var(--ease-out)]",
                      config.navLayout === "sidebar"
                        ? "border-primary bg-accent/60 ring-2 ring-primary/20"
                        : "border-border bg-card hover:border-foreground/25"
                    )}
                  >
                    <div className="flex h-16 w-full overflow-hidden rounded-lg border border-border bg-background">
                      <div className="flex w-10 flex-col gap-1.5 border-r border-border bg-muted/80 p-1.5">
                        <div className="h-2 w-full rounded-xs bg-primary" />
                        <div className="h-1.5 w-5/6 rounded-xs bg-muted-foreground/30" />
                        <div className="h-1.5 w-4/6 rounded-xs bg-muted-foreground/30" />
                      </div>
                      <div className="flex-1 p-2 space-y-1.5">
                        <div className="h-2 w-1/3 rounded-xs bg-foreground/20" />
                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="h-6 rounded-xs bg-muted" />
                          <div className="h-6 rounded-xs bg-muted" />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Sidebar lateral
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Panel izquierdo colapsable con acceso directo
                        </p>
                      </div>
                      <LayoutPanelLeft
                        className={cn(
                          "size-4",
                          config.navLayout === "sidebar"
                            ? "text-primary"
                            : "text-muted-foreground"
                        )}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateConfig({ navLayout: "topbar" })}
                    className={cn(
                      "flex flex-col gap-2.5 rounded-xl border p-3.5 text-left transition-[border-color,background-color,box-shadow] duration-150 ease-[var(--ease-out)]",
                      config.navLayout === "topbar"
                        ? "border-primary bg-accent/60 ring-2 ring-primary/20"
                        : "border-border bg-card hover:border-foreground/25"
                    )}
                  >
                    <div className="flex h-16 w-full flex-col overflow-hidden rounded-lg border border-border bg-background">
                      <div className="flex h-4.5 items-center gap-1.5 border-b border-border bg-muted/80 px-2">
                        <div className="size-2 rounded-xs bg-primary" />
                        <div className="h-1.5 w-6 rounded-xs bg-primary/50" />
                        <div className="h-1.5 w-6 rounded-xs bg-muted-foreground/30" />
                      </div>
                      <div className="flex-1 p-2 space-y-1.5">
                        <div className="grid grid-cols-3 gap-1.5">
                          <div className="h-7 rounded-xs bg-muted" />
                          <div className="h-7 rounded-xs bg-muted" />
                          <div className="h-7 rounded-xs bg-muted" />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Barra superior
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Navegación horizontal con ancho completo
                        </p>
                      </div>
                      <PanelTop
                        className={cn(
                          "size-4",
                          config.navLayout === "topbar"
                            ? "text-primary"
                            : "text-muted-foreground"
                        )}
                      />
                    </div>
                  </button>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold">Esquema de color</Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "light", label: "Claro", icon: Sun },
                        { id: "dark", label: "Oscuro", icon: Moon },
                        { id: "system", label: "Sistema", icon: Monitor },
                      ] as { id: Theme; label: string; icon: typeof Sun }[]
                    ).map((opt) => {
                      const Icon = opt.icon
                      const active = theme === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTheme(opt.id)}
                          className={cn(
                            "flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-[border-color,background-color,color] duration-150 ease-[var(--ease-out)]",
                            active
                              ? "border-primary bg-accent text-accent-foreground"
                              : "border-border bg-card text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Icon className="size-3.5" />
                          <span>{opt.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold">Densidad visual</Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "comfortable", label: "Cómoda" },
                        { id: "compact", label: "Compacta" },
                      ] as { id: DensityPreset; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateConfig({ density: opt.id })}
                        className={cn(
                          "rounded-lg border px-3 py-2 text-xs font-medium transition-[border-color,background-color,color] duration-150 ease-[var(--ease-out)]",
                          config.density === opt.id
                            ? "border-primary bg-accent text-accent-foreground"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold">Curvatura de bordes</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "sharp", label: "Técnico", sample: "rounded-sm" },
                      { id: "balanced", label: "Balanceado", sample: "rounded-lg" },
                      { id: "rounded", label: "Suave", sample: "rounded-2xl" },
                    ] as { id: RadiusPreset; label: string; sample: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateConfig({ radius: opt.id })}
                      className={cn(
                        "flex items-center justify-center gap-2 border px-3 py-2 text-xs font-medium transition-[border-color,background-color,color] duration-150 ease-[var(--ease-out)]",
                        opt.sample,
                        config.radius === opt.id
                          ? "border-primary bg-accent text-accent-foreground"
                          : "border-border bg-white/40 text-muted-foreground hover:text-foreground dark:bg-white/[0.04]"
                      )}
                    >
                      <span
                        className={cn(
                          "size-3.5 border border-current",
                          opt.sample
                        )}
                      />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold">Intensidad Liquid Glass</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "subtle", label: "Sutil", desc: "Más sólido" },
                      { id: "balanced", label: "Balanceado", desc: "Estándar" },
                      { id: "vivid", label: "Vítreo", desc: "Más cristalino" },
                    ] as { id: GlassIntensity; label: string; desc: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateConfig({ glassIntensity: opt.id })}
                      className={cn(
                        "flex flex-col items-center justify-center gap-0.5 rounded-xl border px-3 py-2 text-xs font-medium transition-[border-color,background-color,color] duration-150 ease-[var(--ease-out)]",
                        (config.glassIntensity ?? "balanced") === opt.id
                          ? "border-primary bg-accent text-accent-foreground"
                          : "border-border bg-white/40 text-muted-foreground hover:text-foreground dark:bg-white/[0.04]"
                      )}
                    >
                      <span>{opt.label}</span>
                      <span className="text-[10px] opacity-70">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: MARCA DE EMPRESA */}
            <TabsContent value="marca" className="mt-4 space-y-5">
              <div className="space-y-2.5">
                <Label className="text-xs font-semibold">Color principal de la empresa</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(
                    Object.keys(ACCENT_PRESETS) as Exclude<AccentPreset, "custom">[]
                  ).map((key) => {
                    const preset = ACCENT_PRESETS[key]
                    const active = config.accentPreset === key
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => updateConfig({ accentPreset: key })}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-[border-color,background-color,box-shadow] duration-150 ease-[var(--ease-out)]",
                          active
                            ? "border-primary bg-accent/60 ring-2 ring-primary/20"
                            : "border-border bg-card hover:border-foreground/25"
                        )}
                      >
                        <span
                          className="size-4 shrink-0 rounded-full border border-black/10 shadow-2xs"
                          style={{ backgroundColor: preset.swatch }}
                        />
                        <span className="truncate">{preset.label}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Label htmlFor="custom-hex" className="text-xs text-muted-foreground">
                    Color HEX personalizado:
                  </Label>
                  <CustomHexColorControl
                    value={config.customPrimaryHex}
                    onCommit={handleCommitCustomHex}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <Label className="text-xs font-semibold">Logotipo de la organización</Label>
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/35 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <StoncksLogo
                    ctx={ctx}
                    size="lg"
                    customLogoUrl={config.companyCustomLogo}
                    companyName={companyName}
                    tagline={config.companyTagline}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileRef.current?.click()}
                      className="gap-1.5"
                    >
                      <ImagePlus className="size-3.5" />
                      Subir logo
                    </Button>
                    {config.companyCustomLogo && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => updateConfig({ companyCustomLogo: "" })}
                        className="gap-1 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                        Usar stoNcks
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="company-tagline" className="text-xs">
                    Subtítulo operativo (opcional)
                  </Label>
                  <Input
                    id="company-tagline"
                    value={config.companyTagline}
                    onChange={(e) =>
                      updateConfig({ companyTagline: e.target.value })
                    }
                    placeholder="Ej. Centro de Distribución Norte"
                    maxLength={42}
                  />
                </div>
              </div>
            </TabsContent>

            {/* TAB 3: BOTONES Y MÓDULOS */}
            <TabsContent value="botones" className="mt-4 space-y-4">
              <div className="flex flex-col gap-2.5 rounded-xl border border-primary/25 bg-accent/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-foreground">
                    Edición directa sobre la pantalla
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Activa el modo interactivo para hacer clic sobre cualquier botón o tarjeta en la app y decidir si se muestra.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setStudioOpen(false)
                    setLiveEditMode(true)
                  }}
                  className="shrink-0 gap-1.5"
                >
                  <MousePointerClick className="size-3.5" />
                  Editar en pantalla
                </Button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <Input
                  value={slotFilter}
                  onChange={(e) => setSlotFilter(e.target.value)}
                  placeholder="Filtrar botones o módulos..."
                  className="h-8.5 text-xs"
                />
                {hiddenCount > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => updateConfig({ hiddenIds: {} })}
                    className="h-8.5 shrink-0 text-xs"
                  >
                    Mostrar todos
                  </Button>
                )}
              </div>

              <div className="max-h-[300px] space-y-4 overflow-y-auto pr-1">
                {CATEGORIES.map((cat) => {
                  const list = filteredSlots.filter((s) => s.category === cat)
                  if (list.length === 0) return null
                  return (
                    <div key={cat} className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        {cat}
                      </p>
                      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                        {list.map((slot) => {
                          const hidden = isSlotHidden(slot.id)
                          return (
                            <div
                              key={slot.id}
                              className="flex items-center justify-between gap-3 px-3 py-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-foreground">
                                  {slot.label}
                                </p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                  {slot.description}
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant={hidden ? "outline" : "secondary"}
                                size="xs"
                                onClick={() => setSlotVisible(slot.id, hidden)}
                                className={cn(
                                  "shrink-0 gap-1",
                                  hidden
                                    ? "text-muted-foreground"
                                    : "border-primary/20 bg-primary/10 text-primary hover:bg-primary/20"
                                )}
                              >
                                {hidden ? (
                                  <>
                                    <EyeOff className="size-3" />
                                    <span>Oculto</span>
                                  </>
                                ) : (
                                  <>
                                    <Eye className="size-3" />
                                    <span>Visible</span>
                                  </>
                                )}
                              </Button>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                resetConfig()
                toast.success("Configuración restaurada a los valores originales.")
              }}
              className="gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" />
              Restaurar valores
            </Button>
            <Button type="button" onClick={() => setStudioOpen(false)}>
              Cerrar panel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
