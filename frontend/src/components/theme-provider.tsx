import * as React from "react"
import { flushSync } from "react-dom"

export type Theme = "dark" | "light" | "system"
export type ResolvedTheme = "dark" | "light"

type ThemeOrigin =
  | { clientX: number; clientY: number }
  | React.MouseEvent
  | undefined

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
  disableTransitionOnChange?: boolean
}

type ThemeProviderState = {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme, origin?: ThemeOrigin) => void
  toggleTheme: (origin?: ThemeOrigin) => void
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
    (nextTheme: Theme, nextResolved: ResolvedTheme, origin?: ThemeOrigin) => {
      try {
        localStorage.setItem(storageKey, nextTheme)
      } catch {
        // ignore
      }

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => {
          ready: Promise<void>
          finished: Promise<void>
        }
      }

      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches

      if (!doc.startViewTransition || reduced) {
        setThemeState(nextTheme)
        return
      }

      const hasCoords =
        origin &&
        typeof origin.clientX === "number" &&
        typeof origin.clientY === "number" &&
        (origin.clientX !== 0 || origin.clientY !== 0)
      const x = hasCoords ? origin.clientX : window.innerWidth / 2
      const y = hasCoords ? origin.clientY : window.innerHeight / 2
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      )

      const root = document.documentElement
      root.dataset.themeTransition = "true"

      const vt = doc.startViewTransition(() => {
        flushSync(() => {
          setThemeState(nextTheme)
        })
        applyThemeDom(nextResolved, true)
      })

      vt.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 360,
              easing: "cubic-bezier(0.23, 1, 0.32, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          )
        })
        .catch(() => {
          // ignore if skipped
        })

      vt.finished.finally(() => {
        delete root.dataset.themeTransition
      })
    },
    [applyThemeDom, storageKey]
  )

  const setTheme = React.useCallback(
    (nextTheme: Theme, origin?: ThemeOrigin) => {
      const nextResolved: ResolvedTheme =
        nextTheme === "system" ? getSystemTheme() : nextTheme
      if (nextResolved !== resolvedTheme && origin !== undefined) {
        runWithViewTransition(nextTheme, nextResolved, origin)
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

  const toggleTheme = React.useCallback(
    (origin?: ThemeOrigin) => {
      const next: Theme = resolvedTheme === "dark" ? "light" : "dark"
      runWithViewTransition(next, next, origin)
    },
    [resolvedTheme, runWithViewTransition]
  )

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
