import { MotionConfig } from "motion/react"
import { ArrowLeft, ShieldAlert } from "lucide-react"

import { AppShell, PersistentAppShell } from "./components/AppShell"
import { PersistentAuthShell } from "./components/AuthLayout"
import { OnboardingTour } from "./components/OnboardingTour"
import { ThemeProvider } from "./components/theme-provider"
import { UserManualDialog } from "./components/UserManualDialog"
import { Button } from "./components/ui/button"
import { Card, CardContent } from "./components/ui/card"
import { Toaster } from "./components/ui/sonner"
import { CustomizationProvider } from "./lib/customization"
import { NavigationProvider, useNavigation } from "./lib/navigation"
import { OnboardingProvider } from "./lib/onboarding"
import type { PageKey, SsrPayload } from "./lib/ssr"
import {
  CambiarClavePage,
  LoginPage,
  RecuperarClavePage,
  RegistroPage,
  VerificarPage,
} from "./pages/AuthPages"
import { HomePage } from "./pages/HomePage"
import { MovimientosPage } from "./pages/MovimientosPage"
import { PersonalPage } from "./pages/PersonalPage"
import { ProductosPage } from "./pages/ProductosPage"

const APP_PAGES = new Set<PageKey>(["home", "productos", "movimientos", "personal"])

function RestrictedPersonalView({ data }: { data: SsrPayload }) {
  const { navigate } = useNavigation()
  return (
    <AppShell
      data={data}
      title="Acceso restringido"
      subtitle="Este módulo está reservado exclusivamente para cuentas con rol Administrador."
    >
      <Card className="mx-auto mt-6 max-w-lg border-border/90 py-0">
        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <ShieldAlert className="size-6" />
          </div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">
            Acceso exclusivo para Administradores
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Tu rol actual ({data.usuario.nombreRol || "Empleado"}) no tiene permisos para consultar ni gestionar el directorio de personal.
          </p>
          <Button
            type="button"
            variant="liquidPrimary"
            size="sm"
            onClick={() => navigate(`${data.ctx}/inicio`)}
            className="mt-6 gap-1.5"
          >
            <ArrowLeft className="size-4" />
            Volver a Inicio
          </Button>
        </CardContent>
      </Card>
    </AppShell>
  )
}

function renderAppPage(data: SsrPayload) {
  switch (data.page) {
    case "home":
      return <HomePage data={data} />
    case "productos":
      return <ProductosPage data={data} />
    case "movimientos":
      return <MovimientosPage data={data} />
    case "personal":
      return data.usuario.nombreRol === "Administrador" ? (
        <PersonalPage data={data} />
      ) : (
        <RestrictedPersonalView data={data} />
      )
    default:
      return <HomePage data={data} />
  }
}

function renderAuthPage(data: SsrPayload) {
  switch (data.page) {
    case "login":
      return <LoginPage data={data} />
    case "registro":
      return <RegistroPage data={data} />
    case "verificar":
      return <VerificarPage data={data} />
    case "recuperarClave":
      return <RecuperarClavePage data={data} />
    case "cambiarClave":
      return <CambiarClavePage data={data} />
    default:
      return <LoginPage data={data} />
  }
}

function AppContent() {
  const { data } = useNavigation()

  if (!data) {
    return (
      <div className="liquid-canvas-bg flex min-h-screen items-center justify-center p-6 text-center text-sm text-muted-foreground">
        No se encontró el contenedor SSR de stoNcks (`#stoncks-ssr`).
      </div>
    )
  }

  return (
    <CustomizationProvider
      key={data.usuario.nombreEmpresa || "default"}
      companyName={data.usuario.nombreEmpresa}
      isAdmin={data.usuario.nombreRol === "Administrador"}
    >
      {APP_PAGES.has(data.page) ? (
        <OnboardingProvider data={data}>
          <PersistentAppShell data={data}>
            <div key={data.page} className="liquid-route-enter">
              {renderAppPage(data)}
            </div>
          </PersistentAppShell>
          <OnboardingTour />
          <UserManualDialog />
        </OnboardingProvider>
      ) : (
        <PersistentAuthShell data={data}>
          {renderAuthPage(data)}
        </PersistentAuthShell>
      )}
    </CustomizationProvider>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider defaultTheme="light" storageKey="stoncks-theme">
        <Toaster position="bottom-right" richColors />
        <NavigationProvider>
          <AppContent />
        </NavigationProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}

export default App
