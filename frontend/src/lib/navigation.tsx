import * as React from "react"

import { readSsrPayload, type PageKey, type SsrPayload } from "@/lib/ssr"

const SOFT_ROUTES: Record<string, PageKey> = {
  "/inicio": "home",
  "/productos": "productos",
  "/movimientos": "movimientos",
  "/personal": "personal",
  "/login": "login",
  "/registro": "registro",
  "/verificar": "verificar",
  "/recuperarClave": "recuperarClave",
  "/cambiarClave": "cambiarClave",
}

const PREFETCH_TTL_MS = 8000

interface CachedPage {
  data: SsrPayload
  title: string
  finalUrl: string
  ts: number
}

function cleanPathname(pathname: string): string {
  const withoutMatrix = pathname.replace(/;[^/]*/g, "")
  if (withoutMatrix.length > 1 && withoutMatrix.endsWith("/")) {
    return withoutMatrix.slice(0, -1)
  }
  return withoutMatrix
}

function matchSoftRoute(pathname: string): PageKey | null {
  const clean = cleanPathname(pathname)
  for (const [suffix, key] of Object.entries(SOFT_ROUTES)) {
    if (clean === suffix || clean.endsWith(suffix)) {
      return key
    }
  }
  return null
}

function isAuthPage(p?: PageKey | null): boolean {
  return (
    p === "login" ||
    p === "registro" ||
    p === "verificar" ||
    p === "recuperarClave" ||
    p === "cambiarClave"
  )
}

function isNoCachePage(p?: PageKey | null): boolean {
  return p === "verificar" || p === "recuperarClave"
}

interface NavigationContextValue {
  data: SsrPayload | null
  navVersion: number
  isNavigating: boolean
  pendingPage: PageKey | null
  navigate: (href: string, opts?: { replace?: boolean }) => void
  prefetch: (href: string) => void
  invalidateCache: () => void
}

