import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "cn"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

interface HoldConfirmButtonProps {
  label: string
  icon?: ReactNode
  durationMs?: number
  formId?: string
  onConfirm?: () => void
  size?: "sm" | "xs"
  disabled?: boolean
  className?: string
  hintLabel?: string
}

/**
 * Botón destructivo de confirmación por presión sostenida (`clip-path` de
 * izquierda a derecha). Evita cambios bruscos de DOM y clics accidentales.
 */
export function HoldConfirmButton({
  label,
  icon,
  durationMs = 1400,
  formId,
  onConfirm,
  size = "sm",
  disabled = false,
  className,
  hintLabel = "Mantén presionado 1.4s para confirmar",
}: HoldConfirmButtonProps) {
  const [holding, setHolding] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const timerRef = useRef<number | null>(null)
  const startedAtRef = useRef<number>(0)
  const holdingRef = useRef(false)

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        clearTimer()
        holdingRef.current = false
        setHolding(false)
        setConfirmed(false)
      }
    }
    window.addEventListener("pageshow", onPageShow)
    return () => {
      window.removeEventListener("pageshow", onPageShow)
      clearTimer()
    }
  }, [clearTimer])

  const triggerConfirm = useCallback(() => {
    clearTimer()
    holdingRef.current = false
    setHolding(false)
    setConfirmed(true)

    if (formId) {
      const form = document.getElementById(formId) as HTMLFormElement | null
      form?.requestSubmit()
    }
    onConfirm?.()
  }, [clearTimer, formId, onConfirm])

  const startHold = useCallback(() => {
    if (disabled || confirmed || holdingRef.current) return
    holdingRef.current = true
    startedAtRef.current = Date.now()
    setHolding(true)
    clearTimer()
    timerRef.current = window.setTimeout(triggerConfirm, durationMs)
  }, [clearTimer, confirmed, disabled, durationMs, triggerConfirm])

  const cancelHold = useCallback(
    (showTapHint: boolean) => {
      if (!holdingRef.current) return
      const elapsed = Date.now() - startedAtRef.current
      holdingRef.current = false
      clearTimer()
      setHolding(false)
      if (showTapHint && elapsed < 280) {
        toast.info(hintLabel, { id: "hold-confirm-hint", duration: 1800 })
      }
    },
    [clearTimer, hintLabel]
  )

  const content = (
    <>
      {confirmed ? (
        <Loader2 className="size-3.5 shrink-0 animate-spin [animation-duration:500ms]" />
      ) : (
        icon
      )}
      <span>{label}</span>
    </>
  )

  return (
    <button
      type="button"
      disabled={disabled || confirmed}
      title={hintLabel}
      aria-label={`${label}. ${hintLabel}`}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        startHold()
      }}
      onPointerUp={() => cancelHold(true)}
      onPointerCancel={() => cancelHold(false)}
      onPointerLeave={() => cancelHold(false)}
      onBlur={() => cancelHold(false)}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault()
          startHold()
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault()
          cancelHold(true)
        }
      }}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-rose-500/25 bg-rose-500/[0.06] font-medium whitespace-nowrap text-rose-600 transition-[background-color,border-color,transform,opacity] duration-150 ease-[var(--ease-out)] outline-none select-none hover:border-rose-500/40 hover:bg-rose-500/12 focus-visible:ring-[3px] focus-visible:ring-rose-500/35 disabled:pointer-events-none disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/18",
        size === "xs"
          ? "h-7 gap-1 rounded-lg px-2.5 text-xs"
          : "h-8 gap-1.5 px-3 text-xs",
        holding && "scale-[0.98] border-rose-500/60",
        className
      )}
    >
      <span className="relative z-0 inline-flex items-center gap-1.5">
        {content}
      </span>

      <span
        aria-hidden="true"
        style={{
          clipPath:
            holding || confirmed ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
          transitionProperty: "clip-path",
          transitionDuration: holding ? `${durationMs}ms` : "200ms",
          transitionTimingFunction: holding ? "linear" : "var(--ease-out)",
        }}
        className="pointer-events-none absolute inset-0 z-10 inline-flex items-center justify-center gap-1.5 bg-destructive text-white"
      >
        {content}
      </span>
    </button>
  )
}
