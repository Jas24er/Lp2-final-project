import { MotionConfig } from "motion/react"

import { PersistentAppShell } from "./components/AppShell"
import { PersistentAuthShell } from "./components/AuthLayout"
import { ThemeProvider } from "./components/theme-provider"
import { Toaster } from "./components/ui/sonner"
import { CustomizationProvider } from "./lib/customization"
import { NavigationProvider, useNavigation } from "./lib/navigation"
import type { PageKey, SsrPayload } from "./lib/ssr"
import {
  CambiarClavePage,
  LoginPage,
  RegistroPage,
  VerificarPage,
} from "./pages/AuthPages"
import { HomePage } from "./pages/HomePage"
import { MovimientosPage } from "./pages/MovimientosPage"
import { PersonalPage } from "./pages/PersonalPage"
import { ProductosPage } from "./pages/ProductosPage"

const APP_PAGES = new Set<PageKey>(["home", "productos", "movimientos", "personal"])

function renderAppPage(data: SsrPayload) {
  switch (data.page) {
    case "home":
      return <HomePage data={data} />
    case "productos":
      return <ProductosPage data={data} />
    case "movimientos":
      return <MovimientosPage data={data} />
    case "personal":
      return <PersonalPage data={data} />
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
        <PersistentAppShell data={data}>
          <div key={data.page} className="liquid-route-enter">
            {renderAppPage(data)}
          </div>
        </PersistentAppShell>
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
