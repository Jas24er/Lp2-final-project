import type { PageKey } from "@/lib/ssr"

export type TourPageKey = "home" | "productos" | "movimientos" | "personal"

export interface TourStepDef {
  id: string
  page: TourPageKey | "current"
  moduleLabel: string
  targets: string[]
  slotId?: string
  adminOnly?: boolean
  title: string | ((isAdmin: boolean) => string)
  description: string | ((isAdmin: boolean) => string)
  tip?: string | ((isAdmin: boolean) => string)
  placement?: "auto" | "top" | "bottom" | "left" | "right"
}

export interface ManualSectionDef {
  id: string
  title: string
  shortTitle: string
  modulePage?: TourPageKey
  adminOnly?: boolean
  iconKey: "rocket" | "home" | "package" | "arrows" | "users" | "sparkles" | "help"
  summary: string
  adminNote?: string
  steps?: { title: string; detail: string }[]
  highlights?: { label: string; description: string }[]
  shortcuts?: { keys: string[]; action: string }[]
  faqs?: { q: string; a: string }[]
}

export type AuthHelpIconKey = "login" | "building" | "shield" | "key"

export interface AuthHelpStep {
  lead: string
  detail: string
}

export interface AuthHelpItem {
  id: "acceso-colaborador" | "registro" | "verificar" | "recuperar-clave"
  pages: PageKey[]
  tabLabel: string
  iconKey: AuthHelpIconKey
  title: string
  subtitle: string
  steps: AuthHelpStep[]
  quickFacts: { label: string; value: string }[]
}

export const PAGE_ROUTE_MAP: Record<TourPageKey, string> = {
  home: "/inicio",
  productos: "/productos",
  movimientos: "/movimientos",
  personal: "/personal",
}

export const PAGE_LABELS: Record<TourPageKey, string> = {
  home: "Inicio",
  productos: "Productos",
  movimientos: "Movimientos",
  personal: "Personal",
}

