import * as React from "react"
import { toast } from "sonner"

import { useCustomization } from "@/lib/customization"
import { useNavigation } from "@/lib/navigation"
import {
  PAGE_ROUTE_MAP,
  TOUR_STEPS,
  type TourPageKey,
  type TourStepDef,
} from "@/lib/onboarding-content"
import type { PageKey, SsrPayload } from "@/lib/ssr"

export type TourPhase = "idle" | "welcome" | "running" | "finished"
export type TourScope = "full" | TourPageKey

interface PersistedOnboarding {
  status: "completed" | "dismissed"
  updatedAt: string
}

const APP_PAGE_SET = new Set<PageKey>([
  "home",
  "productos",
  "movimientos",
  "personal",
])

function slugify(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "default"
  )
}

function getOnboardingStorageKey(companyName: string, alias: string): string {
  return `stoncks_onboarding_v1_${slugify(companyName)}_${slugify(alias)}`
}

function readPersistedOnboarding(key: string): PersistedOnboarding | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PersistedOnboarding>
    if (parsed.status === "completed" || parsed.status === "dismissed") {
      return {
        status: parsed.status,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      }
    }
  } catch {
    // ignore storage errors
  }
  return null
}

function writePersistedOnboarding(
  key: string,
  status: PersistedOnboarding["status"]
): PersistedOnboarding {
  const payload: PersistedOnboarding = {
    status,
    updatedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(key, JSON.stringify(payload))
  } catch {
    // ignore quota errors
  }
  return payload
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return Boolean(
    target.closest("input, textarea, select, [contenteditable='true']")
  )
}

export function defaultManualSectionForPage(page: PageKey, isAdmin = true): string {
  switch (page) {
    case "home":
      return "inicio"
    case "productos":
      return "productos"
    case "movimientos":
      return "movimientos"
    case "personal":
      return isAdmin ? "personal" : "primeros-pasos"
    default:
      return "primeros-pasos"
  }
}

interface OnboardingContextValue {
  data: SsrPayload
  phase: TourPhase
  scope: TourScope
  steps: TourStepDef[]
  stepIndex: number
  currentStep: TourStepDef | null
  manualOpen: boolean
  manualSection: string
  hasCompletedBefore: boolean
  isAdmin: boolean
  openManual: (sectionId?: string) => void
  closeManual: () => void
  setManualSection: (sectionId: string) => void
  startTour: (scope?: TourScope) => void
  nextStep: () => void
  prevStep: () => void
  dismissTour: (showHintToast?: boolean) => void
  finishAndGoHome: () => void
  resetOnboarding: () => void
}

const OnboardingContext = React.createContext<
  OnboardingContextValue | undefined
>(undefined)

