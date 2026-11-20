export const MIN_ALIAS_SEGMENT = 2
export const MAX_ALIAS_PREFIX = 29
export const MAX_COMPANY_SLUG = 20

const LEGAL_SUFFIX_REGEX =
  /(?:^|[\s,.-]+)(?:s\.?\s*de\s*r\.?\s*l\.?(?:\s+de\s+c\.?\s*v\.?)?|s\.?\s*a\.?\s*p\.?\s*i\.?(?:\s+de\s+c\.?\s*v\.?)?|s\.?\s*a\.?\s*s\.?(?:\s+de\s+c\.?\s*v\.?)?|s\.?\s*a\.?(?:\s+de\s+c\.?\s*v\.?)?|s\.?\s*r\.?\s*l\.?|s\.?\s*c\.?|c\.?\s*v\.?|ltda\.?|llc|inc\.?|corp\.?|ltd\.?)\s*$/i

const FULL_ALIAS_REGEX = /^[a-z0-9]{2,29}\.[a-z0-9]{2,20}$/

export function sanitizeAliasSegment(raw: string, maxLen: number): string {
  if (!raw || maxLen <= 0) return ""
  const clean = raw
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
  return clean.slice(0, maxLen)
}

export function slugifyCompanyName(nombreEmpresa: string): string {
  if (!nombreEmpresa || !nombreEmpresa.trim()) return ""
  let limpio = nombreEmpresa
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

  let previo = ""
  while (limpio !== previo) {
    previo = limpio
    limpio = limpio.replace(LEGAL_SUFFIX_REGEX, "").trim()
  }

  const slug = sanitizeAliasSegment(limpio, MAX_COMPANY_SLUG)
  return slug || sanitizeAliasSegment(nombreEmpresa, MAX_COMPANY_SLUG)
}

export function suggestAliasPrefixFromName(nombreCompleto: string): string {
  if (!nombreCompleto || !nombreCompleto.trim()) return ""
  const tokens = nombreCompleto
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)

  if (tokens.length === 0) return ""
  if (tokens.length === 1) {
    return tokens[0].slice(0, MAX_ALIAS_PREFIX)
  }
  return (tokens[0].charAt(0) + tokens[1]).slice(0, MAX_ALIAS_PREFIX)
}

export function resolveCompanySlug(userAlias: string, companyName: string): string {
  if (userAlias) {
    const dot = userAlias.lastIndexOf(".")
    if (dot >= 0 && dot + 1 < userAlias.length) {
      const suffix = sanitizeAliasSegment(userAlias.slice(dot + 1), MAX_COMPANY_SLUG)
      if (suffix.length >= MIN_ALIAS_SEGMENT) {
        return suffix
      }
    }
  }
  return slugifyCompanyName(companyName)
}

export function composeFullAlias(prefixOrFull: string, companySlug: string): string {
  const raw = prefixOrFull?.trim() ?? ""
  const dot = raw.indexOf(".")
  const pref = sanitizeAliasSegment(dot >= 0 ? raw.slice(0, dot) : raw, MAX_ALIAS_PREFIX)
  const suf = sanitizeAliasSegment(companySlug, MAX_COMPANY_SLUG)
  if (!pref || !suf) return ""
  return `${pref}.${suf}`
}

export function isValidFullAlias(alias: string): boolean {
  return Boolean(alias) && alias.length <= 50 && FULL_ALIAS_REGEX.test(alias)
}
