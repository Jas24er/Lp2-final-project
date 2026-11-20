import * as React from "react"
import { createPortal } from "react-dom"
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  ChevronDown,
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
import { defaultManualSectionForPage, useOnboarding } from "@/lib/onboarding"
import {
  MANUAL_SECTIONS,
  type ManualSectionDef,
  type TourPageKey,
} from "@/lib/onboarding-content"
import { cn } from "@/lib/utils"

interface SearchHit {
  id: string
  sectionId: string
  sectionTitle: string
  kind: "Módulo" | "Nota" | "Resumen" | "Paso" | "Atajo" | "Pregunta"
  title: string
  snippet: string
  keys?: string[]
  faqIndex?: number
}

const QUICK_SEARCH_TERMS = ["producto", "anular", "atajos", "clave"]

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

function collectSearchHits(
  sections: ManualSectionDef[],
  query: string
): SearchHit[] {
  const needle = query.toLowerCase()
  const hits: SearchHit[] = []

  for (const sec of sections) {
    if (
      sec.title.toLowerCase().includes(needle) ||
      sec.shortTitle.toLowerCase().includes(needle) ||
      sec.summary.toLowerCase().includes(needle)
    ) {
      hits.push({
        id: `${sec.id}-module`,
        sectionId: sec.id,
        sectionTitle: sec.shortTitle,
        kind: "Módulo",
        title: sec.title,
        snippet: sec.summary,
      })
    }

    if (sec.adminNote && sec.adminNote.toLowerCase().includes(needle)) {
      hits.push({
        id: `${sec.id}-note`,
        sectionId: sec.id,
        sectionTitle: sec.shortTitle,
        kind: "Nota",
        title: "Permisos y alcance",
        snippet: sec.adminNote,
      })
    }

    for (const h of sec.highlights ?? []) {
      if (
        h.label.toLowerCase().includes(needle) ||
        h.description.toLowerCase().includes(needle)
      ) {
        hits.push({
          id: `${sec.id}-hl-${h.label}`,
          sectionId: sec.id,
          sectionTitle: sec.shortTitle,
          kind: "Resumen",
          title: h.label,
          snippet: h.description,
        })
      }
    }

    for (const step of sec.steps ?? []) {
      if (
        step.title.toLowerCase().includes(needle) ||
        step.detail.toLowerCase().includes(needle)
      ) {
        hits.push({
          id: `${sec.id}-step-${step.title}`,
          sectionId: sec.id,
          sectionTitle: sec.shortTitle,
          kind: "Paso",
          title: step.title,
          snippet: step.detail,
        })
      }
    }

    for (const sc of sec.shortcuts ?? []) {
      if (
        sc.action.toLowerCase().includes(needle) ||
        sc.keys.join(" ").toLowerCase().includes(needle)
      ) {
        hits.push({
          id: `${sec.id}-sc-${sc.action}`,
          sectionId: sec.id,
          sectionTitle: sec.shortTitle,
          kind: "Atajo",
          title: sc.action,
          snippet: "",
          keys: sc.keys,
        })
      }
    }

    (sec.faqs ?? []).forEach((faq, idx) => {
      if (
        faq.q.toLowerCase().includes(needle) ||
        faq.a.toLowerCase().includes(needle)
      ) {
        hits.push({
          id: `${sec.id}-faq-${idx}`,
          sectionId: sec.id,
          sectionTitle: sec.shortTitle,
          kind: "Pregunta",
          title: faq.q,
          snippet: faq.a,
          faqIndex: idx,
        })
      }
    })
  }

  return hits.slice(0, 18)
}