export function OnboardingProvider({
  data,
  children,
}: {
  data: SsrPayload
  children: React.ReactNode
}) {
  const { navigate, prefetch } = useNavigation()
  const { isAdmin, isSlotHidden, studioOpen, liveEditMode } = useCustomization()

  const storageKey = React.useMemo(
    () =>
      getOnboardingStorageKey(
        data.usuario.nombreEmpresa,
        data.usuario.alias || data.usuario.nombreCompleto
      ),
    [
      data.usuario.nombreEmpresa,
      data.usuario.alias,
      data.usuario.nombreCompleto,
    ]
  )

  const [syncedKey, setSyncedKey] = React.useState(storageKey)
  const [persisted, setPersisted] = React.useState<PersistedOnboarding | null>(
    () => readPersistedOnboarding(storageKey)
  )
  const [phase, setPhase] = React.useState<TourPhase>("idle")
  const [scope, setScope] = React.useState<TourScope>("full")
  const [stepIndex, setStepIndex] = React.useState(0)
  const [manualOpen, setManualOpen] = React.useState(false)
  const [manualSection, setManualSection] =
    React.useState<string>("primeros-pasos")

  if (syncedKey !== storageKey) {
    setSyncedKey(storageKey)
    setPersisted(readPersistedOnboarding(storageKey))
    setPhase("idle")
    setStepIndex(0)
    setManualOpen(false)
  }

  const autoTriggeredKeyRef = React.useRef<string>("")

  const filterSteps = React.useCallback(
    (targetScope: TourScope) =>
      TOUR_STEPS.filter((step) => {
        if (targetScope !== "full" && step.page !== targetScope) return false
        if (step.adminOnly && !isAdmin) return false
        if (step.slotId && isSlotHidden(step.slotId)) return false
        return true
      }),
    [isAdmin, isSlotHidden]
  )

  const steps = React.useMemo(() => filterSteps(scope), [filterSteps, scope])
  const safeIndex =
    steps.length > 0 ? Math.min(stepIndex, steps.length - 1) : 0
  const currentStep =
    phase === "running" ? (steps[safeIndex] ?? null) : null

  const isAppPage = APP_PAGE_SET.has(data.page)

  // Disparo automático en el primer ingreso del usuario (una sola vez por cuenta/empresa)
  React.useEffect(() => {
    if (!isAppPage) return
    if (persisted !== null) return
    if (phase !== "idle" || manualOpen || studioOpen || liveEditMode) return
    if (autoTriggeredKeyRef.current === storageKey) return

    const timer = window.setTimeout(() => {
      autoTriggeredKeyRef.current = storageKey
      setPhase("welcome")
    }, 550)

    return () => window.clearTimeout(timer)
  }, [
    isAppPage,
    persisted,
    phase,
    manualOpen,
    studioOpen,
    liveEditMode,
    storageKey,
  ])

  // Prefetch del módulo siguiente mientras el tour está activo
  React.useEffect(() => {
    if (phase !== "running") return
    const next = steps[safeIndex + 1]
    if (next && next.page !== "current" && next.page !== data.page) {
      prefetch(`${data.ctx}${PAGE_ROUTE_MAP[next.page]}`)
    }
    const prev = steps[safeIndex - 1]
    if (prev && prev.page !== "current" && prev.page !== data.page) {
      prefetch(`${data.ctx}${PAGE_ROUTE_MAP[prev.page]}`)
    }
  }, [phase, steps, safeIndex, data.page, data.ctx, prefetch])

  // Atajo global '?' para abrir/cerrar el Manual de Uso
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isAppPage) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key !== "?") return
      if (isEditableTarget(e.target)) return
      if (phase !== "idle") return
      e.preventDefault()
      setManualOpen((prev) => {
        if (!prev) {
          setManualSection(defaultManualSectionForPage(data.page, isAdmin))
        }
        return !prev
      })
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isAppPage, phase, data.page, isAdmin])

  const openManual = React.useCallback(
    (sectionId?: string) => {
      if (phase === "welcome" || phase === "finished") {
        setPhase("idle")
        if (persisted === null) {
          autoTriggeredKeyRef.current = storageKey
          setPersisted(writePersistedOnboarding(storageKey, "dismissed"))
        }
      }
      setManualSection(sectionId ?? defaultManualSectionForPage(data.page, isAdmin))
      setManualOpen(true)
    },
    [phase, persisted, storageKey, data.page, isAdmin]
  )

  const closeManual = React.useCallback(() => {
    setManualOpen(false)
  }, [])

  const startTour = React.useCallback(
    (requestedScope: TourScope = "full") => {
      const nextSteps = filterSteps(requestedScope)
      if (nextSteps.length === 0) {
        toast.info(
          "No hay elementos visibles para recorrer en esta vista con la configuración actual."
        )
        return
      }
      autoTriggeredKeyRef.current = storageKey
      setManualOpen(false)
      setScope(requestedScope)
      setStepIndex(0)
      setPhase("running")

      const firstPage = nextSteps[0].page
      if (firstPage !== "current" && data.page !== firstPage) {
        navigate(`${data.ctx}${PAGE_ROUTE_MAP[firstPage]}`)
      }
    },
    [filterSteps, storageKey, data.page, data.ctx, navigate]
  )

  const nextStep = React.useCallback(() => {
    if (safeIndex + 1 < steps.length) {
      const nextIdx = safeIndex + 1
      const targetStep = steps[nextIdx]
      setStepIndex(nextIdx)
      if (
        targetStep &&
        targetStep.page !== "current" &&
        targetStep.page !== data.page
      ) {
        navigate(`${data.ctx}${PAGE_ROUTE_MAP[targetStep.page]}`)
      }
      return
    }

    autoTriggeredKeyRef.current = storageKey
    setPersisted(writePersistedOnboarding(storageKey, "completed"))
    setPhase("finished")
  }, [safeIndex, steps, data.page, data.ctx, navigate, storageKey])

  const prevStep = React.useCallback(() => {
    if (safeIndex <= 0) return
    const prevIdx = safeIndex - 1
    const targetStep = steps[prevIdx]
    setStepIndex(prevIdx)
    if (
      targetStep &&
      targetStep.page !== "current" &&
      targetStep.page !== data.page
    ) {
      navigate(`${data.ctx}${PAGE_ROUTE_MAP[targetStep.page]}`)
    }
  }, [safeIndex, steps, data.page, data.ctx, navigate])

  const dismissTour = React.useCallback(
    (showHintToast = true) => {
      autoTriggeredKeyRef.current = storageKey
      setPhase("idle")
      if (persisted?.status !== "completed") {
        setPersisted(writePersistedOnboarding(storageKey, "dismissed"))
      }
      if (showHintToast) {
        toast.info(
          "Puedes volver a abrir la guía o el manual en cualquier momento desde Ayuda (?) o ⌘K."
        )
      }
    },
    [storageKey, persisted]
  )

  const finishAndGoHome = React.useCallback(() => {
    setPhase("idle")
    if (data.page !== "home") {
      navigate(`${data.ctx}/inicio`)
    }
  }, [data.page, data.ctx, navigate])

  const resetOnboarding = React.useCallback(() => {
    try {
      localStorage.removeItem(storageKey)
    } catch {
      // ignore
    }
    autoTriggeredKeyRef.current = storageKey
    setPersisted(null)
    setManualOpen(false)
    setPhase("welcome")
  }, [storageKey])

  const value = React.useMemo<OnboardingContextValue>(
    () => ({
      data,
      phase,
      scope,
      steps,
      stepIndex: safeIndex,
      currentStep,
      manualOpen,
      manualSection,
      hasCompletedBefore: persisted?.status === "completed",
      isAdmin,
      openManual,
      closeManual,
      setManualSection,
      startTour,
      nextStep,
      prevStep,
      dismissTour,
      finishAndGoHome,
      resetOnboarding,
    }),
    [
      data,
      phase,
      scope,
      steps,
      safeIndex,
      currentStep,
      manualOpen,
      manualSection,
      persisted,
      isAdmin,
      openManual,
      closeManual,
      startTour,
      nextStep,
      prevStep,
      dismissTour,
      finishAndGoHome,
      resetOnboarding,
    ]
  )

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  )
}

export function useOnboarding() {
  const ctx = React.useContext(OnboardingContext)
  if (!ctx) {
    throw new Error("useOnboarding must be used within OnboardingProvider")
  }
  return ctx
}
