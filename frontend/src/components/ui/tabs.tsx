import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { LayoutGroup, motion } from "motion/react"
import { Tabs as TabsPrimitive } from "radix-ui"

const TabsValueContext = React.createContext<string | undefined>(undefined)
const TabsListMotionContext = React.createContext<{
  listId: string
  variant: "default" | "line"
}>({ listId: "tabs-default", variant: "default" })

function Tabs({
  className,
  orientation = "horizontal",
  value,
  defaultValue,
  onValueChange,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue)
  const activeValue = value !== undefined ? value : uncontrolledValue

  const handleValueChange = React.useCallback(
    (next: string) => {
      if (value === undefined) {
        setUncontrolledValue(next)
      }
      onValueChange?.(next)
    },
    [onValueChange, value]
  )

  return (
    <TabsValueContext.Provider value={activeValue}>
      <TabsPrimitive.Root
        data-slot="tabs"
        data-orientation={orientation}
        orientation={orientation}
        value={value}
        defaultValue={defaultValue}
        onValueChange={handleValueChange}
        className={cn(
          "group/tabs flex gap-2 data-[orientation=horizontal]:flex-col",
          className
        )}
        {...props}
      />
    </TabsValueContext.Provider>
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center justify-center rounded-full p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-9 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "border border-border bg-white/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]",
        line: "gap-1 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  const listId = React.useId()
  const resolvedVariant = variant ?? "default"

  return (
    <TabsListMotionContext.Provider value={{ listId, variant: resolvedVariant }}>
      <LayoutGroup id={`tabs-${listId}`}>
        <TabsPrimitive.List
          data-slot="tabs-list"
          data-variant={resolvedVariant}
          className={cn(tabsListVariants({ variant: resolvedVariant }), className)}
          {...props}
        >
          {children}
        </TabsPrimitive.List>
      </LayoutGroup>
    </TabsListMotionContext.Provider>
  )
}

function TabsTrigger({
  className,
  children,
  value,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const activeValue = React.useContext(TabsValueContext)
  const { listId, variant } = React.useContext(TabsListMotionContext)
  const isActive = activeValue !== undefined && value === activeValue

  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      value={value}
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-full border border-transparent px-3 py-1 text-sm font-medium whitespace-nowrap text-foreground/65 transition-[color,opacity] duration-150 ease-[var(--ease-out)] group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground dark:text-muted-foreground dark:hover:text-foreground dark:data-[state=active]:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {isActive && variant === "default" && (
        <motion.span
          layoutId={`tabs-pill-${listId}`}
          aria-hidden="true"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="pointer-events-none absolute inset-0 rounded-full border border-transparent bg-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-4px_rgba(15,35,75,0.2)] dark:border-white/20 dark:bg-white/[0.14] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_-4px_rgba(0,0,0,0.5)]"
        />
      )}
      {isActive && variant === "line" && (
        <motion.span
          layoutId={`tabs-line-${listId}`}
          aria-hidden="true"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="pointer-events-none absolute inset-x-0 bottom-[-5px] h-0.5 rounded-full bg-foreground group-data-[orientation=vertical]/tabs:inset-x-auto group-data-[orientation=vertical]/tabs:inset-y-0 group-data-[orientation=vertical]/tabs:-right-1 group-data-[orientation=vertical]/tabs:bottom-auto group-data-[orientation=vertical]/tabs:h-auto group-data-[orientation=vertical]/tabs:w-0.5"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {children}
      </span>
    </TabsPrimitive.Trigger>
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
