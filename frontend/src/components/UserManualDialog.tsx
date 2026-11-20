import * as React from "react"
import { createPortal } from "react-dom"
import {
  ArrowLeftRight,
  BookOpen,
  Compass,
  HelpCircle,
  Home,
  Package,
  Play,
  Printer,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react"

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
import { Separator } from "@/components/ui/separator"
import { useOnboarding } from "@/lib/onboarding"
import {
  MANUAL_SECTIONS,
  PAGE_LABELS,
  type ManualSectionDef,
  type TourPageKey,
} from "@/lib/onboarding-content"
import { cn } from "@/lib/utils"

function SectionIcon({
  iconKey,
  className,
}: {
  iconKey: ManualSectionDef["iconKey"]
  className?: string
}) {
  switch (iconKey) {
    case "rocket":
      return <Rocket className={className} />
    case "home":
      return <Home className={className} />
    case "package":
      return <Package className={className} />
    case "arrows":
      return <ArrowLeftRight className={className} />
    case "users":
      return <Users className={className} />
    case "sparkles":
      return <Sparkles className={className} />
    default:
      return <HelpCircle className={className} />
  }
}

function sectionMatchesQuery(sec: ManualSectionDef, q: string): boolean {
  if (!q) return true
  const needle = q.toLowerCase()
  const parts: string[] = [
    sec.title,
    sec.shortTitle,
    sec.summary,
    sec.adminNote ?? "",
  ]
  for (const s of sec.steps ?? []) {
    parts.push(s.title, s.detail)
  }
  for (const h of sec.highlights ?? []) {
    parts.push(h.label, h.description)
  }
  for (const sc of sec.shortcuts ?? []) {
    parts.push(sc.keys.join(" "), sc.action)
  }
  for (const f of sec.faqs ?? []) {
    parts.push(f.q, f.a)
  }
  return parts.some((p) => p.toLowerCase().includes(needle))
}

function SectionArticle({
  section,
  onStartModuleTour,
}: {
  section: ManualSectionDef
  onStartModuleTour: (page: TourPageKey) => void
}) {
  return (
    <article className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-white/60 text-foreground shadow-2xs dark:bg-white/[0.08]">
            <SectionIcon iconKey={section.iconKey} className="size-4.5" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
              {section.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {section.summary}
            </p>
          </div>
        </div>

        {section.modulePage && (
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onStartModuleTour(section.modulePage!)}
            className="shrink-0 gap-1.5 self-start"
          >
            <Play className="size-3" />
            Tour de {PAGE_LABELS[section.modulePage]}
          </Button>
        )}
      </div>

      {section.adminNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/8 px-3.5 py-3 text-xs leading-relaxed text-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{section.adminNote}</span>
        </div>
      )}

      {section.highlights && section.highlights.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Conceptos clave
          </h4>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {section.highlights.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-border/70 bg-white/45 p-3 dark:bg-white/[0.04]"
              >
                <p className="text-xs font-semibold text-foreground">
                  {item.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {section.steps && section.steps.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Guía paso a paso
          </h4>
          <div className="space-y-2">
            {section.steps.map((step, idx) => (
              <div
                key={step.title}
                className="flex items-start gap-3 rounded-xl border border-border/70 bg-white/45 p-3.5 dark:bg-white/[0.04]"
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-[11px] font-bold text-primary-foreground">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground sm:text-[13px]">
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {step.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section.shortcuts && section.shortcuts.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Atajos de teclado
          </h4>
          <div className="divide-y divide-border/70 rounded-xl border border-border/70 bg-white/45 dark:bg-white/[0.04]">
            {section.shortcuts.map((sc) => (
              <div
                key={sc.action}
                className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs"
              >
                <span className="text-foreground/90">{sc.action}</span>
                <div className="flex shrink-0 items-center gap-1">
                  {sc.keys.map((k) => (
                    <kbd
                      key={k}
                      className="rounded-md border border-border bg-background/85 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground shadow-2xs"
                    >
                      {k}
                    </kbd>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section.faqs && section.faqs.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Preguntas frecuentes
          </h4>
          <div className="space-y-2.5">
            {section.faqs.map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-border/70 bg-white/45 p-3.5 dark:bg-white/[0.04]"
              >
                <p className="text-xs font-semibold text-foreground sm:text-[13px]">
                  {item.q}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  )
}

export function UserManualDialog() {
  const {
    data,
    isAdmin,
    manualOpen,
    manualSection,
    closeManual,
    setManualSection,
    startTour,
  } = useOnboarding()

  const [query, setQuery] = React.useState("")
  const scrollAreaRef = React.useRef<HTMLDivElement>(null)

  const roleSections = React.useMemo(
    () => MANUAL_SECTIONS.filter((sec) => isAdmin || !sec.adminOnly),
    [isAdmin]
  )

  const trimmedQuery = query.trim()
  const filteredSections = React.useMemo(
    () => roleSections.filter((sec) => sectionMatchesQuery(sec, trimmedQuery)),
    [roleSections, trimmedQuery]
  )

  const activeSection = React.useMemo(() => {
    const found = filteredSections.find((s) => s.id === manualSection)
    return found ?? filteredSections[0] ?? roleSections[0]
  }, [filteredSections, manualSection, roleSections])

  const currentTourPage: TourPageKey | null =
    data.page === "home" ||
    data.page === "productos" ||
    data.page === "movimientos" ||
    (data.page === "personal" && isAdmin)
      ? data.page
      : null

  const handleSelectSection = (id: string) => {
    setManualSection(id)
    scrollAreaRef.current?.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handlePrintManual = React.useCallback(() => {
    if (typeof document === "undefined") return
    document.body.dataset.printTarget = "manual"
    let cleaned = false
    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      delete document.body.dataset.printTarget
    }
    window.addEventListener("afterprint", cleanup, { once: true })
    requestAnimationFrame(() => {
      window.print()
      window.setTimeout(cleanup, 1200)
    })
  }, [])

  const todayFormatted = React.useMemo(
    () =>
      new Intl.DateTimeFormat("es-MX", {
        dateStyle: "long",
      }).format(new Date()),
    []
  )

  return (
    <>
      <Dialog
        open={manualOpen}
        onOpenChange={(open) => {
          if (!open) {
            setQuery("")
            closeManual()
          }
        }}
      >
        <DialogContent className="flex h-[min(88dvh,760px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
          {/* Header fijo */}
          <DialogHeader className="shrink-0 space-y-3 border-b border-border/70 px-5 pt-5 pb-4 sm:px-6">
            <div className="flex flex-col gap-3 pr-8 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <DialogTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
                  <BookOpen className="size-4.5 text-primary" />
                  <span>Manual de Uso — stoNcks</span>
                </DialogTitle>
                <DialogDescription className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span>
                    Guía operativa para{" "}
                    <strong className="font-semibold text-foreground">
                      {data.usuario.nombreEmpresa || "tu organización"}
                    </strong>
                  </span>
                  <Badge variant="secondary" className="text-[10px]">
                    Rol: {data.usuario.nombreRol || "Usuario"}
                  </Badge>
                </DialogDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {currentTourPage && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => startTour(currentTourPage)}
                    className="gap-1.5"
                  >
                    <Play className="size-3" />
                    Tour de {PAGE_LABELS[currentTourPage]}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="liquidPrimary"
                  size="xs"
                  onClick={() => startTour("full")}
                  className="gap-1.5"
                >
                  <Compass className="size-3" />
                  Tour completo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handlePrintManual}
                  className="gap-1.5"
                  title="Imprimir o guardar como PDF"
                >
                  <Printer className="size-3" />
                  Imprimir / PDF
                </Button>
              </div>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar tema, módulo, atajo o pregunta frecuente…"
                className="h-9 pr-8 pl-9 text-xs sm:text-sm"
                aria-label="Buscar en el manual de uso"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </DialogHeader>

          {/* Cuerpo: índice + lectura */}
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <aside className="shrink-0 border-b border-border/70 bg-white/30 md:w-[235px] md:overflow-y-auto md:border-r md:border-b-0 dark:bg-white/[0.02]">
              <nav
                aria-label="Índice del manual"
                className="flex gap-1 overflow-x-auto p-2.5 md:flex-col md:gap-1"
              >
                {filteredSections.map((sec) => {
                  const active = !trimmedQuery && activeSection?.id === sec.id
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handleSelectSection(sec.id)}
                      className={cn(
                        "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors md:w-full",
                        active
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-white/60 hover:text-foreground dark:hover:bg-white/[0.07]"
                      )}
                    >
                      <SectionIcon
                        iconKey={sec.iconKey}
                        className="size-3.5 shrink-0"
                      />
                      <span className="truncate">{sec.shortTitle}</span>
                    </button>
                  )
                })}
              </nav>
            </aside>

            <div
              ref={scrollAreaRef}
              className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6"
            >
              {filteredSections.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <Search className="mb-2 size-7 text-muted-foreground/50" />
                  <p className="text-sm font-semibold text-foreground">
                    Sin resultados para "{trimmedQuery}"
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                    Prueba buscar términos como «SKU», «FIFO», «contra-asiento», «clave» o «atajos».
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setQuery("")}
                    className="mt-3"
                  >
                    Ver todas las secciones
                  </Button>
                </div>
              ) : trimmedQuery ? (
                <div className="space-y-8">
                  <p className="text-xs font-medium text-muted-foreground">
                    Mostrando {filteredSections.length}{" "}
                    {filteredSections.length === 1
                      ? "sección coincidente"
                      : "secciones coincidentes"}{" "}
                    para «{trimmedQuery}»:
                  </p>
                  {filteredSections.map((sec, idx) => (
                    <React.Fragment key={sec.id}>
                      {idx > 0 && <Separator />}
                      <SectionArticle
                        section={sec}
                        onStartModuleTour={(page) => startTour(page)}
                      />
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <SectionArticle
                  section={activeSection}
                  onStartModuleTour={(page) => startTour(page)}
                />
              )}
            </div>
          </div>

          <DialogFooter className="shrink-0 items-center justify-between border-t border-border/70 bg-white/25 px-5 py-3 sm:flex-row sm:px-6 dark:bg-white/[0.02]">
            <span className="text-[11px] text-muted-foreground">
              Atajo rápido: tecla{" "}
              <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px] text-foreground">
                ?
              </kbd>{" "}
              o desde la paleta{" "}
              <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px] text-foreground">
                ⌘K
              </kbd>
            </span>
            <Button type="button" variant="outline" size="sm" onClick={closeManual}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Documento completo dedicado para Impresión / Guardar como PDF */}
      {typeof document !== "undefined" &&
        createPortal(
          <div id="areaManualUso" className="hidden" aria-hidden="true">
            <div className="mx-auto max-w-[820px] space-y-6 p-6 font-sans text-zinc-900">
              <header className="border-b-2 border-zinc-900 pb-4">
                <p className="font-mono text-xs tracking-wider text-zinc-500 uppercase">
                  Documentación oficial del usuario · stoNcksWeb
                </p>
                <h1 className="mt-1 text-2xl font-bold text-zinc-950">
                  Manual de Uso — Sistema de Gestión de Inventario stoNcks
                </h1>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-zinc-600">
                  <span>
                    <strong>Empresa:</strong>{" "}
                    {data.usuario.nombreEmpresa || "stoNcks Demo"}
                  </span>
                  <span>
                    <strong>Usuario:</strong>{" "}
                    {data.usuario.nombreCompleto || "Usuario"} (
                    {data.usuario.nombreRol || "Operativo"})
                  </span>
                  <span>
                    <strong>Generado:</strong> {todayFormatted}
                  </span>
                </div>
              </header>

              {roleSections.map((sec, idx) => (
                <section
                  key={sec.id}
                  className="manual-print-section space-y-3 border-b border-zinc-200 pb-5 last:border-b-0"
                >
                  <h2 className="text-lg font-bold text-zinc-950">
                    {idx + 1}. {sec.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-zinc-700">
                    {sec.summary}
                  </p>

                  {sec.adminNote && (
                    <div className="rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs text-zinc-800">
                      <strong>Nota de permisos:</strong> {sec.adminNote}
                    </div>
                  )}

                  {sec.highlights && sec.highlights.length > 0 && (
                    <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-700">
                      {sec.highlights.map((h) => (
                        <li key={h.label}>
                          <strong>{h.label}:</strong> {h.description}
                        </li>
                      ))}
                    </ul>
                  )}

                  {sec.steps && sec.steps.length > 0 && (
                    <ol className="list-decimal space-y-1.5 pl-5 text-xs text-zinc-800">
                      {sec.steps.map((st) => (
                        <li key={st.title}>
                          <strong>{st.title}:</strong> {st.detail}
                        </li>
                      ))}
                    </ol>
                  )}

                  {sec.shortcuts && sec.shortcuts.length > 0 && (
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-zinc-300 text-left text-zinc-600">
                          <th className="py-1.5 pr-4">Atajo</th>
                          <th className="py-1.5">Acción</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sec.shortcuts.map((sc) => (
                          <tr key={sc.action} className="border-b border-zinc-200">
                            <td className="py-1.5 pr-4 font-mono font-semibold text-zinc-900">
                              {sc.keys.join(" + ")}
                            </td>
                            <td className="py-1.5 text-zinc-700">{sc.action}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {sec.faqs && sec.faqs.length > 0 && (
                    <div className="space-y-2">
                      {sec.faqs.map((faq) => (
                        <div key={faq.q} className="text-xs">
                          <p className="font-semibold text-zinc-900">{faq.q}</p>
                          <p className="text-zinc-700">{faq.a}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              ))}
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
