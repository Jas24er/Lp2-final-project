import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from "react"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Building2,
  Check,
  CheckCircle2,
  CircleAlert,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  Pencil,
  RotateCcw,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
} from "lucide-react"
import { toast } from "sonner"

import { AuthLayout } from "@/components/AuthLayout"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  composeFullAlias,
  isValidFullAlias,
  MAX_ALIAS_PREFIX,
  MAX_COMPANY_SLUG,
  MIN_ALIAS_SEGMENT,
  sanitizeAliasSegment,
  slugifyCompanyName,
  suggestAliasPrefixFromName,
} from "@/lib/alias"
import type { SsrPayload } from "@/lib/ssr"
import { useSubmitPending } from "@/lib/use-submit-pending"
import { cn } from "@/lib/utils"

function PasswordInput({
  id,
  name,
  placeholder,
  minLength,
  autoComplete,
  value,
  onChange,
}: {
  id: string
  name: string
  placeholder: string
  minLength?: number
  autoComplete?: string
  value?: string
  onChange?: (val: string) => void
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative flex items-center">
      <Lock className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
      <Input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className="h-10.5 pr-10 pl-9.5"
        required
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-2 inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:text-foreground"
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
      >
        <Eye
          className={cn(
            "size-4 transition-[opacity,transform,filter] duration-[180ms] ease-[var(--ease-out)]",
            visible
              ? "scale-75 opacity-0 blur-[2px]"
              : "scale-100 opacity-100 blur-0"
          )}
        />
        <EyeOff
          className={cn(
            "absolute size-4 transition-[opacity,transform,filter] duration-[180ms] ease-[var(--ease-out)]",
            visible
              ? "scale-100 opacity-100 blur-0"
              : "scale-75 opacity-0 blur-[2px]"
          )}
        />
      </button>
    </div>
  )
}

function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null
  let score = 0
  if (password.length >= 6) score++
  if (password.length >= 10) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) score++

  const label =
    score <= 1 ? "Corta" : score === 2 ? "Básica" : score === 3 ? "Buena" : "Fuerte"
  const barColor =
    score <= 1
      ? "bg-rose-500"
      : score === 2
        ? "bg-amber-500"
        : score === 3
          ? "bg-zinc-500 dark:bg-zinc-300"
          : "bg-emerald-500"

  return (
    <div className="space-y-1 pt-0.5">
      <div className="grid grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={cn(
              "h-1 rounded-full transition-colors duration-200 ease-[var(--ease-out)]",
              step <= score ? barColor : "bg-muted"
            )}
          />
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Nivel: <span className="font-semibold text-foreground">{label}</span>
      </p>
    </div>
  )
}

