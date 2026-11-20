import * as React from "react"
import { flushSync } from "react-dom"

import { cn } from "@/lib/utils"

export type Theme = "dark" | "light" | "system"
export type ResolvedTheme = "dark" | "light"

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
  disableTransitionOnChange?: boolean
}

type ThemeProviderState = {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const COLOR_SCHEME_QUERY = "(prefers-color-scheme: dark)"
const THEME_VALUES: Theme[] = ["dark", "light", "system"]

const ThemeProviderContext = React.createContext<
  ThemeProviderState | undefined
>(undefined)

function isTheme(value: string | null): value is Theme {
  if (value === null) return false
  return THEME_VALUES.includes(value as Theme)
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window !== "undefined" && window.matchMedia(COLOR_SCHEME_QUERY).matches) {
    return "dark"
  }
  return "light"
}

function disableTransitionsTemporarily() {
  const style = document.createElement("style")
  style.appendChild(
    document.createTextNode(
      "*,*::before,*::after{-webkit-transition:none!important;transition:none!important}"
    )
  )
  document.head.appendChild(style)

  return () => {
    window.getComputedStyle(document.body)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        style.remove()
      })
    })
  }
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return Boolean(
    target.closest("input, textarea, select, [contenteditable='true']")
  )
}

export function ThemeToggleIcon({
  theme,
  className,
  sunClassName,
  moonClassName,
}: {
  theme: ResolvedTheme
  className?: string
  sunClassName?: string
  moonClassName?: string
}) {
  const isDark = theme === "dark"
  const rawId = React.useId()
  const maskId = `theme-eclipse-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn(
        "shrink-0 transition-[color] duration-200 ease-[var(--ease-out)]",
        isDark
          ? cn("text-amber-400", sunClassName)
          : cn("text-current", moonClassName),
        className
      )}
    >
      <mask
        id={maskId}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="24"
        height="24"
      >
        <rect x="0" y="0" width="24" height="24" fill="white" />
        <circle
          cx="12"
          cy="12"
          r="7.6"
          fill="black"
          className="transition-transform duration-[260ms] ease-[var(--ease-out)] motion-reduce:transition-none"
          style={{
            transform: isDark
              ? "translate(12px, -11px)"
              : "translate(3.2px, -2.8px)",
          }}
        />
      </mask>
      <g
        className="transition-transform duration-[260ms] ease-[var(--ease-out)] motion-reduce:transition-none"
        style={{
          transformOrigin: "12px 12px",
          transform: isDark ? "scale(0.56)" : "scale(1)",
        }}
      >
        <circle
          cx="12"
          cy="12"
          r="8.2"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
      </g>
      <g
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="transition-[transform,opacity] duration-[260ms] ease-[var(--ease-out)] motion-reduce:transition-none"
        style={{
          transformOrigin: "12px 12px",
          opacity: isDark ? 1 : 0,
          transform: isDark
            ? "scale(1) rotate(0deg)"
            : "scale(0.55) rotate(-45deg)",
        }}
      >
        <line x1="12" y1="1.8" x2="12" y2="3.8" />
        <line x1="12" y1="20.2" x2="12" y2="22.2" />
        <line x1="1.8" y1="12" x2="3.8" y2="12" />
        <line x1="20.2" y1="12" x2="22.2" y2="12" />
        <line x1="4.79" y1="4.79" x2="6.2" y2="6.2" />
        <line x1="17.8" y1="17.8" x2="19.21" y2="19.21" />
        <line x1="17.8" y1="6.2" x2="19.21" y2="4.79" />
        <line x1="4.79" y1="19.21" x2="6.2" y2="17.8" />
      </g>
    </svg>
  )
}

export function ThemeProvider({
  children,
  defaultTheme = "light",
  storageKey = "stoncks-theme",
  disableTransitionOnChange = true,
}: ThemeProviderProps) {
  const [theme, setThemeState] = React.useState<Theme>(() => {
    try {
      const storedTheme = localStorage.getItem(storageKey)
      if (isTheme(storedTheme)) return storedTheme
    } catch {
      // ignore storage errors
    }
    return defaultTheme
  })

  const [systemTheme, setSystemTheme] = React.useState<ResolvedTheme>(() =>
    getSystemTheme()
  )

  const resolvedTheme: ResolvedTheme =
    theme === "system" ? systemTheme : theme

  const activeTransitionRef = React.useRef<{
    skipTransition?: () => void
  } | null>(null)
  const transitionIdRef = React.useRef(0)
  const fallbackTimerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current)
      }
    }
  }, [])

  const applyThemeDom = React.useCallback(
    (nextResolved: ResolvedTheme, skipTransitionLock = false) => {
      const root = document.documentElement
      const opposite = nextResolved === "dark" ? "light" : "dark"
      const alreadyApplied =
        root.classList.contains(nextResolved) &&
        !root.classList.contains(opposite) &&
        root.style.colorScheme === nextResolved

      const restoreTransitions =
        disableTransitionOnChange && !alreadyApplied && !skipTransitionLock
          ? disableTransitionsTemporarily()
          : null

      if (!alreadyApplied) {
        root.classList.remove("light", "dark")
        root.classList.add(nextResolved)
        root.style.colorScheme = nextResolved
      }

      const themeColorMeta = document.querySelector<HTMLMetaElement>(
        'meta[name="theme-color"]'
      )
      if (themeColorMeta) {
        themeColorMeta.content = nextResolved === "dark" ? "#070b14" : "#eaf1f8"
      }

      if (restoreTransitions) {
        restoreTransitions()
      }
    },
    [disableTransitionOnChange]
  )

  const runWithViewTransition = React.useCallback(
    (nextTheme: Theme, nextResolved: ResolvedTheme) => {
      try {
        localStorage.setItem(storageKey, nextTheme)
      } catch {
        // ignore
      }

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => {
          ready: Promise<void>
          finished: Promise<void>
          skipTransition?: () => void
        }
      }

      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches

      const myId = ++transitionIdRef.current
      if (activeTransitionRef.current?.skipTransition) {
        try {
          activeTransitionRef.current.skipTransition()
        } catch {
          // ignore
        }
        activeTransitionRef.current = null
      }

      const root = document.documentElement

      if (!doc.startViewTransition) {
        if (!reduced) {
          if (fallbackTimerRef.current !== null) {
            window.clearTimeout(fallbackTimerRef.current)
          }
          root.dataset.themeFallback = "true"
          fallbackTimerRef.current = window.setTimeout(() => {
            delete root.dataset.themeFallback
            fallbackTimerRef.current = null
          }, 220)
        }
        applyThemeDom(nextResolved, true)
        setThemeState(nextTheme)
        return
      }

      root.dataset.themeTransition = reduced ? "reduced" : "fade"

      const vt = doc.startViewTransition(() => {
        applyThemeDom(nextResolved, true)
        flushSync(() => {
          setThemeState(nextTheme)
        })
      })
      activeTransitionRef.current = vt

      vt.ready
        .then(() => {
          if (transitionIdRef.current !== myId) return
          root.animate(
            { opacity: [0, 1] },
            {
              duration: reduced ? 120 : 200,
              easing: reduced ? "ease" : "cubic-bezier(0.23, 1, 0.32, 1)",
              fill: "both",
              pseudoElement: "::view-transition-new(root)",
            }
          )
        })
        .catch(() => {
          // ignore if skipped or tab hidden
        })

      vt.finished
        .catch(() => {
          // ignore AbortError when interrupted by a rapid subsequent toggle
        })
        .finally(() => {
          if (transitionIdRef.current === myId) {
            delete root.dataset.themeTransition
            activeTransitionRef.current = null
          }
        })
    },
    [applyThemeDom, storageKey]
  )

  const setTheme = React.useCallback(
    (nextTheme: Theme) => {
      const nextResolved: ResolvedTheme =
        nextTheme === "system" ? getSystemTheme() : nextTheme
      if (nextResolved !== resolvedTheme) {
        runWithViewTransition(nextTheme, nextResolved)
        return
      }
      try {
        localStorage.setItem(storageKey, nextTheme)
      } catch {
        // ignore
      }
      setThemeState(nextTheme)
    },
    [resolvedTheme, runWithViewTransition, storageKey]
  )

  const toggleTheme = React.useCallback(() => {
    const next: Theme = resolvedTheme === "dark" ? "light" : "dark"
    runWithViewTransition(next, next)
  }, [resolvedTheme, runWithViewTransition])

  React.useEffect(() => {
    applyThemeDom(resolvedTheme)
  }, [resolvedTheme, applyThemeDom])

  React.useEffect(() => {
    const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY)
    const handleChange = () => setSystemTheme(getSystemTheme())
    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [])

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      if (isEditableTarget(event.target)) return
      if (event.key.toLowerCase() !== "d") return
      toggleTheme()
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [toggleTheme])

  React.useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== storageKey) return
      if (isTheme(event.newValue)) {
        setThemeState(event.newValue)
      } else {
        setThemeState(defaultTheme)
      }
    }

    window.addEventListener("storage", handleStorageChange)
    return () => window.removeEventListener("storage", handleStorageChange)
  }, [defaultTheme, storageKey])

  const value = React.useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
    }),
    [theme, resolvedTheme, setTheme, toggleTheme]
  )

  return (
    <ThemeProviderContext.Provider value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = React.useContext(ThemeProviderContext)
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }
  return context
}
