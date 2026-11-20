import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TableHead } from "@/components/ui/table"
import { cn } from "@/lib/utils"

export type SortDir = "asc" | "desc"

export function SortableHead({
  label,
  active,
  dir,
  onSort,
  align = "left",
  className,
}: {
  label: string
  active: boolean
  dir: SortDir
  onSort: () => void
  align?: "left" | "right"
  className?: string
}) {
  return (
    <TableHead
      aria-sort={
        active ? (dir === "asc" ? "ascending" : "descending") : "none"
      }
      className={cn(align === "right" && "text-right", className)}
    >
      <button
        type="button"
        onClick={onSort}
        className={cn(
          "group inline-flex items-center gap-1 rounded-md py-1 text-xs font-semibold transition-colors hover:text-foreground",
          active ? "text-foreground" : "text-muted-foreground",
          align === "right" && "ml-auto flex-row-reverse"
        )}
      >
        <span>{label}</span>
        {active ? (
          dir === "asc" ? (
            <ArrowUp className="size-3 text-primary" />
          ) : (
            <ArrowDown className="size-3 text-primary" />
          )
        ) : (
          <ArrowUpDown className="size-3 opacity-35 transition-opacity group-hover:opacity-80" />
        )}
      </button>
    </TableHead>
  )
}

export function TablePagination({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  itemLabel = "registros",
}: {
  totalItems: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  pageSizeOptions?: number[]
  itemLabel?: string
}) {
  if (totalItems === 0) return null

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const startItem = (safePage - 1) * pageSize + 1
  const endItem = Math.min(totalItems, safePage * pageSize)

  return (
    <div className="liquid-glass-card flex flex-col gap-3 rounded-2xl border px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
        <span className="tabular-nums">
          Mostrando{" "}
          <strong className="font-semibold text-foreground">
            {startItem}–{endItem}
          </strong>{" "}
          de{" "}
          <strong className="font-semibold text-foreground">
            {totalItems}
          </strong>{" "}
          {itemLabel}
        </span>

        <div className="flex items-center gap-1.5">
          <span>Filas:</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => onPageSizeChange(Number(v))}
          >
            <SelectTrigger
              className="h-7 w-[72px] text-xs"
              aria-label="Elementos por página"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((opt) => (
                <SelectItem key={opt} value={String(opt)}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="h-7 gap-1 px-2.5"
        >
          <ChevronLeft className="size-3.5" />
          <span>Anterior</span>
        </Button>

        <span className="px-1 font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
          {safePage} / {totalPages}
        </span>

        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="h-7 gap-1 px-2.5"
        >
          <span>Siguiente</span>
          <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}
