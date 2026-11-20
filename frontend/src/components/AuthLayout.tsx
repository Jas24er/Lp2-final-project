import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import gsap from "gsap"
import { AnimatePresence, motion } from "motion/react"
import { CircleHelp, Moon, Sun } from "lucide-react"

import { AuthHelpDialog } from "@/components/AuthHelpDialog"
import { StoncksLogo } from "@/components/StoncksLogo"
import { useTheme } from "@/components/theme-provider"
import { LiquidNavbar, NimbusIcons } from "@/components/ui/liquid-navbar"
import { useNavigation } from "@/lib/navigation"
import type { PageKey, SsrPayload } from "@/lib/ssr"
import { cn } from "@/lib/utils"

interface AuthLayoutProps {
  ctx: string
  heading: string
  subheading: string
  children: ReactNode
}

interface PersistentAuthContextValue {
  setMeta: (heading: string, subheading: string) => void
}

const PersistentAuthContext = createContext<PersistentAuthContextValue | null>(null)

function AuthTabsBar({
  ctx,
  activePage,
}: {
  ctx: string
  activePage: PageKey
}) {
  const { resolvedTheme } = useTheme()
  const { navigate } = useNavigation()

  if (activePage !== "login" && activePage !== "registro") {
    return null
  }

  return (
    <div className="mb-5 flex justify-center">
      <LiquidNavbar
        items={[
          {
            label: "Iniciar sesión",
            href: `${ctx}/login`,
            icon: NimbusIcons.user,
            fx: "pop",
          },
          {
            label: "Registro",
            href: `${ctx}/registro`,
            icon: NimbusIcons.home,
            fx: "glow",
          },
        ]}
        active={activePage === "registro" ? 1 : 0}
        tone={resolvedTheme}
        size="sm"
        compact={false}
        responsiveCompact={false}
        ariaLabel="Opciones de acceso"
        onNavigate={(item, _idx, e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
          if (!item.href) return
          e.preventDefault()
          navigate(item.href)
        }}
      />
    </div>
  )
}

function AuthShellFrame({
  ctx,
  heading,
  subheading,
  activePage,
  contentKey,
  isNavigating,
  showTabs,
  children,
}: {
  ctx: string
  heading: string
  subheading: string
  activePage: PageKey
  contentKey?: PageKey
  isNavigating?: boolean
  showTabs?: boolean
  children: ReactNode
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const { resolvedTheme, toggleTheme } = useTheme()
  const [helpOpen, setHelpOpen] = useState(false)

  useEffect(() => {
    const context = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add(
        {
          reduce: "(prefers-reduced-motion: reduce)",
          normal: "(prefers-reduced-motion: no-preference)",
        },
        (m) => {
          const reduce = m.conditions?.reduce
          if (reduce) {
            gsap.fromTo(
              ".auth-form-anim",
              { opacity: 0 },
              { opacity: 1, duration: 0.18, clearProps: "opacity" }
            )
            return
          }
          gsap.from(".auth-form-anim", {
            y: 10,
            opacity: 0,
            duration: 0.34,
            ease: "power3.out",
            clearProps: "transform,opacity",
          })
        }
      )
    }, rootRef)

    return () => context.revert()
  }, [])

  return (
    <main
      ref={rootRef}
      className="liquid-canvas-bg flex min-h-dvh flex-col items-center justify-center px-4 py-10 sm:px-8"
    >
      <motion.div
        layout
        transition={{ type: "spring", duration: 0.35, bounce: 0 }}
        className="liquid-glass-card auth-form-anim mx-auto w-full max-w-[440px] overflow-hidden rounded-3xl border p-6 sm:p-8"
      >
        <motion.div layout="position" className="mb-7 flex items-center justify-between gap-3">
          <StoncksLogo ctx={ctx} size="md" />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="¿Cómo empezar en stoNcks?"
              title="Guía rápida de inicio y acceso"
              className="liquid-glass-pill inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              <CircleHelp className="size-3.5" />
              <span className="hidden sm:inline">¿Cómo empezar?</span>
              <span className="sm:hidden">Ayuda</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === "dark"
                  ? "Cambiar a modo claro"
                  : "Cambiar a modo oscuro"
              }
              title="Cambiar tema (tecla D)"
              className="liquid-glass-pill inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="size-3.5 text-amber-400" />
              ) : (
                <Moon className="size-3.5" />
              )}
              <span>{resolvedTheme === "dark" ? "Claro" : "Oscuro"}</span>
            </button>
          </div>
        </motion.div>

        <AuthHelpDialog
          open={helpOpen}
          onOpenChange={setHelpOpen}
          activePage={activePage}
        />

        <motion.div layout="position" className="mb-6">
          <h1 className="text-[26px] font-bold tracking-[-0.02em] text-foreground">
            {heading}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {subheading}
          </p>
        </motion.div>

        {showTabs && (
          <motion.div layout="position">
            <AuthTabsBar ctx={ctx} activePage={activePage} />
          </motion.div>
        )}

        <div
          className={cn(
            "transition-opacity duration-150 ease-[var(--ease-out)]",
            isNavigating ? "opacity-60" : "opacity-100"
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={contentKey ?? activePage}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </main>
  )
}

export function PersistentAuthShell({
  data,
  children,
}: {
  data: SsrPayload
  children: ReactNode
}) {
  const { pendingPage, isNavigating } = useNavigation()
  const [meta, setMetaState] = useState({
    heading: "Acceso al sistema",
    subheading: "Ingresa tu usuario o correo para abrir tu espacio de trabajo.",
  })

  const setMeta = useCallback((heading: string, subheading: string) => {
    setMetaState((prev) =>
      prev.heading === heading && prev.subheading === subheading
        ? prev
        : { heading, subheading }
    )
  }, [])

  const ctxValue = useMemo<PersistentAuthContextValue>(
    () => ({ setMeta }),
    [setMeta]
  )

  const activePage = pendingPage ?? data.page

  return (
    <PersistentAuthContext.Provider value={ctxValue}>
      <AuthShellFrame
        ctx={data.ctx}
        heading={meta.heading}
        subheading={meta.subheading}
        activePage={activePage}
        contentKey={data.page}
        isNavigating={isNavigating}
        showTabs
      >
        {children}
      </AuthShellFrame>
    </PersistentAuthContext.Provider>
  )
}

export function AuthLayout({
  ctx,
  heading,
  subheading,
  children,
}: AuthLayoutProps) {
  const persistent = useContext(PersistentAuthContext)

  useLayoutEffect(() => {
    persistent?.setMeta(heading, subheading)
  }, [persistent, heading, subheading])

  if (persistent) {
    return <>{children}</>
  }

  return (
    <AuthShellFrame
      ctx={ctx}
      heading={heading}
      subheading={subheading}
      activePage="login"
    >
      {children}
    </AuthShellFrame>
  )
}
