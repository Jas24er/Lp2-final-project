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

export interface AuthHelpItem {
  id: string
  pages: PageKey[]
  badge: string
  title: string
  description: string
  bullets: string[]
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
        ? "Desde aquí te mueves al instante entre Inicio, Productos, Movimientos y Personal sin recargar la página."
        : "Desde aquí te mueves al instante entre Inicio, Productos y Movimientos sin recargar la página.",
    tip: (isAdmin) =>
      isAdmin
        ? "En escritorio puedes contraer la barra lateral o cambiarla a barra superior desde Personalizar UI."
        : "El módulo de Personal permanece oculto para cuentas de Empleado.",
    placement: "right",
  },
  {
    id: "command-palette",
    page: "home",
    moduleLabel: "Productividad",
    targets: ['[data-tour="sidebar-cmd"]', '[data-tour="topbar-cmd"]'],
    title: "Paleta de comandos rápida (⌘K)",
    description:
      "Abre un buscador universal para saltar de módulo, cambiar el tema claro/oscuro, abrir este manual o localizar un SKU directamente.",
    tip: "Presiona Ctrl + K (o Cmd + K en Mac) desde cualquier pantalla.",
    placement: "right",
  },
  {
    id: "home-kpis",
    page: "home",
    moduleLabel: "Inicio",
    slotId: "home-kpi-strip",
    targets: ['[data-tour="home-kpis"]'],
    title: "Indicadores clave de inventario",
    description:
      "Visualiza en un vistazo el stock total disponible, cuántos productos están en stock bajo, cuántos están agotados y la cobertura operativa.",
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
      "Consulta la distribución por categoría y tendencia de entradas/salidas. En Reposición prioritaria, pulsa «Reabastecer» para abrir Movimientos con el SKU y cantidad sugerida listos.",
    tip: "También puedes filtrar por categoría o cambiar el periodo (día, semana, mes) desde los selectores de las gráficas.",
    placement: "top",
  },
  {
    id: "prod-actions",
    page: "productos",
    moduleLabel: "Productos",
    targets: ['[data-tour="prod-actions"]'],
    title: "Catálogo, categorías y unidades",
    description:
      "Administra Categorías y Unidades de medida, exporta tu catálogo visible a CSV o registra nuevos productos con SKU, precio, imagen y stock mínimo.",
    tip: "Tip: crea primero tus Unidades y Categorías antes de dar de alta un nuevo SKU.",
    placement: "bottom",
  },
  {
    id: "prod-toolbar",
    page: "productos",
    moduleLabel: "Productos",
    targets: ['[data-tour="prod-toolbar"]'],
    title: "Buscador, filtros y vista dual",
    description:
      "Busca por nombre o SKU, filtra por categoría o estado (En stock, Stock bajo, Agotados) y alterna entre vista Catálogo en tarjetas o Tabla compacta.",
    tip: "Pulsa la tecla / fuera de campos de texto para enfocar el buscador al instante.",
    placement: "bottom",
  },
  {
    id: "mov-actions",
    page: "movimientos",
    moduleLabel: "Movimientos",
    targets: ['[data-tour="mov-actions"]'],
    title: "Kardex operativo y carga masiva",
    description:
      "Registra Entradas, Salidas, Transferencias entre bodegas y Ajustes. Usa «Carga masiva» para procesar varios artículos en lote FIFO o «Escáner» para lectores de barras.",
    tip: "Cada movimiento valida existencias y conserva saldo anterior y resultante para auditoría.",
    placement: "bottom",
  },
  {
    id: "mov-kpis-filters",
    page: "movimientos",
    moduleLabel: "Movimientos",
    slotId: "mov-kpi-strip",
    targets: ['[data-tour="mov-kpis"]', '[data-tour="mov-filters"]'],
    title: "Filtros rápidos, comprobante y anulación",
    description:
      "Haz clic en cualquier tarjeta KPI para filtrar por tipo de operación, o combina bodega y fecha abajo. Al abrir un registro puedes imprimir su comprobante o anularlo mediante contra-asiento.",
    tip: "Por integridad de auditoría, los movimientos nunca se borran: la anulación genera un contra-asiento.",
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
      "Como Administrador puedes crear cuentas para tu equipo asignando rol (Administrador o Empleado) y una clave temporal que deberán cambiar al primer ingreso.",
    placement: "bottom",
  },
  {
    id: "per-toolbar",
    page: "personal",
    moduleLabel: "Personal",
    adminOnly: true,
    targets: ['[data-tour="per-toolbar"]'],
    title: "Directorio, copia rápida y estado de acceso",
    description:
      "Filtra colaboradores activos, inactivos o con cambio de clave pendiente, busca por nombre, alias o correo, y haz clic en cualquier fila o tarjeta para gestionar su acceso.",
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
    title: "Personaliza la interfaz de tu empresa",
    description:
      "Como Administrador puedes abrir «Personalizar UI» (colores, logo propio, densidad, estilo de navegación) y activar «Editar botones» para ocultar o mostrar controles por módulo.",
    tip: "En diseño lateral encontrarás estas opciones en el menú de tu cuenta (abajo a la izquierda).",
    placement: "top",
  },
  {
    id: "help-entry",
    page: "current",
    moduleLabel: "Centro de Ayuda",
    targets: ['[data-tour="sidebar-help"]', '[data-tour="topbar-help"]'],
    title: "Manual de Uso y guía siempre disponibles",
    description:
      "Cuando necesites repasar un proceso, consultar atajos o imprimir el manual en PDF, abre «Manual / Ayuda» desde aquí, presiona la tecla ? o búscalo en ⌘K.",
    tip: "Desde el Manual puedes volver a ejecutar el tour completo o solo el de la pantalla actual.",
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
      "stoNcks centraliza el control de inventarios multiempresa con trazabilidad tipo Kardex FIFO, alertas de stock mínimo y gestión de personal por roles. Sigue este orden sugerido al estrenar tu empresa:",
    steps: [
      {
        title: "1. Configura Unidades de Medida y Categorías",
        detail:
          "En el módulo Productos abre «Unidades» (ej. Pieza, Caja, Kilogramo) y luego «Categorías» para asociar cada familia de producto con su unidad base.",
      },
      {
        title: "2. Registra tus Productos (SKU)",
        detail:
          "Pulsa «Agregar producto», define un código SKU único, precio, stock inicial, stock mínimo de alerta y opcionalmente una imagen.",
      },
      {
        title: "3. Opera el Kardex en Movimientos",
        detail:
          "Cada ingreso de mercancía, venta/despacho, transferencia entre bodegas o ajuste se registra como asiento en Movimientos (individual o Carga masiva).",
      },
      {
        title: "4. Monitorea alertas en Inicio",
        detail:
          "El panel principal calcula automáticamente existencias bajas o agotadas y ofrece el botón «Reabastecer» para generar una Entrada prellenada en un clic.",
      },
      {
        title: "5. Invita a tu equipo en Personal (solo Administradores)",
        detail:
          "Los administradores pueden dar de alta empleados en el módulo exclusivo de Personal con una clave temporal obligatoria que el usuario renovará al primer ingreso.",
      },
    ],
    highlights: [
      {
        label: "Navegación sin recargas",
        description:
          "Cambia entre Inicio, Productos, Movimientos y Personal desde la barra lateral, barra superior o barra flotante móvil.",
      },
      {
        label: "Temas Claro / Oscuro",
        description:
          "Alterna el modo visual desde el botón de tema o pulsando la tecla D.",
      },
    ],
  },
  {
    id: "inicio",
    title: "Inicio: Dashboard y Reposición Prioritaria",
    shortTitle: "Inicio (Dashboard)",
    modulePage: "home",
    iconKey: "home",
    summary:
      "Pantalla ejecutiva que resume la salud del inventario en tiempo real, la distribución por categoría, el flujo reciente de entradas vs salidas y los SKUs críticos.",
    highlights: [
      {
        label: "Banda de KPIs",
        description:
          "Muestra Stock disponible, Stock bajo (en o por debajo del mínimo), Agotados (0 unidades) y Salud operativa (% de cobertura).",
      },
      {
        label: "Distribución por categoría",
        description:
          "Gráfica de dona interactiva: haz clic en cualquier categoría de la leyenda para ocultarla o resaltarla, o usa el filtro superior por categoría.",
      },
      {
        label: "Tendencia de movimientos",
        description:
          "Comparativa de Entradas y Salidas filtrable por Último día, Última semana o Último mes, con series activables desde la leyenda.",
      },
      {
        label: "Reposición prioritaria",
        description:
          "Lista hasta 5 SKUs críticos ordenados por urgencia. Pulsar «Reabastecer» navega a Movimientos con el modal de Entrada prellenado con la cantidad sugerida.",
      },
    ],
    steps: [
      {
        title: "Reabastecer un SKU desde una alerta",
        detail:
          "En la tarjeta «Reposición prioritaria», ubica el producto marcado en ámbar o rojo y haz clic en «Reabastecer». Verifica bodega destino y confirma.",
      },
      {
        title: "Analizar un periodo específico",
        detail:
          "Usa el selector de periodo en la gráfica de Tendencia («Último día», «Última semana» o «Último mes») para contrastar picos de entrada y salida.",
      },
    ],
  },
  {
    id: "productos",
    title: "Productos, Categorías y Unidades",
    shortTitle: "Productos",
    modulePage: "productos",
    iconKey: "package",
    summary:
      "Módulo maestro del catálogo. Permite gestionar SKUs, configurar umbrales de stock mínimo, administrar familias de categorías y definir equivalencias de unidades de medida.",
    steps: [
      {
        title: "Crear o editar un producto",
        detail:
          "Usa «Agregar producto» para dar de alta un nuevo SKU. Para editarlo, haz clic sobre cualquier tarjeta del catálogo o fila de la tabla.",
      },
      {
        title: "Gestionar Categorías y Unidades",
        detail:
          "Los botones «Categorías» y «Unidades» en la cabecera abren sus sub-modales integrados para crear, editar o desactivar registros sin salir del módulo.",
      },
      {
        title: "Copiar SKU y exportar CSV",
        detail:
          "Haz clic sobre el código SKU en tarjetas o tabla para copiarlo al portapapeles. Usa «Exportar CSV» para descargar los productos visibles filtrados.",
      },
      {
        title: "Eliminación segura (mantener presionado)",
        detail:
          "Para evitar bajas accidentales, el botón de eliminar dentro del detalle exige mantener presionado ~1.5 segundos hasta completar la barra de confirmación.",
      },
    ],
    highlights: [
      {
        label: "Chips de estado rápido",
        description:
          "Filtra al instante entre Todos, En stock, Stock bajo y Agotados.",
      },
      {
        label: "Vista Catálogo y Tabla",
        description:
          "Alterna entre tarjetas visuales con fotografía del producto o tabla tabular densa.",
      },
    ],
  },
  {
    id: "movimientos",
    title: "Movimientos (Kardex FIFO y Carga Masiva)",
    shortTitle: "Movimientos",
    modulePage: "movimientos",
    iconKey: "arrows",
    summary:
      "Libro mayor auditable de inventario. Cada operación actualiza el stock disponible de forma atómica y guarda saldo anterior, saldo resultante, bodegas, motivo, lote y autor.",
    highlights: [
      {
        label: "Entrada",
        description:
          "Incrementa el stock en una bodega destino (compras, recepciones, inventario inicial).",
      },
      {
        label: "Salida",
        description:
          "Descuenta existencias de una bodega origen (ventas, entregas internas, consumos).",
      },
      {
        label: "Transferencia",
        description:
          "Registra traslado entre bodega de origen y bodega destino con referencia trazable.",
      },
      {
        label: "Ajuste",
        description:
          "Regulariza diferencias encontradas durante conteos cíclicos o auditorías físicas.",
      },
    ],
    steps: [
      {
        title: "Registrar movimiento unitario o con lector",
        detail:
          "Pulsa «Nuevo movimiento», elige tipo, producto, bodegas, cantidad y motivo (opcionalmente lote y foto evidencia). El botón «Escáner» enfoca el buscador para pistolas de código de barras.",
      },
      {
        title: "Carga masiva en lote FIFO",
        detail:
          "Abre «Carga masiva» para agregar múltiples filas de productos y procesarlas en orden FIFO en un solo envío.",
      },
      {
        title: "Comprobante imprimible y anulación por contra-asiento",
        detail:
          "Haz clic en cualquier movimiento para abrir su comprobante, imprimirlo o anularlo manteniendo presionado. Anular genera un contra-asiento que revierte el saldo sin borrar el historial.",
      },
    ],
  },
  {
    id: "personal",
    title: "Personal, Roles y Claves Temporales",
    shortTitle: "Personal y Roles",
    modulePage: "personal",
    adminOnly: true,
    iconKey: "users",
    summary:
      "Módulo exclusivo para Administradores. Permite gestionar el directorio organizacional de usuarios de la empresa, sus roles y el restablecimiento de claves temporales.",
    adminNote:
      "El acceso a Personal está restringido exclusivamente al rol Administrador. Las cuentas con rol Empleado operan sobre Inicio, Productos y Movimientos sin acceso al directorio ni a la gestión de usuarios.",
    steps: [
      {
        title: "Alta de colaborador con clave temporal",
        detail:
          "Como Administrador, pulsa «Agregar colaborador», ingresa nombre completo, alias único, correo, rol y clave temporal. La cuenta se crea con cambio de clave obligatorio.",
      },
      {
        title: "Flujo de primer ingreso del empleado",
        detail:
          "Al iniciar sesión con su clave temporal, stoNcks redirige automáticamente a la pantalla de Cambio de Clave antes de habilitar el acceso a los módulos.",
      },
      {
        title: "Filtros y copia rápida",
        detail:
          "Usa los chips Activos, Inactivos y Clave pendiente para auditar quién falta por renovar su contraseña, o haz clic en alias/correo para copiarlos.",
      },
    ],
  },
  {
    id: "productividad",
    title: "Atajos de Teclado y Personalización",
    shortTitle: "Atajos y UI",
    iconKey: "sparkles",
    summary:
      "Herramientas integradas para navegar sin soltar el teclado y adaptar la apariencia visual de stoNcks a la identidad de tu empresa.",
    shortcuts: [
      { keys: ["Ctrl", "K"], action: "Abrir Paleta de comandos (⌘K en Mac)" },
      { keys: ["/"], action: "Enfocar el buscador de Productos, Movimientos o Personal" },
      { keys: ["D"], action: "Alternar entre modo Claro y modo Oscuro" },
      { keys: ["?"], action: "Abrir o cerrar este Manual de Uso" },
      { keys: ["Esc"], action: "Cerrar ventanas, paleta o salir de la guía interactiva" },
      { keys: ["←", "→"], action: "Retroceder o avanzar pasos durante el Tour guiado" },
    ],
    adminNote:
      "Los Administradores cuentan además con «Personalizar UI» (diseño lateral o barra superior, color de acento, logotipo de empresa, radios, densidad e intensidad del cristal) y «Editar botones» para ocultar o mostrar botones específicos por módulo.",
  },
  {
    id: "faq",
    title: "Preguntas Frecuentes (FAQ)",
    shortTitle: "Preguntas (FAQ)",
    iconKey: "help",
    summary:
      "Respuestas rápidas a las dudas más habituales durante la operación diaria y la revisión del sistema.",
    faqs: [
      {
        q: "¿Por qué al anular un movimiento sigue apareciendo en el listado?",
        a: "stoNcks implementa trazabilidad contable de inventario: en lugar de eliminar registros históricos, marca el movimiento como ANULADO y registra un contra-asiento que restaura las unidades en bodega.",
      },
      {
        q: "¿Por qué una cuenta nueva pide cambiar la contraseña apenas entra?",
        a: "Cuando un Administrador da de alta un colaborador (o marca restablecer clave), se activa el bloqueo de clave temporal por seguridad hasta que el usuario defina su contraseña personal.",
      },
      {
        q: "¿Cómo calcula stoNcks los avisos de «Stock bajo» y «Agotado»?",
        a: "Si el Stock disponible llega a 0 se marca como Agotado (rojo). Si es mayor a 0 pero menor o igual al Stock mínimo configurado en el producto, aparece como Stock bajo (ámbar).",
      },
      {
        q: "¿Cómo puedo volver a ver la guía interactiva automática o guardar este manual?",
        a: "Desde este mismo diálogo puedes pulsar «Tour completo» o «Tour de esta pantalla», y también usar «Imprimir / PDF» para guardar o entregar el manual completo.",
      },
      {
        q: "¿Dónde se guardan los cambios de Personalizar UI y el progreso de la guía?",
        a: "Las preferencias visuales se guardan por empresa y el estado de la guía se guarda por empresa y usuario en el almacenamiento local del navegador.",
      },
    ],
  },
]