export const TOUR_STEPS: TourStepDef[] = [
  {
    id: "nav-main",
    page: "home",
    moduleLabel: "Navegación",
    targets: [
      '[data-tour="sidebar-nav"]',
      '[data-tour="topbar-nav"]',
      '[data-tour="mobile-nav"]',
    ],
    title: (isAdmin) =>
      isAdmin
        ? "Navegación entre los 4 módulos"
        : "Navegación entre módulos operativos",
    description: (isAdmin) =>
      isAdmin
        ? "Cambia al instante entre Inicio, Productos, Movimientos y Personal sin recargar la página."
        : "Cambia al instante entre Inicio, Productos y Movimientos sin recargar la página.",
    tip: (isAdmin) =>
      isAdmin
        ? "En escritorio puedes contraer la barra lateral o cambiarla a barra superior desde Personalizar."
        : "El módulo de Personal permanece oculto para cuentas de Empleado.",
    placement: "right",
  },
  {
    id: "command-palette",
    page: "home",
    moduleLabel: "Productividad",
    targets: ['[data-tour="sidebar-cmd"]', '[data-tour="topbar-cmd"]'],
    title: "Paleta de comandos (⌘K)",
    description:
      "Buscador universal para saltar de módulo, cambiar el tema, abrir el manual o ubicar un SKU.",
    tip: "Pulsa Ctrl + K (o Cmd + K en Mac) desde cualquier pantalla.",
    placement: "right",
  },
  {
    id: "home-kpis",
    page: "home",
    moduleLabel: "Inicio",
    slotId: "home-kpi-strip",
    targets: ['[data-tour="home-kpis"]'],
    title: "Indicadores de inventario",
    description:
      "Consulta el stock disponible, productos en stock bajo, agotados y cobertura operativa.",
    placement: "bottom",
  },
  {
    id: "home-analytics",
    page: "home",
    moduleLabel: "Inicio",
    slotId: "home-card-estado",
    targets: ['[data-tour="home-restock"]', '[data-tour="home-charts"]'],
    title: "Gráficas y reposición en 1 clic",
    description:
      "Revisa la distribución por categoría y tendencia de flujo. En Reposición prioritaria, pulsa «Reabastecer» para abrir Movimientos prellenado.",
    tip: "Filtra por categoría o periodo (día, semana, mes) desde los selectores.",
    placement: "top",
  },
  {
    id: "prod-actions",
    page: "productos",
    moduleLabel: "Productos",
    targets: ['[data-tour="prod-actions"]'],
    title: "Catálogo, categorías y unidades",
    description:
      "Gestiona Categorías y Unidades, exporta el catálogo visible a CSV o agrega productos con SKU, precio y mínimo.",
    tip: "Crea primero tus Unidades y Categorías antes de registrar un SKU.",
    placement: "bottom",
  },
  {
    id: "prod-toolbar",
    page: "productos",
    moduleLabel: "Productos",
    targets: ['[data-tour="prod-toolbar"]'],
    title: "Buscador, filtros y vista dual",
    description:
      "Filtra por nombre, SKU, categoría o estado y alterna entre vista Catálogo o Tabla.",
    tip: "Pulsa / fuera de campos de texto para enfocar el buscador.",
    placement: "bottom",
  },
  {
    id: "mov-actions",
    page: "movimientos",
    moduleLabel: "Movimientos",
    targets: ['[data-tour="mov-actions"]'],
    title: "Movimientos y carga masiva",
    description:
      "Registra entradas, salidas, transferencias y ajustes. Usa «Carga masiva» para varios SKUs o «Escáner» con lector.",
    tip: "Cada movimiento actualiza el stock al instante y guarda saldo previo y posterior.",
    placement: "bottom",
  },
  {
    id: "mov-kpis-filters",
    page: "movimientos",
    moduleLabel: "Movimientos",
    slotId: "mov-kpi-strip",
    targets: ['[data-tour="mov-kpis"]', '[data-tour="mov-filters"]'],
    title: "Filtros, comprobante y anulación",
    description:
      "Filtra por tipo desde las tarjetas superiores o por bodega y fecha abajo. Al abrir un movimiento puedes imprimir o anular.",
    tip: "Al anular, el historial se conserva y el stock vuelve a su estado anterior.",
    placement: "bottom",
  },
  {
    id: "per-actions",
    page: "personal",
    moduleLabel: "Personal",
    adminOnly: true,
    targets: ['[data-tour="per-actions"]'],
    title: "Alta de colaboradores y roles",
    description:
      "Crea cuentas para tu equipo con rol Administrador o Empleado y una clave temporal para su primer acceso.",
    placement: "bottom",
  },
  {
    id: "per-toolbar",
    page: "personal",
    moduleLabel: "Personal",
    adminOnly: true,
    targets: ['[data-tour="per-toolbar"]'],
    title: "Directorio y estado de acceso",
    description:
      "Filtra activos, inactivos o clave pendiente, busca por nombre o correo y abre cualquier fila para editar su acceso.",
    placement: "bottom",
  },
  {
    id: "admin-customization",
    page: "personal",
    moduleLabel: "Personalización",
    adminOnly: true,
    targets: [
      '[data-tour="topbar-customize"]',
      '[data-tour="sidebar-account"]',
      '[data-tour="mobile-menu-btn"]',
    ],
    title: "Personaliza la interfaz",
    description:
      "Abre «Personalizar» para ajustar colores, logo, densidad y barra de navegación, o «Editar botones» para ocultar controles.",
    tip: "En diseño lateral encontrarás estas opciones en el menú de tu cuenta.",
    placement: "top",
  },
  {
    id: "help-entry",
    page: "current",
    moduleLabel: "Centro de Ayuda",
    targets: ['[data-tour="sidebar-help"]', '[data-tour="topbar-help"]'],
    title: "Manual siempre disponible",
    description:
      "Consulta guías rápidas, atajos o exporta el manual en PDF desde aquí, pulsando ? o desde ⌘K.",
    tip: "Dentro del manual puedes repetir el tour completo o solo el de la pantalla actual.",
    placement: "right",
  },
]