function OtpDigitsInput({
  idPrefix,
  digits,
  setDigits,
  inputRefs,
  label = "Código de verificación",
}: {
  idPrefix: string
  digits: string[]
  setDigits: Dispatch<SetStateAction<string[]>>
  inputRefs: MutableRefObject<(HTMLInputElement | null)[]>
  label?: string
}) {
  const otpCode = digits.join("")

  const handleOtpChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, "")
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev]
        next[idx] = ""
        return next
      })
      return
    }

    if (clean.length > 1) {
      const next = [...digits]
      let cursor = idx
      for (const ch of clean) {
        if (cursor >= 6) break
        next[cursor] = ch
        cursor++
      }
      setDigits(next)
      const focusIdx = Math.min(5, cursor)
      inputRefs.current[focusIdx]?.focus()
      return
    }

    setDigits((prev) => {
      const next = [...prev]
      next[idx] = clean
      return next
    })
    if (idx < 5) {
      inputRefs.current[idx + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      if (digits[idx]) {
        setDigits((prev) => {
          const next = [...prev]
          next[idx] = ""
          return next
        })
      } else if (idx > 0) {
        e.preventDefault()
        setDigits((prev) => {
          const next = [...prev]
          next[idx - 1] = ""
          return next
        })
        inputRefs.current[idx - 1]?.focus()
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault()
      inputRefs.current[idx - 1]?.focus()
    } else if (e.key === "ArrowRight" && idx < 5) {
      e.preventDefault()
      inputRefs.current[idx + 1]?.focus()
    }
  }

  const handleOtpPaste = (
    idx: number,
    e: React.ClipboardEvent<HTMLInputElement>
  ) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "")
    if (!pasted) return
    e.preventDefault()

    const start = pasted.length >= 6 ? 0 : idx
    const next = [...digits]
    let cursor = start
    for (const ch of pasted) {
      if (cursor >= 6) break
      next[cursor] = ch
      cursor++
    }
    setDigits(next)
    const focusIdx = Math.min(5, Math.max(start, cursor - 1))
    inputRefs.current[focusIdx]?.focus()
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={`${idPrefix}-0`}>{label}</Label>
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {otpCode.length}/6 dígitos
        </span>
      </div>

      <div
        className="grid grid-cols-6 gap-2"
        role="group"
        aria-label="Código OTP de 6 dígitos"
      >
        {digits.map((digit, idx) => (
          <input
            key={idx}
            id={`${idPrefix}-${idx}`}
            ref={(el) => {
              inputRefs.current[idx] = el
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={idx === 0 ? "one-time-code" : "off"}
            maxLength={6}
            value={digit}
            aria-label={`Dígito ${idx + 1} de 6`}
            onChange={(e) => handleOtpChange(idx, e.target.value)}
            onKeyDown={(e) => handleOtpKeyDown(idx, e)}
            onPaste={(e) => handleOtpPaste(idx, e)}
            onFocus={(e) => e.currentTarget.select()}
            className={cn(
              "h-12 w-full rounded-xl border bg-white/60 text-center font-mono text-lg font-bold tabular-nums text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-sm outline-none transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-out)] dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]",
              digit
                ? "border-foreground/40 bg-white/85 dark:bg-white/[0.12]"
                : "border-border",
              "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/35"
            )}
          />
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Puedes pegar el código completo de 6 dígitos en cualquier casilla.
      </p>
    </div>
  )
}

function ResendCodeForm({
  action,
  ultimoEnvioMs,
  cooldownSec,
  hiddenFields,
}: {
  action: string
  ultimoEnvioMs: number
  cooldownSec: number
  hiddenFields: { name: string; value: string }[]
}) {
  const resendSubmit = useSubmitPending()
  const [restante, setRestante] = useState<number>(() => {
    if (!ultimoEnvioMs) return 0
    const elapsed = Math.floor((Date.now() - ultimoEnvioMs) / 1000)
    return Math.max(0, cooldownSec - elapsed)
  })

  const hasRemaining = restante > 0

  useEffect(() => {
    if (!hasRemaining) return
    const t = setInterval(() => {
      if (!ultimoEnvioMs) {
        setRestante(0)
        return
      }
      const elapsed = Math.floor((Date.now() - ultimoEnvioMs) / 1000)
      setRestante(Math.max(0, cooldownSec - elapsed))
    }, 1000)
    return () => clearInterval(t)
  }, [ultimoEnvioMs, cooldownSec, hasRemaining])

  const min = Math.floor(restante / 60)
  const seg = String(restante % 60).padStart(2, "0")

  return (
    <form
      action={action}
      method="post"
      onSubmit={(e) => resendSubmit.handleSubmit(e)}
      className="mt-2.5"
    >
      {hiddenFields.map((field) => (
        <input
          key={field.name}
          type="hidden"
          name={field.name}
          value={field.value}
        />
      ))}
      <Button
        type="submit"
        variant="outline"
        pending={resendSubmit.pending}
        className="h-10 w-full"
        disabled={restante > 0}
      >
        {restante > 0 ? `Reenviar código (${min}:${seg})` : "Reenviar código"}
      </Button>
    </form>
  )
}

export function LoginPage({ data }: { data: SsrPayload }) {
  const [nombreUsuario, setNombreUsuario] = useState("")
  const loginSubmit = useSubmitPending()
  const trimmedUser = nombreUsuario.trim()
  const forgotHref = trimmedUser
    ? `${data.ctx}/recuperarClave?usuario=${encodeURIComponent(trimmedUser)}`
    : `${data.ctx}/recuperarClave`

  return (
    <AuthLayout
      ctx={data.ctx}
      heading="Acceso al sistema"
      subheading="Ingresa tu usuario o correo para abrir tu espacio de trabajo."
    >
      {data.verificado && (
        <Alert className="mb-4 border-emerald-500/30 bg-emerald-500/8 text-emerald-950 dark:text-emerald-100">
          <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          <AlertDescription className="text-emerald-800 dark:text-emerald-200">
            Cuenta verificada. Ya puedes iniciar sesión.
          </AlertDescription>
        </Alert>
      )}

      {data.claveActualizada && (
        <Alert className="mb-4 border-emerald-500/30 bg-emerald-500/8 text-emerald-950 dark:text-emerald-100">
          <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          <AlertDescription className="text-emerald-800 dark:text-emerald-200">
            Contraseña restablecida correctamente. Ya puedes iniciar sesión con tu nueva contraseña.
          </AlertDescription>
        </Alert>
      )}

      {data.error && (
        <Alert
          variant="destructive"
          className="mb-4 border-rose-500/30 bg-rose-500/8 text-rose-950 dark:text-rose-100"
        >
          <CircleAlert className="size-4 text-rose-600 dark:text-rose-400" />
          <AlertDescription className="text-rose-800 dark:text-rose-200">
            {data.error}
          </AlertDescription>
        </Alert>
      )}

      <form
        action={`${data.ctx}/login`}
        method="post"
        onSubmit={(e) => loginSubmit.handleSubmit(e)}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <Label htmlFor="nombreUsuario">Usuario o correo</Label>
          <div className="relative flex items-center">
            <User className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
            <Input
              id="nombreUsuario"
              name="nombreUsuario"
              type="text"
              placeholder="ej. agarcia.empresa o correo@empresa.com"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              value={nombreUsuario}
              onChange={(e) => setNombreUsuario(e.target.value)}
              className="h-10.5 pl-9.5"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="clave">Contraseña</Label>
            <a
              href={forgotHref}
              className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </a>
          </div>
          <PasswordInput
            id="clave"
            name="clave"
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </div>

        <Button
          type="submit"
          variant="liquidPrimary"
          pending={loginSubmit.pending}
          className="h-10.5 w-full text-sm font-semibold"
        >
          <span>Entrar</span>
          <ArrowRight className="size-4" />
        </Button>
      </form>

      <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
        Las cuentas de equipo las crea tu administrador. Usa{" "}
        <a href={`${data.ctx}/registro`} className="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
          Registro
        </a>{" "}
        para dar de alta una empresa nueva.
      </p>
    </AuthLayout>
  )
}

export function RegistroPage({ data }: { data: SsrPayload }) {
  const [step, setStep] = useState<1 | 2>(data.regDraft.paso)
  const [nombre, setNombre] = useState(data.regDraft.nombre)
  const [nombreEmpresa, setNombreEmpresa] = useState(data.regDraft.empresa)
  const [aliasPrefijo, setAliasPrefijo] = useState(data.regDraft.aliasPrefijo)
  const [aliasTouched, setAliasTouched] = useState(
    Boolean(data.regDraft.aliasPrefijo)
  )
  const [customCompanySlug, setCustomCompanySlug] = useState(() => {
    const auto = slugifyCompanyName(data.regDraft.empresa)
    const draftSlug = data.regDraft.empresaSlug
    return draftSlug && draftSlug !== auto ? draftSlug : ""
  })
  const [editingSlug, setEditingSlug] = useState(false)
  const [correo, setCorreo] = useState(data.regDraft.correo)
  const [clave, setClave] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const [checkingNext, setCheckingNext] = useState(false)
  const [aliasCheck, setAliasCheck] = useState<{
    alias: string
    status: "idle" | "checking" | "available" | "taken" | "error"
  }>({ alias: "", status: "idle" })
  const registroSubmit = useSubmitPending()

  const autoCompanySlug = slugifyCompanyName(nombreEmpresa)
  const activeCompanySlug = customCompanySlug
    ? sanitizeAliasSegment(customCompanySlug, MAX_COMPANY_SLUG)
    : autoCompanySlug
  const cleanPrefix = sanitizeAliasSegment(aliasPrefijo, MAX_ALIAS_PREFIX)
  const fullAlias = composeFullAlias(cleanPrefix, activeCompanySlug)
  const aliasValid = isValidFullAlias(fullAlias)

  const matched = confirmar.length > 0 && clave === confirmar
  const mismatched = confirmar.length > 0 && clave !== confirmar

  useEffect(() => {
    if (!aliasValid) return

    const hasSsr =
      typeof document !== "undefined" && Boolean(document.getElementById("stoncks-ssr"))

    if (!hasSsr) {
      const timer = window.setTimeout(() => {
        setAliasCheck({ alias: fullAlias, status: "available" })
      }, 180)
      return () => window.clearTimeout(timer)
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      fetch(
        `${data.ctx}/registro?verificarAlias=${encodeURIComponent(fullAlias)}`,
        {
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        }
      )
        .then(async (res) => {
          if (!res.ok) throw new Error("status")
          const payload = (await res.json()) as {
            valido?: boolean
            disponible?: boolean
          }
          if (controller.signal.aborted) return
          if (!payload.valido) {
            setAliasCheck({ alias: fullAlias, status: "idle" })
            return
          }
          setAliasCheck({
            alias: fullAlias,
            status: payload.disponible ? "available" : "taken",
          })
        })
        .catch(() => {
          if (controller.signal.aborted) return
          setAliasCheck({ alias: fullAlias, status: "error" })
        })
    }, 320)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [aliasValid, data.ctx, fullAlias])

  const effectiveCheckStatus:
    | "idle"
    | "checking"
    | "available"
    | "taken"
    | "error" = !aliasValid
    ? "idle"
    : aliasCheck.alias === fullAlias
      ? aliasCheck.status
      : "checking"

  const handleNextStep = async () => {
    if (!nombre.trim()) {
      toast.error("Ingresa tu nombre completo.")
      return
    }
    if (!nombreEmpresa.trim()) {
      toast.error("Ingresa el nombre de tu empresa.")
      return
    }
    if (!aliasValid) {
      toast.error(
        `Define un usuario válido con formato alias.empresa (mínimo ${MIN_ALIAS_SEGMENT} letras o números por parte).`
      )
      return
    }
    if (effectiveCheckStatus === "taken") {
      toast.error(
        `El usuario @${fullAlias} ya está en uso. Cambia el alias o acorta el nombre de la empresa.`
      )
      return
    }

    const hasSsr =
      typeof document !== "undefined" && Boolean(document.getElementById("stoncks-ssr"))
    if (hasSsr && effectiveCheckStatus === "checking") {
      setCheckingNext(true)
      try {
        const res = await fetch(
          `${data.ctx}/registro?verificarAlias=${encodeURIComponent(fullAlias)}`,
          {
            credentials: "same-origin",
            cache: "no-store",
          }
        )
        if (res.ok) {
          const payload = (await res.json()) as {
            valido?: boolean
            disponible?: boolean
          }
          if (payload.valido && !payload.disponible) {
            setAliasCheck({ alias: fullAlias, status: "taken" })
            toast.error(
              `El usuario @${fullAlias} ya está en uso. Cambia el alias o acorta el nombre de la empresa.`
            )
            return
          }
          if (payload.valido && payload.disponible) {
            setAliasCheck({ alias: fullAlias, status: "available" })
          }
        }
      } catch {
        // Si la consulta previa falla, el backend validará nuevamente al enviar
      } finally {
        setCheckingNext(false)
      }
    }

    setStep(2)
  }

  return (
    <AuthLayout
      ctx={data.ctx}
      heading="Registrar empresa"
      subheading="Crea tu organización y tu usuario único empresa por empresa."
    >
      <div className="mb-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
          <span
            className={cn(
              "transition-colors duration-150",
              step === 1 ? "text-foreground" : "text-muted-foreground"
            )}
          >
            1. Cuenta y empresa
          </span>
          <span className="font-mono text-[10px] font-medium text-muted-foreground">
            Paso {step} de 2
          </span>
          <span
            className={cn(
              "transition-colors duration-150",
              step === 2 ? "text-foreground" : "text-muted-foreground"
            )}
          >
            2. Acceso y seguridad
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5" aria-hidden="true">
          <div className="h-1.5 rounded-full bg-primary transition-colors duration-200 ease-[var(--ease-out)]" />
          <div
            className={cn(
              "h-1.5 rounded-full transition-colors duration-200 ease-[var(--ease-out)]",
              step === 2 ? "bg-primary" : "bg-muted"
            )}
          />
        </div>
      </div>

      {data.error && (
        <Alert
          variant="destructive"
          className="mb-4 border-rose-500/30 bg-rose-500/8 text-rose-950 dark:text-rose-100"
        >
          <CircleAlert className="size-4 text-rose-600 dark:text-rose-400" />
          <AlertDescription className="text-rose-800 dark:text-rose-200">
            {data.error}
          </AlertDescription>
        </Alert>
      )}

      <form
        action={`${data.ctx}/registro`}
        method="post"
        onKeyDown={(e) => {
          if (
            step === 1 &&
            e.key === "Enter" &&
            e.target instanceof HTMLInputElement
          ) {
            e.preventDefault()
            void handleNextStep()
          }
        }}
        onSubmit={(e) =>
          registroSubmit.handleSubmit(e, () => {
            if (step === 1) {
              void handleNextStep()
              return false
            }
            if (!correo.trim()) {
              toast.error("Ingresa tu correo electrónico.")
              return false
            }
            if (clave.length < 6) {
              toast.error("La contraseña debe tener al menos 6 caracteres.")
              return false
            }
            if (clave !== confirmar) {
              toast.error("Las contraseñas no coinciden.")
              return false
            }
            return true
          })
        }
      >
        <input type="hidden" name="nombre" value={nombre} />
        <input type="hidden" name="nombreEmpresa" value={nombreEmpresa} />
        <input type="hidden" name="alias" value={fullAlias} />
        <input type="hidden" name="aliasPrefijo" value={cleanPrefix} />
        <input type="hidden" name="empresaSlug" value={activeCompanySlug} />

        <AnimatePresence mode="wait" initial={false}>
          {step === 1 ? (
            <motion.div
              key="reg-step-1"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="space-y-3.5"
            >
              <div className="space-y-1.5">
                <Label htmlFor="regNombre">Nombre completo</Label>
                <div className="relative flex items-center">
                  <UserCheck className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id="regNombre"
                    value={nombre}
                    onChange={(e) => {
                      const val = e.target.value
                      setNombre(val)
                      if (!aliasTouched) {
                        setAliasPrefijo(suggestAliasPrefixFromName(val))
                      }
                    }}
                    placeholder="Ej. Ana García"
                    className="h-10 pl-9.5"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="regEmpresa">Empresa</Label>
                <div className="relative flex items-center">
                  <Building2 className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id="regEmpresa"
                    value={nombreEmpresa}
                    onChange={(e) => setNombreEmpresa(e.target.value)}
                    placeholder="Ej. Norte Logística S.A."
                    className="h-10 pl-9.5"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="regAliasPrefijo">Alias (usuario)</Label>
                  {(autoCompanySlug || customCompanySlug) && (
                    <button
                      type="button"
                      onClick={() => setEditingSlug((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
                    >
                      <Pencil className="size-3" />
                      <span>{editingSlug ? "Listo" : "Acortar"}</span>
                    </button>
                  )}
                </div>

                <div
                  className={cn(
                    "relative flex h-10 w-full min-w-0 items-center overflow-hidden rounded-xl border border-border bg-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-sm transition-[color,box-shadow,background-color,border-color] dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]",
                    "focus-within:border-ring focus-within:bg-white/85 focus-within:ring-[3px] focus-within:ring-ring/40 dark:focus-within:bg-white/[0.1]",
                    effectiveCheckStatus === "taken" &&
                      "border-destructive focus-within:border-destructive focus-within:ring-destructive/20 dark:focus-within:ring-destructive/40"
                  )}
                >
                  <AtSign className="pointer-events-none ml-3 size-4 shrink-0 text-muted-foreground" />
                  <input
                    id="regAliasPrefijo"
                    type="text"
                    value={aliasPrefijo}
                    onChange={(e) => {
                      const cleaned = sanitizeAliasSegment(
                        e.target.value,
                        MAX_ALIAS_PREFIX
                      )
                      setAliasPrefijo(cleaned)
                      setAliasTouched(Boolean(cleaned))
                    }}
                    aria-invalid={effectiveCheckStatus === "taken"}
                    autoCapitalize="none"
                    autoCorrect="off"
                    placeholder="agarcia"
                    className="h-full min-w-0 flex-1 bg-transparent px-2 font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground"
                    required
                  />
                  <span className="flex h-full max-w-[46%] shrink-0 items-center truncate border-l border-border/70 bg-muted/60 px-2.5 font-mono text-xs text-muted-foreground select-none">
                    .{activeCompanySlug || "empresa"}
                  </span>
                </div>

                {editingSlug && (
                  <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-white/40 px-2.5 py-2 dark:bg-white/[0.04]">
                    <span className="font-mono text-xs text-muted-foreground">
                      Identificador: .
                    </span>
                    <input
                      type="text"
                      aria-label="Identificador corto de empresa"
                      value={customCompanySlug || autoCompanySlug}
                      onChange={(e) => {
                        const cleaned = sanitizeAliasSegment(
                          e.target.value,
                          MAX_COMPANY_SLUG
                        )
                        setCustomCompanySlug(
                          cleaned === autoCompanySlug ? "" : cleaned
                        )
                      }}
                      autoCapitalize="none"
                      autoCorrect="off"
                      placeholder="empresa"
                      className="min-w-0 flex-1 bg-transparent font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground"
                    />
                    {customCompanySlug && (
                      <button
                        type="button"
                        onClick={() => setCustomCompanySlug("")}
                        title="Usar nombre automático"
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <RotateCcw className="size-3" />
                        <span>Auto</span>
                      </button>
                    )}
                  </div>
                )}

                {!aliasValid ? (
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Tu usuario se formará como{" "}
                    <span className="font-mono font-medium text-foreground">
                      alias.empresa
                    </span>{" "}
                    (mín. {MIN_ALIAS_SEGMENT} caracteres por parte).
                  </p>
                ) : effectiveCheckStatus === "checking" ? (
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>
                      Comprobando disponibilidad de{" "}
                      <span className="font-mono font-semibold text-foreground">
                        @{fullAlias}
                      </span>
                      …
                    </span>
                  </p>
                ) : effectiveCheckStatus === "taken" ? (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <CircleAlert className="size-3.5 shrink-0" />
                    <span>
                      @{fullAlias} ya está en uso. Ajusta tu alias o acorta el sufijo.
                    </span>
                  </p>
                ) : effectiveCheckStatus === "available" ? (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5 shrink-0" />
                    <span>
                      Disponible · iniciarás sesión como{" "}
                      <span className="font-mono font-semibold">@{fullAlias}</span>
                    </span>
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Iniciarás sesión como{" "}
                    <span className="font-mono font-semibold text-foreground">
                      @{fullAlias}
                    </span>
                  </p>
                )}
              </div>

              <Button
                type="button"
                variant="liquidPrimary"
                pending={checkingNext}
                onClick={() => void handleNextStep()}
                className="mt-2 h-10.5 w-full text-sm font-semibold"
              >
                <span>Continuar</span>
                <ArrowRight className="size-4" />
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="reg-step-2"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-white/45 px-3 py-2 text-xs dark:bg-white/[0.05]">
                <div className="min-w-0">
                  <p className="truncate font-mono font-semibold text-foreground">
                    @{fullAlias}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {nombreEmpresa}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-white/70 hover:text-foreground dark:hover:bg-white/[0.08]"
                >
                  Cambiar
                </button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="regCorreo">Correo electrónico</Label>
                <div className="relative flex items-center">
                  <Mail className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id="regCorreo"
                    name="correo"
                    type="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    placeholder="correo@empresa.com"
                    autoComplete="email"
                    className="h-10 pl-9.5"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="regClave">Contraseña (mín. 6 caracteres)</Label>
                <PasswordInput
                  id="regClave"
                  name="clave"
                  placeholder="••••••••"
                  minLength={6}
                  autoComplete="new-password"
                  value={clave}
                  onChange={setClave}
                />
                <PasswordStrengthMeter password={clave} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="regConfirmar">Confirmar contraseña</Label>
                <PasswordInput
                  id="regConfirmar"
                  name="confirmarClave"
                  placeholder="••••••••"
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmar}
                  onChange={setConfirmar}
                />
                {matched && (
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Las contraseñas coinciden.
                  </p>
                )}
                {mismatched && (
                  <p className="text-xs font-medium text-destructive">
                    Las contraseñas aún no coinciden.
                  </p>
                )}
              </div>

              <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(1)}
                  className="h-10.5 px-3.5"
                >
                  <ArrowLeft className="size-4" />
                  <span>Atrás</span>
                </Button>
                <Button
                  type="submit"
                  variant="liquidPrimary"
                  pending={registroSubmit.pending}
                  className="h-10.5 w-full text-sm font-semibold"
                >
                  <span>Crear cuenta</span>
                  <UserPlus className="size-4" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </AuthLayout>
  )
}

export function VerificarPage({ data }: { data: SsrPayload }) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""])
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const confirmSubmit = useSubmitPending()
  const otpCode = digits.join("")

  return (
    <AuthLayout
      ctx={data.ctx}
      heading="Confirmar código"
      subheading="Introduce el código de 6 dígitos para activar la cuenta."
    >
      {data.codigoDemo && (
        <Alert className="mb-4 border-border bg-muted/60 text-foreground">
          <Info className="size-4 text-muted-foreground" />
          <AlertDescription className="text-muted-foreground">
            Código local:{" "}
            <strong className="font-mono text-foreground">{data.codigoDemo}</strong>
          </AlertDescription>
        </Alert>
      )}

      {data.error && (
        <Alert
          variant="destructive"
          className="mb-4 border-rose-500/30 bg-rose-500/8 text-rose-950 dark:text-rose-100"
        >
          <CircleAlert className="size-4 text-rose-600 dark:text-rose-400" />
          <AlertDescription className="text-rose-800 dark:text-rose-200">
            {data.error}
          </AlertDescription>
        </Alert>
      )}

      {data.exito && (
        <Alert className="mb-4 border-emerald-500/30 bg-emerald-500/8 text-emerald-950 dark:text-emerald-100">
          <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          <AlertDescription className="text-emerald-800 dark:text-emerald-200">
            {data.exito}
          </AlertDescription>
        </Alert>
      )}

      <form
        action={`${data.ctx}/verificar`}
        method="post"
        onSubmit={(e) =>
          confirmSubmit.handleSubmit(e, () => {
            if (otpCode.length < 6) {
              toast.error("Introduce los 6 dígitos del código de verificación.")
              const firstEmpty = digits.findIndex((d) => !d)
              inputRefs.current[firstEmpty === -1 ? 0 : firstEmpty]?.focus()
              return false
            }
            return true
          })
        }
        className="space-y-4"
      >
        <input type="hidden" name="accion" value="confirmar" />
        <input type="hidden" name="alias" value={data.aliasPendiente} />
        <input type="hidden" name="codigo" value={otpCode} />

        <OtpDigitsInput
          idPrefix="otp"
          digits={digits}
          setDigits={setDigits}
          inputRefs={inputRefs}
          label="Código de verificación"
        />

        <Button
          type="submit"
          variant="liquidPrimary"
          pending={confirmSubmit.pending}
          className="h-10.5 w-full font-semibold"
        >
          <span>Confirmar cuenta</span>
          <Check className="size-4" />
        </Button>
      </form>

      <ResendCodeForm
        key={`verif-${data.ultimoEnvioMs}`}
        action={`${data.ctx}/verificar`}
        ultimoEnvioMs={data.ultimoEnvioMs}
        cooldownSec={300}
        hiddenFields={[
          { name: "accion", value: "reenviar" },
          { name: "alias", value: data.aliasPendiente },
        ]}
      />

      <div className="mt-6 text-center text-sm">
        <a
          href={`${data.ctx}/login`}
          className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          Volver a iniciar sesión
        </a>
      </div>
    </AuthLayout>
  )
}

function SolicitarCodigoView({ data }: { data: SsrPayload }) {
  const solicitarSubmit = useSubmitPending()

  return (
    <AuthLayout
      ctx={data.ctx}
      heading="Recuperar contraseña"
      subheading="Ingresa tu usuario o correo registrado y te enviaremos un código de 6 dígitos."
    >
      {data.error && (
        <Alert
          variant="destructive"
          className="mb-4 border-rose-500/30 bg-rose-500/8 text-rose-950 dark:text-rose-100"
        >
          <CircleAlert className="size-4 text-rose-600 dark:text-rose-400" />
          <AlertDescription className="text-rose-800 dark:text-rose-200">
            {data.error}
          </AlertDescription>
        </Alert>
      )}

      {data.exito && (
        <Alert className="mb-4 border-emerald-500/30 bg-emerald-500/8 text-emerald-950 dark:text-emerald-100">
          <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          <AlertDescription className="text-emerald-800 dark:text-emerald-200">
            {data.exito}
          </AlertDescription>
        </Alert>
      )}

      <form
        action={`${data.ctx}/recuperarClave`}
        method="post"
        onSubmit={(e) => solicitarSubmit.handleSubmit(e)}
        className="space-y-4"
      >
        <input type="hidden" name="accion" value="solicitar" />

        <div className="space-y-1.5">
          <Label htmlFor="recIdentificador">Usuario o correo electrónico</Label>
          <div className="relative flex items-center">
            <Mail className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
            <Input
              key={data.identificadorRecuperacion}
              id="recIdentificador"
              name="identificador"
              type="text"
              defaultValue={data.identificadorRecuperacion}
              placeholder="ej. admin o correo@empresa.com"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              className="h-10.5 pl-9.5"
              required
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="liquidPrimary"
          pending={solicitarSubmit.pending}
          className="h-10.5 w-full text-sm font-semibold"
        >
          <span>Enviar código</span>
          <ArrowRight className="size-4" />
        </Button>
      </form>

      <div className="mt-6 text-center text-sm">
        <a
          href={`${data.ctx}/login`}
          className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          Volver a iniciar sesión
        </a>
      </div>
    </AuthLayout>
  )
}

function RestablecerClaveView({ data }: { data: SsrPayload }) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""])
  const [clave, setClave] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const restablecerSubmit = useSubmitPending()

  const otpCode = digits.join("")
  const matched = confirmar.length > 0 && clave === confirmar
  const mismatched = confirmar.length > 0 && clave !== confirmar
  const correoVisible = data.correoEnmascarado || "tu correo registrado"

  return (
    <AuthLayout
      ctx={data.ctx}
      heading="Restablecer contraseña"
      subheading={`Ingresa el código de 6 dígitos enviado a ${correoVisible} y define tu nueva contraseña.`}
    >
      {data.codigoDemo && (
        <Alert className="mb-4 border-border bg-muted/60 text-foreground">
          <Info className="size-4 text-muted-foreground" />
          <AlertDescription className="text-muted-foreground">
            Código local:{" "}
            <strong className="font-mono text-foreground">{data.codigoDemo}</strong>
          </AlertDescription>
        </Alert>
      )}

      {data.error && (
        <Alert
          variant="destructive"
          className="mb-4 border-rose-500/30 bg-rose-500/8 text-rose-950 dark:text-rose-100"
        >
          <CircleAlert className="size-4 text-rose-600 dark:text-rose-400" />
          <AlertDescription className="text-rose-800 dark:text-rose-200">
            {data.error}
          </AlertDescription>
        </Alert>
      )}

      {data.exito && (
        <Alert className="mb-4 border-emerald-500/30 bg-emerald-500/8 text-emerald-950 dark:text-emerald-100">
          <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          <AlertDescription className="text-emerald-800 dark:text-emerald-200">
            {data.exito}
          </AlertDescription>
        </Alert>
      )}

      <form
        action={`${data.ctx}/recuperarClave`}
        method="post"
        onSubmit={(e) =>
          restablecerSubmit.handleSubmit(e, () => {
            if (otpCode.length < 6) {
              toast.error("Introduce los 6 dígitos del código de recuperación.")
              const firstEmpty = digits.findIndex((d) => !d)
              inputRefs.current[firstEmpty === -1 ? 0 : firstEmpty]?.focus()
              return false
            }
            if (clave.length < 6) {
              toast.error("La nueva contraseña debe tener al menos 6 caracteres.")
              return false
            }
            if (clave !== confirmar) {
              toast.error("Las contraseñas no coinciden.")
              return false
            }
            return true
          })
        }
        className="space-y-4"
      >
        <input type="hidden" name="accion" value="restablecer" />
        <input
          type="hidden"
          name="identificador"
          value={data.identificadorRecuperacion}
        />
        <input type="hidden" name="codigo" value={otpCode} />

        <OtpDigitsInput
          idPrefix="rec-otp"
          digits={digits}
          setDigits={setDigits}
          inputRefs={inputRefs}
          label="Código de recuperación"
        />

        <div className="space-y-1.5">
          <Label htmlFor="recNuevaClave">Nueva contraseña (mín. 6 caracteres)</Label>
          <PasswordInput
            id="recNuevaClave"
            name="nuevaClave"
            placeholder="••••••••"
            minLength={6}
            autoComplete="new-password"
            value={clave}
            onChange={setClave}
          />
          <PasswordStrengthMeter password={clave} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="recConfirmarClave">Confirmar nueva contraseña</Label>
          <PasswordInput
            id="recConfirmarClave"
            name="confirmarClave"
            placeholder="••••••••"
            minLength={6}
            autoComplete="new-password"
            value={confirmar}
            onChange={setConfirmar}
          />
          {matched && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Las contraseñas coinciden.
            </p>
          )}
          {mismatched && (
            <p className="text-xs font-medium text-destructive">
              Las contraseñas aún no coinciden.
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="liquidPrimary"
          pending={restablecerSubmit.pending}
          className="h-10.5 w-full font-semibold"
        >
          <ShieldCheck className="size-4" />
          <span>Restablecer contraseña</span>
        </Button>
      </form>

      <ResendCodeForm
        key={`recup-${data.ultimoEnvioMs}`}
        action={`${data.ctx}/recuperarClave`}
        ultimoEnvioMs={data.ultimoEnvioMs}
        cooldownSec={60}
        hiddenFields={[
          { name: "accion", value: "reenviar" },
          { name: "identificador", value: data.identificadorRecuperacion },
        ]}
      />

      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
        <a
          href={`${data.ctx}/recuperarClave?nuevo=1`}
          className="font-medium text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground"
        >
          Usar otro usuario o correo
        </a>
        <span className="text-border" aria-hidden="true">·</span>
        <a
          href={`${data.ctx}/login`}
          className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          Volver a iniciar sesión
        </a>
      </div>
    </AuthLayout>
  )
}

export function RecuperarClavePage({ data }: { data: SsrPayload }) {
  if (data.pasoRecuperacion === "restablecer") {
    return <RestablecerClaveView data={data} />
  }
  return <SolicitarCodigoView data={data} />
}

export function CambiarClavePage({ data }: { data: SsrPayload }) {
  const [clave, setClave] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const claveSubmit = useSubmitPending()
  const logoutSubmit = useSubmitPending()
  const matched = confirmar.length > 0 && clave === confirmar
  const mismatched = confirmar.length > 0 && clave !== confirmar

  return (
    <AuthLayout
      ctx={data.ctx}
      heading="Actualizar contraseña"
      subheading={`Hola ${data.usuario.nombreCompleto}, reemplaza tu clave temporal antes de continuar.`}
    >
      {data.error && (
        <Alert
          variant="destructive"
          className="mb-4 border-rose-500/30 bg-rose-500/8 text-rose-950 dark:text-rose-100"
        >
          <CircleAlert className="size-4 text-rose-600 dark:text-rose-400" />
          <AlertDescription className="text-rose-800 dark:text-rose-200">
            {data.error}
          </AlertDescription>
        </Alert>
      )}

      <form
        action={`${data.ctx}/cambiarClave`}
        method="post"
        onSubmit={(e) => claveSubmit.handleSubmit(e)}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <Label htmlFor="nuevaClave">Nueva contraseña (mín. 6 caracteres)</Label>
          <PasswordInput
            id="nuevaClave"
            name="nuevaClave"
            placeholder="••••••••"
            minLength={6}
            autoComplete="new-password"
            value={clave}
            onChange={setClave}
          />
          <PasswordStrengthMeter password={clave} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmarNuevaClave">Confirmar nueva contraseña</Label>
          <PasswordInput
            id="confirmarNuevaClave"
            name="confirmarClave"
            placeholder="••••••••"
            minLength={6}
            autoComplete="new-password"
            value={confirmar}
            onChange={setConfirmar}
          />
          {matched && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Las contraseñas coinciden.
            </p>
          )}
          {mismatched && (
            <p className="text-xs font-medium text-destructive">
              Las contraseñas aún no coinciden.
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="liquidPrimary"
          pending={claveSubmit.pending}
          className="h-10.5 w-full font-semibold"
        >
          <ShieldCheck className="size-4" />
          <span>Guardar contraseña</span>
        </Button>
      </form>

      <form
        action={`${data.ctx}/cerrarSesion`}
        method="post"
        onSubmit={(e) => logoutSubmit.handleSubmit(e)}
        className="mt-2.5"
      >
        <Button
          type="submit"
          variant="outline"
          pending={logoutSubmit.pending}
          className="h-10 w-full"
        >
          Cerrar sesión
        </Button>
      </form>
    </AuthLayout>
  )
}
