import * as React from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Home,
  Keyboard,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react"

import { StoncksLogo } from "@/components/StoncksLogo"
import { useTheme } from "@/components/theme-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useCustomization } from "@/lib/customization"
import { useNavigation } from "@/lib/navigation"
import { useOnboarding } from "@/lib/onboarding"
import { PAGE_LABELS } from "@/lib/onboarding-content"

interface RectBox {
  left: number
  top: number
  width: number
  height: number
}

function findVisibleTarget(selectors: string[]): HTMLElement | null {
  for (const selector of selectors) {
    const candidates = document.querySelectorAll<HTMLElement>(selector)
    for (const el of candidates) {
      const style = window.getComputedStyle(el)
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0"
      ) {
        continue
      }
      const rect = el.getBoundingClientRect()
      if (rect.width > 4 && rect.height > 4) {
        return el
      }
    }
  }
  return null
}

function toRectBox(rect: DOMRect): RectBox {
  return {
    left: Math.round(rect.left),
    top: Math.round(rect.top),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  }
}

function padRect(rect: RectBox, pad: number, vw: number, vh: number): RectBox {
  const left = Math.max(4, rect.left - pad)
  const top = Math.max(4, rect.top - pad)
  const right = Math.min(vw - 4, rect.left + rect.width + pad)
  const bottom = Math.min(vh - 4, rect.top + rect.height + pad)
  return {
    left,
    top,
    width: Math.max(16, right - left),
    height: Math.max(16, bottom - top),
  }
}

function computeTooltipCoords(
  paddedTarget: RectBox | null,
  cardSize: { width: number; height: number },
  viewport: { width: number; height: number },
  preferred: "auto" | "top" | "bottom" | "left" | "right" = "auto"
): { left: number; top: number; width: number } {
  const vw = viewport.width
  const vh = viewport.height
  const margin = 14
  const gap = 14

  if (vw < 640) {
    const w = Math.max(260, vw - 24)
    const targetInLowerHalf =
      paddedTarget && paddedTarget.top + paddedTarget.height / 2 > vh * 0.56
    const top = targetInLowerHalf
      ? Math.max(margin, 68)
      : Math.max(margin, vh - cardSize.height - 18)
    return { left: 12, top, width: w }
  }

  const w = Math.min(390, vw - margin * 2)
  const h = Math.min(cardSize.height || 260, vh - margin * 2)

  if (!paddedTarget) {
    return {
      left: Math.round((vw - w) / 2),
      top: Math.round((vh - h) / 2),
      width: w,
    }
  }

  const clampX = (x: number) => Math.max(margin, Math.min(vw - w - margin, x))
  const clampY = (y: number) => Math.max(margin, Math.min(vh - h - margin, y))

  const centerX = paddedTarget.left + paddedTarget.width / 2 - w / 2
  const centerY = paddedTarget.top + paddedTarget.height / 2 - h / 2

  const candidates: Record<"bottom" | "top" | "right" | "left", { left: number; top: number; fits: boolean }> = {
    bottom: {
      left: clampX(centerX),
      top: paddedTarget.top + paddedTarget.height + gap,
      fits: paddedTarget.top + paddedTarget.height + gap + h <= vh - margin,
    },
    top: {
      left: clampX(centerX),
      top: paddedTarget.top - gap - h,
      fits: paddedTarget.top - gap - h >= margin,
    },
    right: {
      left: paddedTarget.left + paddedTarget.width + gap,
      top: clampY(centerY),
      fits: paddedTarget.left + paddedTarget.width + gap + w <= vw - margin,
    },
    left: {
      left: paddedTarget.left - gap - w,
      top: clampY(centerY),
      fits: paddedTarget.left - gap - w >= margin,
    },
  }

  const order: ("bottom" | "top" | "right" | "left")[] =
    preferred !== "auto"
      ? [
          preferred,
          ...(["bottom", "top", "right", "left"] as const).filter(
            (p) => p !== preferred
          ),
        ]
      : ["bottom", "top", "right", "left"]

  for (const dir of order) {
    if (candidates[dir].fits) {
      return {
        left: Math.round(candidates[dir].left),
        top: Math.round(candidates[dir].top),
        width: w,
      }
    }
  }

  // Fallback: pick side with most vertical/horizontal room and clamp
  const spaceBottom = vh - (paddedTarget.top + paddedTarget.height)
  const spaceTop = paddedTarget.top
  const chosenTop =
    spaceBottom >= spaceTop
      ? clampY(paddedTarget.top + paddedTarget.height + gap)
      : clampY(paddedTarget.top - gap - h)

  return {
    left: Math.round(clampX(centerX)),
    top: Math.round(chosenTop),
    width: w,
  }
}