export const MANUAL_SECTIONS: ManualSectionDef[] = [
  {
    id: "primeros-pasos",
    title: "Primeros pasos y flujo recomendado",
    shortTitle: "Primeros pasos",
    iconKey: "rocket",
    summary:
      "Controla tu inventario, detecta faltantes a tiempo y organiza a tu equipo en cinco pasos.",
    steps: [
      {
        title: "Configura Unidades y Categorías",
        detail:
          "En Productos, abre «Unidades» (Pieza, Caja, kg) y luego «Categorías» para dar de alta tus familias.",
      },
      {
        title: "Registra tus Productos (SKU)",
        detail:
          "Pulsa «Agregar producto» y define SKU único, precio, stock inicial, stock mínimo e imagen opcional.",
      },
      {
        title: "Anota entradas y salidas en Movimientos",
        detail:
          "Registra compras, ventas, traslados o ajustes uno por uno o varios juntos con «Carga masiva».",
      },
      {
        title: "Vigila alertas desde Inicio",
        detail:
          "El panel detecta stock bajo o agotado y ofrece «Reabastecer» para generar una Entrada en un clic.",
      },
      {
        title: "Invita a tu equipo en Personal",
        detail:
          "Solo Administradores: crea cuentas de colaborador con clave temporal obligatoria para su primer ingreso.",
      },
    ],
    highlights: [
      {
        label: "Navegación instantánea",
        description:
          "Cambia entre módulos sin recargar la página desde la barra principal.",
      },
      {
        label: "Modo Claro / Oscuro",
        description:
          "Alterna el tema visual desde el selector o pulsando la tecla D.",
      },
    ],
  },
  {
    id: "inicio",
    title: "Inicio: Dashboard y reposición",
    shortTitle: "Inicio",
    modulePage: "home",
    iconKey: "home",
    summary:
      "Resumen en tiempo real de tus existencias, flujo de movimientos y productos urgentes.",
    highlights: [
      {
        label: "Banda de KPIs",
        description:
          "Muestra stock disponible, stock bajo, agotados y cobertura operativa.",
      },
      {
        label: "Distribución por categoría",
        description:
          "Gráfica de dona interactiva; pulsa una categoría en la leyenda para filtrarla.",
      },
      {
        label: "Tendencia de movimientos",
        description:
          "Compara entradas y salidas por día, semana o mes.",
      },
      {
        label: "Reposición prioritaria",
        description:
          "Lista los 5 SKUs más urgentes ordenados por nivel de alerta.",
      },
    ],
    steps: [
      {
        title: "Reabastecer desde una alerta",
        detail:
          "En «Reposición prioritaria», pulsa «Reabastecer» en un SKU ámbar o rojo; solo confirma bodega y cantidad.",
      },
      {
        title: "Comparar periodos de flujo",
        detail:
          "Cambia entre «Último día», «Última semana» y «Último mes» en el selector de la gráfica de tendencia.",
      },
    ],
  },
  {
    id: "productos",
    title: "Productos, categorías y unidades",
    shortTitle: "Productos",
    modulePage: "productos",
    iconKey: "package",
    summary:
      "Administra tu catálogo, precios, stock mínimo de alerta, categorías y unidades de medida.",
    highlights: [
      {
        label: "Filtros de estado",
        description:
          "Alterna al instante entre Todos, En stock, Stock bajo y Agotados.",
      },
      {
        label: "Vista Catálogo o Tabla",
        description:
          "Cambia entre tarjetas visuales con foto o tabla compacta de datos.",
      },
    ],
    steps: [
      {
        title: "Crear o editar un producto",
        detail:
          "Pulsa «Agregar producto» para crear un SKU, o haz clic en cualquier tarjeta o fila para editarlo.",
      },
      {
        title: "Administrar Categorías y Unidades",
        detail:
          "Usa «Categorías» y «Unidades» en la cabecera para gestionar registros sin salir de la pantalla.",
      },
      {
        title: "Copiar SKU o exportar CSV",
        detail:
          "Haz clic sobre el código SKU para copiarlo al portapapeles, o usa «Exportar CSV» para descargar la vista filtrada.",
      },
      {
        title: "Eliminar de forma segura",
        detail:
          "Dentro del detalle del producto, mantén presionado el botón eliminar ~1.5 segundos para confirmar.",
      },
    ],
  },
  {
    id: "movimientos",
    title: "Movimientos de inventario",
    shortTitle: "Movimientos",
    modulePage: "movimientos",
    iconKey: "arrows",
    summary:
      "Historial auditable que actualiza el stock al instante y guarda saldo previo, bodegas y responsable.",
    highlights: [
      {
        label: "Entrada",
        description:
          "Suma unidades por compras, recepciones o inventario inicial.",
      },
      {
        label: "Salida",
        description:
          "Descuenta unidades por ventas, entregas o consumo.",
      },
      {
        label: "Transferencia",
        description:
          "Mueve mercancía de una bodega de origen a otra de destino.",
      },
      {
        label: "Ajuste",
        description:
          "Corrige diferencias detectadas en conteos físicos.",
      },
    ],
    steps: [
      {
        title: "Registrar movimiento o usar escáner",
        detail:
          "Pulsa «Nuevo movimiento», elige tipo, producto, bodegas, cantidad y motivo. «Escáner» enfoca el buscador para lector de barras.",
      },
      {
        title: "Procesar varios productos juntos",
        detail:
          "Usa «Carga masiva» para agregar múltiples filas y registrarlas en un solo envío.",
      },
      {
        title: "Imprimir comprobante o anular",
        detail:
          "Abre cualquier registro para imprimir su comprobante o anularlo manteniendo presionado; el stock se revierte sin borrar el historial.",
      },
    ],
  },
  {
    id: "personal",
    title: "Personal, roles y claves",
    shortTitle: "Personal y roles",
    modulePage: "personal",
    adminOnly: true,
    iconKey: "users",
    summary:
      "Directorio exclusivo de Administradores para crear cuentas, asignar roles y gestionar claves temporales.",
    adminNote:
      "Solo el rol Administrador accede a Personal. Los Empleados operan Inicio, Productos y Movimientos sin ver el directorio.",
    steps: [
      {
        title: "Dar de alta un colaborador",
        detail:
          "Pulsa «Agregar colaborador» e ingresa nombre, alias único, correo, rol y clave temporal obligatoria.",
      },
      {
        title: "Primer ingreso del colaborador",
        detail:
          "Al entrar con su clave temporal, stoNcks exige definir una contraseña personal antes de abrir los módulos.",
      },
      {
        title: "Auditar accesos y copiar datos",
        detail:
          "Filtra por Activos, Inactivos o Clave pendiente, y haz clic sobre alias o correo para copiarlos.",
      },
    ],
  },
  {
    id: "productividad",
    title: "Atajos y personalización",
    shortTitle: "Atajos y UI",
    iconKey: "sparkles",
    summary:
      "Navega más rápido con el teclado y adapta la apariencia visual de tu empresa.",
    shortcuts: [
      { keys: ["Ctrl", "K"], action: "Abrir paleta de comandos (⌘K en Mac)" },
      { keys: ["/"], action: "Enfocar buscador de la pantalla actual" },
      { keys: ["D"], action: "Alternar modo Claro / Oscuro" },
      { keys: ["?"], action: "Abrir o cerrar este manual" },
      { keys: ["Esc"], action: "Cerrar ventanas, paleta o tour guiado" },
      { keys: ["←", "→"], action: "Cambiar de paso durante el tour guiado" },
    ],
    adminNote:
      "Administradores: usa «Personalizar» para ajustar diseño, acento, logo, radios, densidad y cristal, o «Editar botones» para ocultar controles por módulo.",
  },
  {
    id: "faq",
    title: "Preguntas frecuentes",
    shortTitle: "Preguntas",
    iconKey: "help",
    summary:
      "Respuestas directas a las dudas más comunes durante la operación diaria.",
    faqs: [
      {
        q: "¿Por qué un movimiento anulado sigue visible en el historial?",
        a: "Para mantener la trazabilidad completa: queda marcado como ANULADO y el sistema revierte las unidades en bodega automáticamente.",
      },
      {
        q: "¿Por qué una cuenta nueva pide cambiar contraseña al entrar?",
        a: "Por seguridad, toda alta o restablecimiento con clave temporal obliga al usuario a elegir su contraseña personal en el primer acceso.",
      },
      {
        q: "¿Cómo se calculan las alertas de Stock bajo y Agotado?",
        a: "Con 0 unidades se marca Agotado (rojo); si es mayor a 0 pero igual o menor al stock mínimo del producto, aparece como Stock bajo (ámbar).",
      },
      {
        q: "¿Cómo repito la guía interactiva o guardo este manual?",
        a: "Usa «Guía interactiva» en este manual para repetir el tour, o «Imprimir / PDF» arriba para guardarlo o imprimirlo completo.",
      },
      {
        q: "¿Dónde se guardan Personalizar UI y el progreso del tour?",
        a: "Los ajustes visuales se guardan por empresa y el estado del recorrido por usuario en el almacenamiento local del navegador.",
      },
    ],
  },
]