export const AUTH_HELP_ITEMS: AuthHelpItem[] = [
  {
    id: "registro",
    pages: ["registro"],
    badge: "Empresa nueva",
    title: "1. Registra tu empresa y administrador",
    description:
      "Usa la pestaña «Registro» si estás creando un espacio nuevo para tu negocio o proyecto.",
    bullets: [
      "El sistema crea tu Empresa y te asigna automáticamente el rol Administrador.",
      "Tu alias debe ser único y la contraseña requiere al menos 6 caracteres.",
    ],
  },
  {
    id: "verificar",
    pages: ["verificar"],
    badge: "Activación",
    title: "2. Confirma el código de 6 dígitos",
    description:
      "Al terminar el registro recibirás un código de verificación de 6 dígitos para activar la cuenta.",
    bullets: [
      "En entorno local/demo el código aparece visible en un aviso informativo superior.",
      "Si el código expira o no llega, espera el contador y usa «Reenviar código» (cada 5 minutos).",
    ],
  },
  {
    id: "acceso-colaborador",
    pages: ["login", "cambiarClave"],
    badge: "Ingreso y equipo",
    title: "3. Inicia sesión o activa clave temporal",
    description:
      "Las cuentas de colaboradores las crea el Administrador dentro del módulo Personal.",
    bullets: [
      "Puedes entrar escribiendo tu alias o tu correo electrónico.",
      "Si recibiste una clave temporal, al ingresar pasarás primero por la pantalla de cambio de contraseña obligatorio.",
    ],
  },
]