function SectionArticle({
  section,
  isCurrentModule,
  openFaqIdx,
  onToggleFaq,
  onStartModuleTour,
  prevSection,
  nextSection,
  onSelectSection,
}: {
  section: ManualSectionDef
  isCurrentModule: boolean
  openFaqIdx: number | null
  onToggleFaq: (idx: number) => void
  onStartModuleTour: (page: TourPageKey) => void
  prevSection: ManualSectionDef | null
  nextSection: ManualSectionDef | null
  onSelectSection: (id: string) => void
}) {
  const steps = section.steps ?? []

  return (
    <article className="mx-auto max-w-[62ch] space-y-6">
      <header className="border-b border-border/60 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                {section.title}
              </h3>
              {isCurrentModule && (
                <Badge
                  variant="secondary"
                  className="text-[11px] font-medium text-primary"
                >
                  Estás aquí
                </Badge>
              )}
            </div>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              {section.summary}
            </p>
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
              Ver tour
            </Button>
          )}
        </div>
      </header>

      {section.adminNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3.5 py-2.5 text-[13px] leading-relaxed text-foreground/90">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{section.adminNote}</span>
        </div>
      )}

      {section.highlights && section.highlights.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            En resumen
          </h4>
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            {section.highlights.map((item) => (
              <div key={item.label} className="min-w-0">
                <p className="flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
                  <span
                    className="size-1.5 shrink-0 rounded-full bg-primary/65"
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </p>
                <p className="mt-0.5 pl-3.5 text-[13px] leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {steps.length > 0 && (
        <section className="space-y-3.5">
          <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {section.id === "primeros-pasos" ? "Orden recomendado" : "Cómo hacerlo"}
          </h4>
          <ol className="space-y-0">
            {steps.map((step, idx) => (
              <li key={step.title} className="flex gap-3.5">
                <div className="flex flex-col items-center">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                    {idx + 1}
                  </span>
                  {idx < steps.length - 1 && (
                    <span
                      className="my-1.5 w-px flex-1 bg-border/60"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div
                  className={cn(
                    "min-w-0 flex-1",
                    idx < steps.length - 1 ? "pb-5" : "pb-0"
                  )}
                >
                  <p className="text-sm leading-snug font-semibold text-foreground">
                    {step.title}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {section.shortcuts && section.shortcuts.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Atajos de teclado
          </h4>
          <div className="divide-y divide-border/50 border-y border-border/50">
            {section.shortcuts.map((sc) => (
              <div
                key={sc.action}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <span className="text-[13.5px] text-foreground/90">
                  {sc.action}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {sc.keys.map((k) => (
                    <kbd
                      key={k}
                      className="min-w-[26px] rounded-md border border-border/80 bg-muted/50 px-1.5 py-0.5 text-center font-mono text-[11px] font-semibold text-foreground shadow-[0_1px_0_var(--border)]"
                    >
                      {k}
                    </kbd>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {section.faqs && section.faqs.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Preguntas frecuentes
          </h4>
          <div className="divide-y divide-border/60 border-y border-border/60">
            {section.faqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx
              const btnId = `${section.id}-faq-btn-${idx}`
              const panelId = `${section.id}-faq-panel-${idx}`
              return (
                <div key={item.q}>
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => onToggleFaq(idx)}
                    className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-sm font-medium text-foreground transition-colors duration-150 ease-[var(--ease-out)] hover:text-primary"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-[var(--ease-out)]",
                        isOpen && "rotate-180 text-foreground"
                      )}
                    />
                  </button>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-200 ease-[var(--ease-out)]",
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="pr-6 pb-4 text-[13.5px] leading-6 text-muted-foreground">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {(prevSection || nextSection) && (
        <nav
          aria-label="Navegación entre secciones"
          className="mt-8 flex items-center justify-between gap-3 border-t border-border/60 pt-4"
        >
          {prevSection ? (
            <button
              type="button"
              onClick={() => onSelectSection(prevSection.id)}
              className="group inline-flex min-w-0 items-center gap-2 text-left text-xs font-medium text-muted-foreground transition-colors duration-150 ease-[var(--ease-out)] hover:text-foreground"
            >
              <ArrowLeft className="size-3.5 shrink-0 transition-transform duration-150 ease-[var(--ease-out)] group-hover:-translate-x-0.5" />
              <span className="truncate">{prevSection.shortTitle}</span>
            </button>
          ) : (
            <span />
          )}

          {nextSection && (
            <button
              type="button"
              onClick={() => onSelectSection(nextSection.id)}
              className="group ml-auto inline-flex min-w-0 items-center gap-2 text-right text-xs font-medium text-muted-foreground transition-colors duration-150 ease-[var(--ease-out)] hover:text-foreground"
            >
              <span className="truncate">{nextSection.shortTitle}</span>
              <ArrowRight className="size-3.5 shrink-0 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
            </button>
          )}
        </nav>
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

  const currentPageSectionId = React.useMemo(
    () => defaultManualSectionForPage(data.page, isAdmin),
    [data.page, isAdmin]
  )

  const activeSection = React.useMemo(() => {
    const found = roleSections.find((s) => s.id === manualSection)
    return found ?? roleSections[0]
  }, [roleSections, manualSection])

  const activeIndex = roleSections.findIndex((s) => s.id === activeSection?.id)
  const prevSection = activeIndex > 0 ? roleSections[activeIndex - 1] : null
  const nextSection =
    activeIndex >= 0 && activeIndex < roleSections.length - 1
      ? roleSections[activeIndex + 1]
      : null

  const [faqState, setFaqState] = React.useState<{
    sectionId: string
    index: number | null
  }>({ sectionId: activeSection.id, index: 0 })

  const effectiveOpenFaqIdx =
    faqState.sectionId === activeSection.id ? faqState.index : 0

  const trimmedQuery = query.trim()
  const searchHits = React.useMemo(
    () => (trimmedQuery ? collectSearchHits(roleSections, trimmedQuery) : []),
    [roleSections, trimmedQuery]
  )

  const handleSelectSection = (id: string, faqIndex?: number) => {
    setQuery("")
    setManualSection(id)
    setFaqState({ sectionId: id, index: faqIndex ?? 0 })
    requestAnimationFrame(() => {
      scrollAreaRef.current?.scrollTo({ top: 0, behavior: "smooth" })
    })
  }

  const handleToggleFaq = (idx: number) => {
    const current = faqState.sectionId === activeSection.id ? faqState.index : 0
    setFaqState({
      sectionId: activeSection.id,
      index: current === idx ? null : idx,
    })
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
          {/* Header limpio */}
          <DialogHeader className="shrink-0 space-y-3 border-b border-border/60 px-5 pt-5 pb-4 sm:px-6">
            <div className="flex items-center justify-between gap-3 pr-8">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <BookOpen className="size-4" />
                </span>
                <div className="min-w-0">
                  <DialogTitle className="text-base font-bold tracking-tight sm:text-lg">
                    Manual de uso
                  </DialogTitle>
                  <DialogDescription className="mt-0.5 truncate text-xs text-muted-foreground">
                    {data.usuario.nombreEmpresa || "Tu organización"} ·{" "}
                    {data.usuario.nombreRol || "Usuario"}
                  </DialogDescription>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handlePrintManual}
                className="shrink-0 gap-1.5"
                title="Imprimir o guardar como PDF"
              >
                <Printer className="size-3" />
                <span>
                  <span className="hidden sm:inline">Imprimir / </span>PDF
                </span>
              </Button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar tema, botón o atajo…"
                className="h-9 rounded-xl pr-8 pl-9 text-[13px]"
                aria-label="Buscar en el manual de uso"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </DialogHeader>

          {/* Cuerpo: índice lateral + lectura */}
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <aside className="flex shrink-0 flex-col border-b border-border/60 bg-muted/30 md:w-[216px] md:border-r md:border-b-0 dark:bg-white/[0.02]">
              <nav
                aria-label="Índice del manual"
                className="flex gap-1 overflow-x-auto p-2 md:flex-1 md:flex-col md:overflow-y-auto md:p-2.5"
              >
                {roleSections.map((sec) => {
                  const active = !trimmedQuery && activeSection?.id === sec.id
                  const isCurrent = sec.id === currentPageSectionId
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handleSelectSection(sec.id)}
                      className={cn(
                        "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-[background-color,color,box-shadow] duration-150 ease-[var(--ease-out)] md:w-full",
                        active
                          ? "bg-white/85 font-semibold text-foreground shadow-2xs ring-1 ring-border/70 dark:bg-white/[0.11] dark:ring-white/15"
                          : "text-muted-foreground hover:bg-white/55 hover:text-foreground dark:hover:bg-white/[0.06]"
                      )}
                    >
                      <SectionIcon
                        iconKey={sec.iconKey}
                        className="size-3.5 shrink-0"
                      />
                      <span className="truncate">{sec.shortTitle}</span>
                      {isCurrent && (
                        <>
                          <span
                            className="ml-auto hidden size-1.5 shrink-0 rounded-full bg-primary md:inline-block"
                            title="Estás en este módulo"
                            aria-hidden="true"
                          />
                          <span className="sr-only"> (módulo actual)</span>
                        </>
                      )}
                    </button>
                  )
                })}
              </nav>

              <div className="hidden border-t border-border/60 p-2.5 md:block">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => startTour("full")}
                  className="w-full justify-start gap-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Compass className="size-3.5" />
                  Guía interactiva
                </Button>
              </div>
            </aside>

            <div
              ref={scrollAreaRef}
              className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6"
            >
              {trimmedQuery ? (
                searchHits.length === 0 ? (
                  <div className="mx-auto flex max-w-sm flex-col items-center justify-center py-12 text-center">
                    <Search className="mb-2.5 size-7 text-muted-foreground/50" />
                    <p className="text-sm font-semibold text-foreground">
                      Sin resultados para «{trimmedQuery}»
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                      Prueba con una palabra clave del módulo o elige una sugerencia:
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {QUICK_SEARCH_TERMS.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="rounded-lg border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => setQuery("")}
                      className="mt-5"
                    >
                      Ver todas las secciones
                    </Button>
                  </div>
                ) : (
                  <div className="mx-auto max-w-[62ch] space-y-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      {searchHits.length}{" "}
                      {searchHits.length === 1
                        ? "resultado encontrado"
                        : "resultados encontrados"}{" "}
                      para «{trimmedQuery}»
                    </p>
                    <div className="divide-y divide-border/50 border-y border-border/50">
                      {searchHits.map((hit) => (
                        <button
                          key={hit.id}
                          type="button"
                          onClick={() =>
                            handleSelectSection(hit.sectionId, hit.faqIndex)
                          }
                          className="group flex w-full items-start justify-between gap-4 py-3 text-left transition-colors duration-150 hover:bg-muted/25"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-muted-foreground">
                              {hit.sectionTitle} · {hit.kind}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-foreground group-hover:text-primary">
                              {hit.title}
                            </p>
                            {hit.keys ? (
                              <div className="mt-1.5 flex items-center gap-1">
                                {hit.keys.map((k) => (
                                  <kbd
                                    key={k}
                                    className="min-w-[24px] rounded-md border border-border/80 bg-muted/50 px-1.5 py-0.5 text-center font-mono text-[11px] font-semibold text-foreground"
                                  >
                                    {k}
                                  </kbd>
                                ))}
                              </div>
                            ) : (
                              hit.snippet && (
                                <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                                  {hit.snippet}
                                </p>
                              )
                            )}
                          </div>
                          <ArrowRight className="mt-2 size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:text-foreground" />
                        </button>
                      ))}
                    </div>
                  </div>
                )
              ) : (
                <SectionArticle
                  section={activeSection}
                  isCurrentModule={activeSection.id === currentPageSectionId}
                  openFaqIdx={effectiveOpenFaqIdx}
                  onToggleFaq={handleToggleFaq}
                  onStartModuleTour={(page) => startTour(page)}
                  prevSection={prevSection}
                  nextSection={nextSection}
                  onSelectSection={(id) => handleSelectSection(id)}
                />
              )}
            </div>
          </div>

          <DialogFooter className="shrink-0 flex-row items-center justify-between border-t border-border/60 bg-muted/20 px-5 py-3 sm:px-6">
            <span className="hidden text-xs text-muted-foreground md:inline">
              Pulsa{" "}
              <kbd className="rounded border border-border bg-background px-1 font-mono text-[11px] text-foreground">
                ?
              </kbd>{" "}
              para abrir ·{" "}
              <kbd className="rounded border border-border bg-background px-1 font-mono text-[11px] text-foreground">
                Esc
              </kbd>{" "}
              para cerrar
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => startTour("full")}
              className="gap-1.5 text-muted-foreground md:hidden"
            >
              <Compass className="size-3.5" />
              Guía interactiva
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={closeManual}
            >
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