export const AUTH_HELP_ITEMS: AuthHelpItem[] = [
  {
    id: "acceso-colaborador",
    pages: ["login", "cambiarClave"],
    tabLabel: "Ingresar",
    iconKey: "login",
    title: "Inicia sesión en tu empresa",
    subtitle: "Para cuentas activas o colaboradores creados por tu Administrador.",
    steps: [
      {
        lead: "Usuario o correo",
        detail: "Entra con tu alias (ej. agarcia.empresa) o tu correo registrado.",
      },
      {
        lead: "Clave temporal",
        detail: "Si tu cuenta es nueva, cambiarás la contraseña en el primer ingreso.",
      },
    ],
    quickFacts: [
      { label: "Formato", value: "alias.empresa" },
      { label: "Altas de equipo", value: "Módulo Personal" },
    ],
  },
  {
    id: "registro",
    pages: ["registro"],
    tabLabel: "Registro",
    iconKey: "building",
    title: "Crea tu empresa en 2 pasos",
    subtitle: "Usa la pestaña Registro si abres un espacio nuevo para tu negocio.",
    steps: [
      {
        lead: "Paso 1 · Identidad",
        detail: "Define tu nombre, empresa y usuario único con formato alias.empresa.",
      },
      {
        lead: "Paso 2 · Acceso",
        detail: "Ingresa tu correo y una contraseña de al menos 6 caracteres.",
      },
    ],
    quickFacts: [
      { label: "Usuario único", value: "alias.empresa" },
      { label: "Contraseña", value: "Mín. 6 caracteres" },
    ],
  },
  {
    id: "verificar",
    pages: ["verificar"],
    tabLabel: "Activar",
    iconKey: "shield",
    title: "Confirma el código de 6 dígitos",
    subtitle: "Último paso tras registrarte para activar tu cuenta.",
    steps: [
      {
        lead: "Captura el código",
        detail: "Escribe o pega los 6 dígitos; en modo local aparece en el aviso superior.",
      },
      {
        lead: "¿Expiró o no llegó?",
        detail: "Espera el contador y pulsa «Reenviar código» para generar otro.",
      },
    ],
    quickFacts: [
      { label: "Código", value: "6 dígitos" },
      { label: "Reenvío", value: "Cada 5 min" },
    ],
  },
  {
    id: "recuperar-clave",
    pages: ["recuperarClave"],
    tabLabel: "Recuperar",
    iconKey: "key",
    title: "Restablece tu contraseña",
    subtitle: "Desde «¿Olvidaste tu contraseña?» en Iniciar sesión.",
    steps: [
      {
        lead: "Solicita el código",
        detail: "Escribe tu usuario o correo para recibir un código de 6 dígitos.",
      },
      {
        lead: "Define tu nueva clave",
        detail: "Ingresa el código y elige una contraseña nueva de al menos 6 caracteres.",
      },
    ],
    quickFacts: [
      { label: "Vigencia", value: "15 min" },
      { label: "Reenvío", value: "Cada 60 s" },
    ],
  },
]
