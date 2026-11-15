import { useEffect, useRef, useState } from "react"
import {
  ArrowRight,
  AtSign,
  Building2,
  Check,
  CheckCircle2,
  CircleAlert,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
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

export function LoginPage({ data }: { data: SsrPayload }) {
  const loginSubmit = useSubmitPending()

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
              placeholder="ej. admin o correo@empresa.com"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              className="h-10.5 pl-9.5"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="clave">Contraseña</Label>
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
        Las cuentas de equipo y restablecimientos de clave los gestiona tu administrador. Usa{" "}
        <a href={`${data.ctx}/registro`} className="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
          Registro
        </a>{" "}
        para dar de alta una empresa nueva.
      </p>
    </AuthLayout>
  )
}

export function RegistroPage({ data }: { data: SsrPayload }) {
  const [clave, setClave] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const registroSubmit = useSubmitPending()
  const matched = confirmar.length > 0 && clave === confirmar
  const mismatched = confirmar.length > 0 && clave !== confirmar

  return (
    <AuthLayout
      ctx={data.ctx}
      heading="Registrar empresa"
      subheading="Crea tu organización y la cuenta de administrador principal."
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
        action={`${data.ctx}/registro`}
        method="post"
        onSubmit={(e) => registroSubmit.handleSubmit(e)}
        className="space-y-3.5"
      >
        <div className="space-y-1.5">
          <Label htmlFor="regNombre">Nombre completo</Label>
          <div className="relative flex items-center">
            <UserCheck className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
            <Input
              id="regNombre"
              name="nombre"
              placeholder="Ej. Ana García"
              className="h-10 pl-9.5"
              required
            />
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="regAlias">Alias (usuario)</Label>
            <div className="relative flex items-center">
              <AtSign className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
              <Input
                id="regAlias"
                name="alias"
                placeholder="agarcia"
                autoCapitalize="none"
                autoCorrect="off"
                className="h-10 pl-9.5 font-mono text-sm"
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
                name="nombreEmpresa"
                placeholder="Nombre comercial"
                className="h-10 pl-9.5"
                required
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="regCorreo">Correo electrónico</Label>
          <div className="relative flex items-center">
            <Mail className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
            <Input
              id="regCorreo"
              name="correo"
              type="email"
              placeholder="correo@empresa.com"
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

        <Button
          type="submit"
          variant="liquidPrimary"
          pending={registroSubmit.pending}
          className="mt-2 h-10.5 w-full text-sm font-semibold"
        >
          <span>Crear cuenta</span>
          <UserPlus className="size-4" />
        </Button>
      </form>
    </AuthLayout>
  )
}

export function VerificarPage({ data }: { data: SsrPayload }) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""])
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const confirmSubmit = useSubmitPending()
  const resendSubmit = useSubmitPending()

  const [restante, setRestante] = useState<number>(() => {
    if (!data.ultimoEnvioMs) return 0
    const elapsed = Math.floor((Date.now() - data.ultimoEnvioMs) / 1000)
    return Math.max(0, 300 - elapsed)
  })

  useEffect(() => {
    if (restante <= 0) return
    const t = setInterval(() => {
      if (!data.ultimoEnvioMs) return
      const elapsed = Math.floor((Date.now() - data.ultimoEnvioMs) / 1000)
      setRestante(Math.max(0, 300 - elapsed))
    }, 1000)
    return () => clearInterval(t)
  }, [data.ultimoEnvioMs, restante])

  const min = Math.floor(restante / 60)
  const seg = String(restante % 60).padStart(2, "0")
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

    // Handle multi-char autofill / paste inside input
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

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="otp-0">Código de verificación</Label>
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
                id={`otp-${idx}`}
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

      <form
        action={`${data.ctx}/verificar`}
        method="post"
        onSubmit={(e) => resendSubmit.handleSubmit(e)}
        className="mt-2.5"
      >
        <input type="hidden" name="accion" value="reenviar" />
        <input type="hidden" name="alias" value={data.aliasPendiente} />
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