const NavigationContext = React.createContext<NavigationContextValue | undefined>(undefined)

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<{ data: SsrPayload | null; navVersion: number }>(() => ({
    data: readSsrPayload(),
    navVersion: 0,
  }))
  const [isNavigating, setIsNavigating] = React.useState(false)
  const [pendingPage, setPendingPage] = React.useState<PageKey | null>(null)
  const abortRef = React.useRef<AbortController | null>(null)
  const currentPageRef = React.useRef<PageKey | undefined>(state.data?.page)
  const cacheRef = React.useRef<Map<string, CachedPage>>(new Map())
  const inflightPrefetchRef = React.useRef<Map<string, Promise<CachedPage | null>>>(new Map())

  React.useEffect(() => {
    currentPageRef.current = state.data?.page
  }, [state.data?.page])

  const invalidateCache = React.useCallback(() => {
    cacheRef.current.clear()
    inflightPrefetchRef.current.clear()
  }, [])

  const fetchDocumentPayload = React.useCallback(
    async (href: string, signal?: AbortSignal): Promise<{ kind: "ok"; entry: CachedPage } | { kind: "hard"; target: string } | { kind: "aborted" }> => {
      try {
        const res = await fetch(href, {
          credentials: "same-origin",
          cache: "no-store",
          signal,
          headers: { "X-Requested-With": "stoncks-soft-nav" },
        })
        if (!res.ok) {
          return { kind: "hard", target: href }
        }
        const html = await res.text()
        if (signal?.aborted) return { kind: "aborted" }

        const doc = new DOMParser().parseFromString(html, "text/html")
        const ssrRoot = doc.getElementById("stoncks-ssr")
        if (!ssrRoot) {
          return { kind: "hard", target: res.url || href }
        }

        const nextData = readSsrPayload(doc)
        if (!nextData) {
          return { kind: "hard", target: res.url || href }
        }

        // Si una vista protegida redirigió a login por expiración de sesión, recargar limpio
        const prevPage = currentPageRef.current
        if (prevPage && !isAuthPage(prevPage) && isAuthPage(nextData.page)) {
          return { kind: "hard", target: res.url || href }
        }

        return {
          kind: "ok",
          entry: {
            data: nextData,
            title: doc.title || "",
            finalUrl: res.url || href,
            ts: Date.now(),
          },
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          return { kind: "aborted" }
        }
        return { kind: "hard", target: href }
      }
    },
    []
  )

  const prefetch = React.useCallback(
    (rawHref: string) => {
      if (typeof window === "undefined") return
      if (!document.getElementById("stoncks-ssr")) return

      let url: URL
      try {
        url = new URL(rawHref, window.location.href)
      } catch {
        return
      }
      if (url.origin !== window.location.origin) return
      const targetRoute = matchSoftRoute(url.pathname)
      if (!targetRoute || isNoCachePage(targetRoute)) return
      if (url.searchParams.has("nuevo")) return
      // No hacer prefetch entre pantallas auth y app protegidas
      if (isAuthPage(currentPageRef.current) !== isAuthPage(targetRoute)) return

      const cached = cacheRef.current.get(url.href)
      if (cached && Date.now() - cached.ts < PREFETCH_TTL_MS) return
      if (inflightPrefetchRef.current.has(url.href)) return

      const task = fetchDocumentPayload(url.href).then((res) => {
        inflightPrefetchRef.current.delete(url.href)
        if (res.kind === "ok") {
          cacheRef.current.set(url.href, res.entry)
          return res.entry
        }
        return null
      })
      inflightPrefetchRef.current.set(url.href, task)
    },
    [fetchDocumentPayload]
  )

  const commitEntry = React.useCallback(
    (entry: CachedPage, historyMode: "push" | "replace" | "none") => {
      const prevPage = currentPageRef.current
      if (historyMode === "push") {
        window.history.pushState(null, "", entry.finalUrl)
      } else if (historyMode === "replace") {
        window.history.replaceState(null, "", entry.finalUrl)
      }
      if (entry.title) {
        document.title = entry.title
      }
      if (entry.data.flashSuccess || entry.data.flashError) {
        invalidateCache()
      }
      React.startTransition(() => {
        setState((prev) => ({
          data: entry.data,
          navVersion: prev.navVersion + 1,
        }))
        setPendingPage(null)
        setIsNavigating(false)
      })
      if (prevPage && prevPage !== entry.data.page) {
        window.scrollTo({ top: 0 })
      }
    },
    [invalidateCache]
  )

  const loadUrl = React.useCallback(
    async (rawHref: string, historyMode: "push" | "replace" | "none") => {
      let url: URL
      try {
        url = new URL(rawHref, window.location.href)
      } catch {
        window.location.href = rawHref
        return
      }

      if (url.origin !== window.location.origin) {
        window.location.href = url.href
        return
      }

      const targetPage = matchSoftRoute(url.pathname)

      // Modo preview DEV sin contenedor #stoncks-ssr en el documento
      if (!document.getElementById("stoncks-ssr")) {
        if (targetPage) {
          const prevPage = currentPageRef.current
          const previewUrl = new URL(window.location.origin + window.location.pathname)
          const currentParams = new URLSearchParams(window.location.search)
          const currentRol = currentParams.get("rol")
          if (currentRol) {
            previewUrl.searchParams.set("rol", currentRol)
          }
          url.searchParams.forEach((v, k) => {
            if (k !== "page") previewUrl.searchParams.set(k, v)
          })
          previewUrl.searchParams.set("page", targetPage)
          if (historyMode === "push") {
            window.history.pushState(null, "", previewUrl.href)
          } else if (historyMode === "replace") {
            window.history.replaceState(null, "", previewUrl.href)
          }
          React.startTransition(() => {
            setState((prev) => ({
              data: readSsrPayload(document),
              navVersion: prev.navVersion + 1,
            }))
            setPendingPage(null)
            setIsNavigating(false)
          })
          if (prevPage && prevPage !== targetPage) {
            window.scrollTo({ top: 0 })
          }
          return
        }
      }

      // Actualizar estado visual de inmediato para que LiquidNavbar dispare la gota al instante
      if (targetPage) {
        setPendingPage(targetPage)
      }

      const skipCache = url.searchParams.has("nuevo") || isNoCachePage(targetPage)
      const cached = skipCache ? undefined : cacheRef.current.get(url.href)
      if (cached && Date.now() - cached.ts < PREFETCH_TTL_MS) {
        commitEntry(cached, historyMode)
        return
      }

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setIsNavigating(true)

      const pendingPrefetch = skipCache
        ? undefined
        : inflightPrefetchRef.current.get(url.href)
      if (pendingPrefetch) {
        const entry = await pendingPrefetch
        if (controller.signal.aborted) return
        if (entry) {
          commitEntry(entry, historyMode)
          return
        }
      }

      const res = await fetchDocumentPayload(url.href, controller.signal)
      if (res.kind === "aborted") return
      if (res.kind === "hard") {
        setPendingPage(null)
        setIsNavigating(false)
        window.location.href = res.target
        return
      }

      if (!skipCache) {
        cacheRef.current.set(url.href, res.entry)
      }
      commitEntry(res.entry, historyMode)
    },
    [commitEntry, fetchDocumentPayload]
  )

  const navigate = React.useCallback(
    (href: string, opts?: { replace?: boolean }) => {
      void loadUrl(href, opts?.replace ? "replace" : "push")
    },
    [loadUrl]
  )

  React.useEffect(() => {
    const onPopState = () => {
      void loadUrl(window.location.href, "none")
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [loadUrl])

  // Prefetch al pasar el cursor / enfocar enlaces internos
  React.useEffect(() => {
    const onPointerOver = (e: Event) => {
      const target = e.target as Element | null
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.hasAttribute("download") || anchor.hasAttribute("data-hard-nav")) return
      const rawHref = anchor.getAttribute("href")
      if (!rawHref || rawHref.startsWith("#")) return
      prefetch(anchor.href)
    }

    document.addEventListener("pointerover", onPointerOver, { passive: true })
    document.addEventListener("focusin", onPointerOver)
    return () => {
      document.removeEventListener("pointerover", onPointerOver)
      document.removeEventListener("focusin", onPointerOver)
    }
  }, [prefetch])

  // Delegación global para enlaces internos SSR y formularios GET sin recarga completa
  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented) return
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const target = e.target as Element | null
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.target && anchor.target !== "_self") return
      if (anchor.hasAttribute("download") || anchor.hasAttribute("data-hard-nav")) return

      const rawHref = anchor.getAttribute("href")
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return
      }

      let url: URL
      try {
        url = new URL(anchor.href, window.location.href)
      } catch {
        return
      }

      if (url.origin !== window.location.origin) return
      if (!matchSoftRoute(url.pathname)) return

      e.preventDefault()
      navigate(url.href)
    }

    const onSubmit = (e: SubmitEvent) => {
      if (e.defaultPrevented) return
      const form = e.target as HTMLFormElement | null
      if (!form || form.tagName !== "FORM") return
      if (form.hasAttribute("data-hard-nav")) return

      const method = (form.getAttribute("method") || "get").toLowerCase()
      if (method !== "get") {
        // Invalidar caché e inflight prefetch si se envía una mutación POST
        invalidateCache()
        return
      }

      const rawAction = form.getAttribute("action") || window.location.href
      let url: URL
      try {
        url = new URL(rawAction, window.location.href)
      } catch {
        return
      }

      if (url.origin !== window.location.origin) return
      if (!matchSoftRoute(url.pathname)) return

      e.preventDefault()
      const fd = new FormData(form)
      const params = new URLSearchParams()
      fd.forEach((value, key) => {
        if (typeof value === "string") {
          params.append(key, value)
        }
      })
      url.search = params.toString()
      cacheRef.current.delete(url.href)
      navigate(url.href)
    }

    document.addEventListener("click", onClick)
    document.addEventListener("submit", onSubmit)
    return () => {
      document.removeEventListener("click", onClick)
      document.removeEventListener("submit", onSubmit)
    }
  }, [navigate, invalidateCache])

  const value = React.useMemo<NavigationContextValue>(
    () => ({
      data: state.data,
      navVersion: state.navVersion,
      isNavigating,
      pendingPage,
      navigate,
      prefetch,
      invalidateCache,
    }),
    [state.data, state.navVersion, isNavigating, pendingPage, navigate, prefetch, invalidateCache]
  )

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>
}

export function useNavigation() {
  const ctx = React.useContext(NavigationContext)
  if (!ctx) {
    throw new Error("useNavigation must be used within NavigationProvider")
  }
  return ctx
}