export function OnboardingTour() {
  const {
    data,
    phase,
    steps,
    stepIndex,
    currentStep,
    isAdmin,
    openManual,
    startTour,
    nextStep,
    prevStep,
    dismissTour,
    finishAndGoHome,
  } = useOnboarding()
  const { resolvedTheme } = useTheme()
  const { config } = useCustomization()
  const { isNavigating } = useNavigation()

  const [targetRect, setTargetRect] = React.useState<RectBox | null>(null)
  const [viewport, setViewport] = React.useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  }))
  const [cardSize, setCardSize] = React.useState({ width: 380, height: 255 })

  const cardRef = React.useRef<HTMLDivElement>(null)
  const scrolledStepRef = React.useRef<string>("")

  const pageReady =
    phase === "running" &&
    Boolean(currentStep) &&
    (currentStep?.page === "current" || data.page === currentStep?.page) &&
    !isNavigating

  // Track viewport size
  React.useEffect(() => {
    if (phase === "idle") return
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [phase])

  // Measure active tooltip card dimensions via ResizeObserver
  React.useEffect(() => {
    const node = cardRef.current
    if (!node || phase !== "running") return
    const measure = () => {
      const r = node.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        setCardSize((prev) =>
          Math.abs(prev.width - r.width) < 2 &&
          Math.abs(prev.height - r.height) < 2
            ? prev
            : { width: r.width, height: r.height }
        )
      }
    }
    const rafId = requestAnimationFrame(measure)
    const ro = new ResizeObserver(measure)
    ro.observe(node)
    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
    }
  }, [phase, currentStep?.id])

  // Locate and track spotlight target when step is active and page is ready
  React.useEffect(() => {
    if (phase !== "running" || !currentStep || !pageReady) {
      const raf = requestAnimationFrame(() => setTargetRect(null))
      return () => cancelAnimationFrame(raf)
    }

    let cancelled = false
    let activeEl: HTMLElement | null = null
    let ro: ResizeObserver | null = null
    let pollTimer: number | null = null
    let attempts = 0

    const syncRect = () => {
      if (cancelled) return
      const candidate =
        activeEl && document.contains(activeEl)
          ? activeEl
          : findVisibleTarget(currentStep.targets)
      if (!candidate) {
        setTargetRect(null)
        return
      }
      activeEl = candidate
      setTargetRect(toRectBox(candidate.getBoundingClientRect()))
    }

    const attachTracking = (el: HTMLElement) => {
      activeEl = el
      if (scrolledStepRef.current !== currentStep.id) {
        scrolledStepRef.current = currentStep.id
        el.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "nearest",
        })
      }
      syncRect()
      ro = new ResizeObserver(syncRect)
      ro.observe(el)
      window.addEventListener("scroll", syncRect, true)
      window.addEventListener("resize", syncRect)
    }

    const tryFind = () => {
      if (cancelled) return
      const el = findVisibleTarget(currentStep.targets)
      if (el) {
        if (pollTimer !== null) {
          window.clearInterval(pollTimer)
          pollTimer = null
        }
        attachTracking(el)
        return true
      }
      return false
    }

    const startRaf = requestAnimationFrame(() => {
      if (!tryFind()) {
        setTargetRect(null)
        pollTimer = window.setInterval(() => {
          attempts += 1
          if (tryFind() || attempts >= 16) {
            if (pollTimer !== null) {
              window.clearInterval(pollTimer)
              pollTimer = null
            }
          }
        }, 65)
      }
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(startRaf)
      if (pollTimer !== null) window.clearInterval(pollTimer)
      ro?.disconnect()
      window.removeEventListener("scroll", syncRect, true)
      window.removeEventListener("resize", syncRect)
    }
  }, [phase, currentStep, pageReady])

  // Keyboard navigation during welcome / running / finished
  React.useEffect(() => {
    if (phase === "idle") return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        dismissTour(phase !== "finished")
        return
      }
      if (phase === "running") {
        if (e.key === "ArrowRight") {
          e.preventDefault()
          nextStep()
        } else if (e.key === "ArrowLeft") {
          e.preventDefault()
          prevStep()
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [phase, dismissTour, nextStep, prevStep])

  if (typeof document === "undefined" || phase === "idle") {
    return null
  }

  const firstName =
    (data.usuario.nombreCompleto || "Usuario").trim().split(/\s+/)[0] ||
    "Usuario"

  const paddedTarget = targetRect
    ? padRect(targetRect, 8, viewport.width, viewport.height)
    : null

  const tooltipPos = computeTooltipCoords(
    paddedTarget,
    cardSize,
    viewport,
    currentStep?.placement ?? "auto"
  )

  const resolvedTitle = currentStep
    ? typeof currentStep.title === "function"
      ? currentStep.title(isAdmin)
      : currentStep.title
    : ""
  const resolvedDesc = currentStep
    ? typeof currentStep.description === "function"
      ? currentStep.description(isAdmin)
      : currentStep.description
    : ""
  const resolvedTip = currentStep?.tip
    ? typeof currentStep.tip === "function"
      ? currentStep.tip(isAdmin)
      : currentStep.tip
    : ""

  const progressPct =
    steps.length > 0 ? Math.round(((stepIndex + 1) / steps.length) * 100) : 0

  return createPortal(
    <AnimatePresence>
      {phase === "welcome" && (
        <motion.div
          key="tour-welcome"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label="Bienvenida a stoNcks"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-md dark:bg-black/65"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="liquid-glass-elevated relative w-full max-w-[490px] overflow-hidden rounded-3xl border p-6 text-card-foreground sm:p-7"
          >
            <button
              type="button"
              onClick={() => dismissTour(true)}
              aria-label="Omitir bienvenida"
              className="absolute top-4 right-4 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>

            <div className="mb-4 flex flex-wrap items-center gap-2.5 pr-8">
              <StoncksLogo
                ctx={data.ctx}
                variant="icon"
                size="md"
                customLogoUrl={config.companyCustomLogo}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {data.usuario.nombreEmpresa && (
                  <Badge variant="secondary" className="text-[11px] font-medium">
                    {data.usuario.nombreEmpresa}
                  </Badge>
                )}
                <Badge variant="outline" className="gap-1 text-[11px]">
                  <ShieldCheck className="size-3 text-emerald-500" />
                  {data.usuario.nombreRol || "Usuario"}
                </Badge>
              </div>
            </div>

            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              ¡Bienvenido a stoNcks, {firstName}!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Preparamos una guía interactiva rápida para que domines el inventario, el kardex de movimientos y las herramientas de tu cuenta desde el primer día.
            </p>

            <div className="mt-5 space-y-2.5 rounded-2xl border border-border/70 bg-white/40 p-4 text-xs dark:bg-white/[0.04]">
              <div className="flex items-start gap-2.5">
                <Compass className="mt-0.5 size-4 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold text-foreground">
                    {isAdmin
                      ? "Recorrido guiado por los 4 módulos (~1 min)"
                      : "Recorrido guiado por los 3 módulos (~1 min)"}
                  </p>
                  <p className="text-muted-foreground">
                    {isAdmin
                      ? "Visitaremos Inicio, Productos, Movimientos y Personal destacando los controles clave en pantalla."
                      : "Visitaremos Inicio, Productos y Movimientos destacando los controles clave en pantalla."}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                <div>
                  <p className="font-semibold text-foreground">
                    Adaptado a tu rol ({data.usuario.nombreRol || "Operativo"})
                  </p>
                  <p className="text-muted-foreground">
                    {isAdmin
                      ? "Incluye gestión de equipo y personalización visual de empresa."
                      : "Enfocado en operación diaria de catálogo, kardex y consultas."}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Keyboard className="mt-0.5 size-4 shrink-0 text-sky-500" />
                <div>
                  <p className="font-semibold text-foreground">
                    Manual consultable en todo momento
                  </p>
                  <p className="text-muted-foreground">
                    Presiona <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">?</kbd> o abre <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">⌘K</kbd> cuando quieras repasar un flujo o imprimir el manual en PDF.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => dismissTour(true)}
                className="text-muted-foreground"
              >
                Omitir por ahora
              </Button>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openManual("primeros-pasos")}
                  className="gap-1.5"
                >
                  <BookOpen className="size-3.5" />
                  Abrir manual
                </Button>
                <Button
                  type="button"
                  variant="liquidPrimary"
                  size="sm"
                  onClick={() => startTour("full")}
                  className="gap-1.5"
                >
                  <span>Iniciar recorrido</span>
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {phase === "running" && currentStep && (
        <div
          key="tour-spotlight"
          className="fixed inset-0 z-[70]"
          role="dialog"
          aria-modal="true"
          aria-label={`Guía interactiva: ${resolvedTitle}`}
        >
          {/* Máscara SVG con recorte sobre el elemento objetivo */}
          <svg
            className="pointer-events-auto fixed inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <mask id="stoncks-tour-spotlight-mask">
                <rect x="0" y="0" width="100%" height="100%" fill="white" />
                {paddedTarget && (
                  <rect
                    x={paddedTarget.left}
                    y={paddedTarget.top}
                    width={paddedTarget.width}
                    height={paddedTarget.height}
                    rx={14}
                    ry={14}
                    fill="black"
                  />
                )}
              </mask>
            </defs>
            <rect
              x="0"
              y="0"
              width="100%"
              height="100%"
              fill={
                resolvedTheme === "dark"
                  ? "rgba(4, 7, 15, 0.72)"
                  : "rgba(15, 23, 42, 0.56)"
              }
              mask="url(#stoncks-tour-spotlight-mask)"
            />
          </svg>

          {/* Anillo animado alrededor del elemento enfocado */}
          {paddedTarget && (
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                left: paddedTarget.left,
                top: paddedTarget.top,
                width: paddedTarget.width,
                height: paddedTarget.height,
              }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="pointer-events-none fixed z-[71] rounded-[14px] border-2 border-primary shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_22%,transparent)]"
            />
          )}

          {/* Tarjeta flotante del paso */}
          <motion.div
            ref={cardRef}
            initial={false}
            animate={{
              left: tooltipPos.left,
              top: tooltipPos.top,
              width: tooltipPos.width,
            }}
            transition={{
              left: { type: "spring", stiffness: 360, damping: 34 },
              top: { type: "spring", stiffness: 360, damping: 34 },
            }}
            style={{ position: "fixed" }}
            className="liquid-glass-elevated z-[72] rounded-2xl border p-4 text-card-foreground sm:p-5"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-[11px] font-semibold">
                  {currentStep.moduleLabel}
                </Badge>
                <span className="font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
                  Paso {stepIndex + 1} de {steps.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => dismissTour(true)}
                aria-label="Cerrar guía"
                title="Cerrar guía (Esc)"
                className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Barra de progreso */}
            <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-[var(--ease-out)]"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {!pageReady && currentStep.page !== "current" && (
              <p className="mb-2 text-[11px] font-medium text-muted-foreground">
                Abriendo módulo {PAGE_LABELS[currentStep.page]}…
              </p>
            )}

            <motion.div
              key={currentStep.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
            >
              <h3 className="text-base font-bold tracking-tight text-foreground">
                {resolvedTitle}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                {resolvedDesc}
              </p>

              {resolvedTip && (
                <div className="mt-3 rounded-xl border border-border/70 bg-white/45 px-3 py-2 text-[11px] leading-relaxed text-foreground/85 dark:bg-white/[0.05]">
                  {resolvedTip}
                </div>
              )}
            </motion.div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => dismissTour(true)}
                className="text-muted-foreground"
              >
                Omitir
              </Button>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={prevStep}
                  disabled={stepIndex === 0}
                  className="h-8 gap-1 px-2.5 text-xs"
                >
                  <ArrowLeft className="size-3.5" />
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="liquidPrimary"
                  size="sm"
                  onClick={nextStep}
                  className="h-8 gap-1 px-3 text-xs"
                >
                  <span>
                    {stepIndex + 1 === steps.length ? "Finalizar" : "Siguiente"}
                  </span>
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {phase === "finished" && (
        <motion.div
          key="tour-finished"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label="Recorrido completado"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-md dark:bg-black/65"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="liquid-glass-elevated relative w-full max-w-[450px] overflow-hidden rounded-3xl border p-6 text-center text-card-foreground sm:p-7"
          >
            <button
              type="button"
              onClick={() => dismissTour(false)}
              aria-label="Cerrar resumen"
              className="absolute top-4 right-4 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>

            <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-6" />
            </div>

            <h2 className="text-xl font-bold tracking-tight text-foreground">
              ¡Listo para operar en stoNcks!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Ya conoces las herramientas principales. Puedes consultar el Manual de Uso completo, imprimirlo en PDF o repetir este tour cuando quieras.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-white/45 px-2.5 py-1 dark:bg-white/[0.05]">
                <kbd className="font-mono font-semibold text-foreground">?</kbd>
                Manual rápido
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-white/45 px-2.5 py-1 dark:bg-white/[0.05]">
                <kbd className="font-mono font-semibold text-foreground">⌘K</kbd>
                Paleta de comandos
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openManual("primeros-pasos")}
                className="gap-1.5"
              >
                <BookOpen className="size-3.5" />
                Abrir Manual de Uso
              </Button>
              <Button
                type="button"
                variant="liquidPrimary"
                size="sm"
                onClick={finishAndGoHome}
                className="gap-1.5"
              >
                <Home className="size-3.5" />
                {data.page === "home" ? "Empezar a trabajar" : "Volver a Inicio"}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
