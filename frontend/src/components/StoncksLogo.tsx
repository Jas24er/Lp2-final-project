import stoncksIconUrl from "@/assets/stoncks-icon.png"
import { cn } from "@/lib/utils"

export function resolveBundledAsset(assetUrl: string, ctx = ""): string {
  if (!assetUrl) return ""
  if (
    assetUrl.startsWith("data:") ||
    assetUrl.startsWith("http") ||
    assetUrl.startsWith("blob:")
  ) {
    return assetUrl
  }
  const cleanCtx = ctx.endsWith("/") ? ctx.slice(0, -1) : ctx
  if (assetUrl.startsWith("./media/")) {
    return `${cleanCtx}/assets/${assetUrl.slice(2)}`
  }
  if (assetUrl.startsWith("media/")) {
    return `${cleanCtx}/assets/${assetUrl}`
  }
  if (assetUrl.startsWith("/assets/")) {
    return `${cleanCtx}${assetUrl}`
  }
  return assetUrl
}

interface StoncksLogoProps {
  ctx?: string
  variant?: "full" | "icon"
  size?: "sm" | "md" | "lg"
  customLogoUrl?: string
  companyName?: string
  tagline?: string
  tone?: "auto" | "light" | "dark"
  className?: string
}

const SIZE_MAP = {
  sm: { img: "size-7", text: "text-base", sub: "text-[10px]" },
  md: { img: "size-8.5", text: "text-[19px]", sub: "text-[11px]" },
  lg: { img: "size-11", text: "text-2xl", sub: "text-xs" },
}

export function StoncksLogo({
  ctx = "",
  variant = "full",
  size = "md",
  customLogoUrl,
  companyName,
  tagline,
  tone = "auto",
  className,
}: StoncksLogoProps) {
  const s = SIZE_MAP[size]
  const resolvedIcon = resolveBundledAsset(stoncksIconUrl, ctx)
  const wordColor =
    tone === "dark"
      ? "text-zinc-50"
      : tone === "light"
        ? "text-zinc-950"
        : "text-foreground"
  const accentN =
    tone === "dark"
      ? "text-emerald-400"
      : tone === "light"
        ? "text-zinc-950"
        : "text-foreground"

  if (customLogoUrl) {
    return (
      <span className={cn("inline-flex items-center gap-2.5 min-w-0", className)}>
        <span
          className={cn(
            "relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-white shadow-2xs",
            s.img
          )}
        >
          <img
            src={customLogoUrl}
            alt={companyName || "Logo de empresa"}
            className="h-full w-full object-contain p-0.5"
          />
        </span>
        {variant === "full" && (
          <span className="flex flex-col min-w-0 leading-none">
            <span className={cn("truncate font-extrabold tracking-tight", s.text, wordColor)}>
              {companyName || "stoNcks"}
            </span>
            {tagline && (
              <span className={cn("mt-0.5 truncate font-medium text-muted-foreground", s.sub)}>
                {tagline}
              </span>
            )}
          </span>
        )}
      </span>
    )
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5 min-w-0", className)}>
      <img
        src={resolvedIcon}
        alt="stoNcks"
        className={cn("shrink-0 object-contain drop-shadow-xs select-none", s.img)}
        draggable={false}
      />
      {variant === "full" && (
        <span className="flex flex-col min-w-0 leading-none">
          <span className={cn("font-extrabold tracking-[-0.03em]", s.text, wordColor)}>
            sto<span className={accentN}>N</span>cks
          </span>
          {(companyName || tagline) && (
            <span className={cn("mt-0.5 truncate font-medium text-muted-foreground", s.sub)}>
              {tagline || companyName}
            </span>
          )}
        </span>
      )}
    </span>
  )
}
