import * as React from "react"
import { motion } from "motion/react"
import {
  Building2,
  CircleHelp,
  KeyRound,
  LogIn,
  ShieldCheck,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AUTH_HELP_ITEMS,
  type AuthHelpIconKey,
  type AuthHelpItem,
} from "@/lib/onboarding-content"
import type { PageKey } from "@/lib/ssr"

function getDefaultTabForPage(activePage: PageKey): AuthHelpItem["id"] {
  const match = AUTH_HELP_ITEMS.find((item) => item.pages.includes(activePage))
  return match?.id ?? AUTH_HELP_ITEMS[0].id
}

function TopicIcon({
  iconKey,
  className,
}: {
  iconKey: AuthHelpIconKey
  className?: string
}) {
  switch (iconKey) {
    case "login":
      return <LogIn className={className} />
    case "building":
      return <Building2 className={className} />
    case "shield":
      return <ShieldCheck className={className} />
    case "key":
      return <KeyRound className={className} />
  }
}

export function AuthHelpDialog({
  open,
  onOpenChange,
  activePage,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  activePage: PageKey
}) {
  const defaultTab = getDefaultTabForPage(activePage)
  const [selectedId, setSelectedId] =
    React.useState<AuthHelpItem["id"]>(defaultTab)
  const [prevOpen, setPrevOpen] = React.useState(open)
  const [prevActivePage, setPrevActivePage] = React.useState(activePage)

  if (open !== prevOpen || activePage !== prevActivePage) {
    setPrevOpen(open)
    setPrevActivePage(activePage)
    if (open) {
      setSelectedId(defaultTab)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[490px]">
        <DialogHeader className="px-6 pt-5 pr-12 pb-4 text-left">
          <DialogTitle className="flex items-center gap-2.5 text-base font-bold tracking-tight sm:text-lg">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CircleHelp className="size-4" />
            </span>
            <span>¿Cómo empezar en stoNcks?</span>
          </DialogTitle>
          <DialogDescription className="text-[13px]">
            Elige lo que necesitas hacer ahora.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={selectedId}
          onValueChange={(val) => setSelectedId(val as AuthHelpItem["id"])}
          className="gap-0"
        >
          <div className="px-6 pb-4">
            <TabsList className="grid h-auto w-full grid-cols-4 rounded-2xl p-1">
              {AUTH_HELP_ITEMS.map((item) => (
                <TabsTrigger
                  key={item.id}
                  value={item.id}
                  className="min-w-0 flex-col gap-1 rounded-xl px-1.5 py-2 text-[11px] sm:flex-row sm:gap-1.5 sm:py-1.5 sm:text-xs"
                >
                  <TopicIcon iconKey={item.iconKey} className="size-3.5 shrink-0" />
                  <span className="truncate">{item.tabLabel}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="px-6 pt-1 pb-5">
            {AUTH_HELP_ITEMS.map((item) => (
              <TabsContent key={item.id} value={item.id} className="mt-0">
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                >
                  <h3 className="text-[15px] font-semibold tracking-tight text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                    {item.subtitle}
                  </p>

                  <ol className="mt-4 space-y-3.5">
                    {item.steps.map((step, idx) => (
                      <li key={step.lead} className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-foreground">
                            {step.lead}
                          </p>
                          <p className="mt-0.5 text-[13px] leading-[1.55] text-muted-foreground">
                            {step.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3.5">
                    {item.quickFacts.map((fact) => (
                      <span
                        key={fact.label}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1 text-xs text-muted-foreground"
                      >
                        <span>{fact.label}:</span>
                        <strong className="font-mono font-medium text-foreground">
                          {fact.value}
                        </strong>
                      </span>
                    ))}
                  </div>
                </motion.div>
              </TabsContent>
            ))}
          </div>
        </Tabs>

        <DialogFooter className="border-t border-border/60 bg-muted/20 px-6 py-3.5">
          <Button
            type="button"
            variant="liquidPrimary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
