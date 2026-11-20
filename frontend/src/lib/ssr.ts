export type PageKey =
  | "login"
  | "registro"
  | "verificar"
  | "recuperarClave"
  | "cambiarClave"
  | "home"
  | "productos"
  | "movimientos"
  | "personal"

export interface UsuarioSession {
  nombreCompleto: string
  nombreRol: string
  nombreEmpresa: string
  alias: string
}

export interface CategoriaItem {
  id: string
  nombre: string
  descripcion: string
  idUnidadMedida: string
  nombreUnidad: string
  simboloUnidad: string
}

export interface UnidadItem {
  id: string
  nombre: string
  simbolo: string
  unidadBase: string
  valorEquivalente: string
}

export interface ProductoItem {
  id: string
  codigoSKU: string
  nombre: string
  descripcion: string
  idCategoria: string
  nombreCategoria: string
  precio: string
  stockDisponible: number
  stockMinimo: number
  rutaImagen: string
}

export interface MovimientoItem {
  id: string
  fechaHora: string
  referencia: string
  tipoMovimiento: string
  nombreProducto: string
  codigoSKU: string
  bodegaOrigen: string
  bodegaDestino: string
  saldoAnterior: number
  cantidad: number
  saldoResultante: number
  nombreUsuarioAutor: string
  motivo: string
  loteVencimiento: string
  rutaEvidencia: string
  estado: string
}

export interface PersonalItem {
  id: string
  nombreCompleto: string
  alias: string
  correo: string
  idRol: string
  nombreRol: string
  actividad: string
  resetearClave: boolean
}

export interface RolItem {
  id: string
  nombre: string
}

export interface EmpleadoHome {
  nombre: string
  rol: string
  actividad: string
}

export interface PastelPoint {
  categoria: string
  stockCategoria: number
  porcentaje: number
}

export interface TendenciaPoint {
  fecha: string
  entradas: number
  salidas: number
}

export interface SsrPayload {
  page: PageKey
  ctx: string
  usuario: UsuarioSession
  error: string
  exito: string
  flashSuccess: string
  flashError: string
  verificado: boolean
  claveActualizada: boolean
  codigoDemo: string
  aliasPendiente: string
  ultimoEnvioMs: number
  pasoRecuperacion: "solicitar" | "restablecer"
  identificadorRecuperacion: string
  correoEnmascarado: string
  regDraft: {
    nombre: string
    empresa: string
    aliasPrefijo: string
    empresaSlug: string
    correo: string
    paso: 1 | 2
  }
  periodo: string
  idCategoriaFiltro: string
  resumenStock: {
    stockTotal: number
    stockBajo: number
    agotados: number
  }
  pastel: PastelPoint[]
  tendencia: TendenciaPoint[]
  empleados: EmpleadoHome[]
  vista: string
  buscar: string
  openModal: string
  fecha: string
  bodega: string
  tipo: string
  cntEntradas: number
  cntSalidas: number
  cntTransf: number
  cntAjustes: number
  productos: ProductoItem[]
  categorias: CategoriaItem[]
  unidades: UnidadItem[]
  movimientos: MovimientoItem[]
  personal: PersonalItem[]
  roles: RolItem[]
}

function attr(el: Element, name: string): string {
  return el.getAttribute(name) ?? ""
}

function numAttr(el: Element, name: string): number {
  const n = Number(el.getAttribute(name) ?? "0")
  return Number.isFinite(n) ? n : 0
}

function parseJsonScript<T>(id: string, doc: Document = document): T[] {
  const el = doc.getElementById(id)
  if (!el || !el.textContent) return []
  try {
    const parsed = JSON.parse(el.textContent)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function parseProductosFromDocument(doc: Document): ProductoItem[] {
  return Array.from(doc.querySelectorAll('[data-item="producto"]')).map((el) => ({
    id: attr(el, "data-id"),
    codigoSKU: attr(el, "data-sku"),
    nombre: attr(el, "data-nombre"),
    descripcion: attr(el, "data-descripcion"),
    idCategoria: attr(el, "data-id-categoria"),
    nombreCategoria: attr(el, "data-nombre-categoria"),
    precio: attr(el, "data-precio"),
    stockDisponible: numAttr(el, "data-stock-disp"),
    stockMinimo: numAttr(el, "data-stock-min"),
    rutaImagen: attr(el, "data-imagen"),
  }))
}

function buildPreviewPayload(pageParam: string | null): SsrPayload | null {
  if (!pageParam && !import.meta.env.DEV) return null
  const validPages: PageKey[] = [
    "login",
    "registro",
    "verificar",
    "recuperarClave",
    "cambiarClave",
    "home",
    "productos",
    "movimientos",
    "personal",
  ]
  const page: PageKey = validPages.includes(pageParam as PageKey)
    ? (pageParam as PageKey)
    : "home"
  const pasoParam = new URLSearchParams(window.location.search).get("paso")

  const productos: ProductoItem[] = [
    {
      id: "p-1",
      codigoSKU: "ELC-MON-27U",
      nombre: 'Monitor Studio 27" 4K USB-C',
      descripcion: "Panel IPS antirreflejo 60Hz con calibración de fábrica.",
      idCategoria: "c-1",
      nombreCategoria: "Electrónica",
      precio: "7890.00",
      stockDisponible: 42,
      stockMinimo: 10,
      rutaImagen: "",
    },
    {
      id: "p-2",
      codigoSKU: "PER-TEC-75M",
      nombre: "Teclado Mecánico Low-Profile 75%",
      descripcion: "Chasis CNC de aluminio anodizado con switches táctiles.",
      idCategoria: "c-2",
      nombreCategoria: "Periféricos",
      precio: "2450.00",
      stockDisponible: 5,
      stockMinimo: 12,
      rutaImagen: "",
    },
    {
      id: "p-3",
      codigoSKU: "RED-SWT-24G",
      nombre: "Switch Administrable 24P PoE+",
      descripcion: "24 puertos Gigabit + 4 uplinks SFP+ 10G sin ventilador.",
      idCategoria: "c-3",
      nombreCategoria: "Redes",
      precio: "9600.00",
      stockDisponible: 0,
      stockMinimo: 6,
      rutaImagen: "",
    },
    {
      id: "p-4",
      codigoSKU: "CAB-USBC-2M",
      nombre: "Cable USB-C 240W Trenzado 2m",
      descripcion: "Certificación Power Delivery 3.1 y transferencia 40Gbps.",
      idCategoria: "c-4",
      nombreCategoria: "Cableado",
      precio: "420.00",
      stockDisponible: 4,
      stockMinimo: 25,
      rutaImagen: "",
    },
    {
      id: "p-5",
      codigoSKU: "ALM-EST-IND",
      nombre: "Estantería Modular Acero 5 Niveles",
      descripcion: "Capacidad 350 kg por entrepaño, recubrimiento epóxico.",
      idCategoria: "c-5",
      nombreCategoria: "Almacenaje",
      precio: "4150.00",
      stockDisponible: 19,
      stockMinimo: 5,
      rutaImagen: "",
    },
    {
      id: "p-6",
      codigoSKU: "DOC-THB-DOCK",
      nombre: "Hub Thunderbolt 4 12-en-1",
      descripcion: "Carga PD 96W, doble DisplayPort 4K y Ethernet 2.5GbE.",
      idCategoria: "c-2",
      nombreCategoria: "Periféricos",
      precio: "5390.00",
      stockDisponible: 0,
      stockMinimo: 4,
      rutaImagen: "",
    },
  ]

  const rolParam = new URLSearchParams(window.location.search).get("rol")
  const isEmpleadoPreview = rolParam?.trim().toLowerCase() === "empleado"

  return {
    page,
    ctx: "",
    usuario: {
      nombreCompleto: isEmpleadoPreview ? "Carlos Vega Soto" : "Elena Ríos Mendoza",
      nombreRol: isEmpleadoPreview ? "Empleado" : "Administrador",
      nombreEmpresa: "Norte Logística S.A.",
      alias: isEmpleadoPreview ? "cvega" : "erios",
    },
    error: "",
    exito: "",
    flashSuccess: "",
    flashError: "",
    verificado: true,
    claveActualizada: false,
    codigoDemo: "482910",
    aliasPendiente: "erios",
    ultimoEnvioMs: Date.now() - 25000,
    pasoRecuperacion: pasoParam === "restablecer" ? "restablecer" : "solicitar",
    identificadorRecuperacion: "erios",
    correoEnmascarado: "el***@nortelogistica.mx",
    regDraft: {
      nombre: "",
      empresa: "",
      aliasPrefijo: "",
      empresaSlug: "",
      correo: "",
      paso: 1,
    },
    periodo: "semana",
    idCategoriaFiltro: "",
    resumenStock: {
      stockTotal: 70,
      stockBajo: 2,
      agotados: 2,
    },
    pastel: [
      { categoria: "Electrónica", stockCategoria: 42, porcentaje: 44 },
      { categoria: "Periféricos", stockCategoria: 18, porcentaje: 19 },
      { categoria: "Almacenaje", stockCategoria: 19, porcentaje: 20 },
      { categoria: "Cableado", stockCategoria: 10, porcentaje: 11 },
      { categoria: "Redes", stockCategoria: 6, porcentaje: 6 },
    ],
    tendencia: [
      { fecha: "Lun", entradas: 28, salidas: 14 },
      { fecha: "Mar", entradas: 19, salidas: 22 },
      { fecha: "Mié", entradas: 34, salidas: 18 },
      { fecha: "Jue", entradas: 42, salidas: 27 },
      { fecha: "Vie", entradas: 31, salidas: 24 },
      { fecha: "Sáb", entradas: 16, salidas: 9 },
    ],
    empleados: isEmpleadoPreview
      ? []
      : [
          { nombre: "Elena Ríos Mendoza", rol: "Administrador", actividad: "Activo" },
          { nombre: "Carlos Vega", rol: "Jefe de Bodega", actividad: "Activo" },
          { nombre: "Lucía Paredes", rol: "Operador", actividad: "Activo" },
          { nombre: "Mateo Navarro", rol: "Auditor", actividad: "Inactivo" },
        ],
    vista: "",
    buscar: "",
    openModal: "",
    fecha: "",
    bodega: "",
    tipo: "",
    cntEntradas: 24,
    cntSalidas: 18,
    cntTransf: 7,
    cntAjustes: 3,
    productos,
    categorias: [
      {
        id: "c-1",
        nombre: "Electrónica",
        descripcion: "Monitores y cómputo",
        idUnidadMedida: "u-1",
        nombreUnidad: "Pieza",
        simboloUnidad: "pza",
      },
      {
        id: "c-2",
        nombre: "Periféricos",
        descripcion: "Teclados, docks y accesorios",
        idUnidadMedida: "u-1",
        nombreUnidad: "Pieza",
        simboloUnidad: "pza",
      },
      {
        id: "c-3",
        nombre: "Redes",
        descripcion: "Switching y conectividad",
        idUnidadMedida: "u-1",
        nombreUnidad: "Pieza",
        simboloUnidad: "pza",
      },
      {
        id: "c-4",
        nombre: "Cableado",
        descripcion: "Cables de energía y datos",
        idUnidadMedida: "u-1",
        nombreUnidad: "Pieza",
        simboloUnidad: "pza",
      },
      {
        id: "c-5",
        nombre: "Almacenaje",
        descripcion: "Racks y mobiliario",
        idUnidadMedida: "u-2",
        nombreUnidad: "Unidad",
        simboloUnidad: "u",
      },
    ],
    unidades: [
      {
        id: "u-1",
        nombre: "Pieza",
        simbolo: "pza",
        unidadBase: "Unidad",
        valorEquivalente: "1",
      },
      {
        id: "u-2",
        nombre: "Caja master (12)",
        simbolo: "cja",
        unidadBase: "Pieza",
        valorEquivalente: "12",
      },
    ],
    movimientos: [
      {
        id: "m-1",
        fechaHora: "2026-11-15 09:42",
        referencia: "KDX-2026-0841",
        tipoMovimiento: "ENTRADA",
        nombreProducto: 'Monitor Studio 27" 4K USB-C',
        codigoSKU: "ELC-MON-27U",
        bodegaOrigen: "",
        bodegaDestino: "Bodega Central Norte",
        saldoAnterior: 28,
        cantidad: 14,
        saldoResultante: 42,
        nombreUsuarioAutor: "Elena Ríos Mendoza",
        motivo: "Recepción orden de compra #OC-419",
        loteVencimiento: "LOTE-2026-11A",
        rutaEvidencia: "",
        estado: "COMPLETADO",
      },
      {
        id: "m-2",
        fechaHora: "2026-11-15 08:15",
        referencia: "KDX-2026-0840",
        tipoMovimiento: "TRANSFERENCIA",
        nombreProducto: "Teclado Mecánico Low-Profile 75%",
        codigoSKU: "PER-TEC-75M",
        bodegaOrigen: "Bodega Central Norte",
        bodegaDestino: "Sucursal Centro",
        saldoAnterior: 13,
        cantidad: 8,
        saldoResultante: 5,
        nombreUsuarioAutor: "Carlos Vega",
        motivo: "Reposición mostrador centro",
        loteVencimiento: "",
        rutaEvidencia: "",
        estado: "COMPLETADO",
      },
      {
        id: "m-3",
        fechaHora: "2026-11-14 17:30",
        referencia: "KDX-2026-0839",
        tipoMovimiento: "SALIDA",
        nombreProducto: "Switch Administrable 24P PoE+",
        codigoSKU: "RED-SWT-24G",
        bodegaOrigen: "Bodega Central Norte",
        bodegaDestino: "",
        saldoAnterior: 6,
        cantidad: 6,
        saldoResultante: 0,
        nombreUsuarioAutor: "Lucía Paredes",
        motivo: "Despacho proyecto infraestructura",
        loteVencimiento: "LOTE-2026-09C",
        rutaEvidencia: "",
        estado: "COMPLETADO",
      },
      {
        id: "m-4",
        fechaHora: "2026-11-14 13:05",
        referencia: "KDX-2026-0838",
        tipoMovimiento: "AJUSTE",
        nombreProducto: "Cable USB-C 240W Trenzado 2m",
        codigoSKU: "CAB-USBC-2M",
        bodegaOrigen: "Bodega Sur",
        bodegaDestino: "Bodega Sur",
        saldoAnterior: 6,
        cantidad: 2,
        saldoResultante: 4,
        nombreUsuarioAutor: "Elena Ríos Mendoza",
        motivo: "Corrección por conteo cíclico",
        loteVencimiento: "",
        rutaEvidencia: "",
        estado: "ANULADO",
      },
    ],
    personal: [
      {
        id: "e-1",
        nombreCompleto: "Elena Ríos Mendoza",
        alias: "erios",
        correo: "elena.rios@nortelogistica.mx",
        idRol: "r-1",
        nombreRol: "Administrador",
        actividad: "Activo",
        resetearClave: false,
      },
      {
        id: "e-2",
        nombreCompleto: "Carlos Vega Soto",
        alias: "cvega",
        correo: "carlos.vega@nortelogistica.mx",
        idRol: "r-2",
        nombreRol: "Jefe de Bodega",
        actividad: "Activo",
        resetearClave: false,
      },
      {
        id: "e-3",
        nombreCompleto: "Lucía Paredes Gil",
        alias: "lparedes",
        correo: "lucia.paredes@nortelogistica.mx",
        idRol: "r-3",
        nombreRol: "Operador",
        actividad: "Activo",
        resetearClave: false,
      },
      {
        id: "e-4",
        nombreCompleto: "Mateo Navarro Cruz",
        alias: "mnavarro",
        correo: "mateo.navarro@nortelogistica.mx",
        idRol: "r-4",
        nombreRol: "Auditor",
        actividad: "Inactivo",
        resetearClave: true,
      },
    ],
    roles: [
      { id: "r-1", nombre: "Administrador" },
      { id: "r-2", nombre: "Jefe de Bodega" },
      { id: "r-3", nombre: "Operador" },
      { id: "r-4", nombre: "Auditor" },
    ],
  }
}

export function readSsrPayload(doc: Document = document): SsrPayload | null {
  const root = doc.getElementById("stoncks-ssr")
  if (!root) {
    const params = new URLSearchParams(window.location.search)
    return buildPreviewPayload(params.get("page"))
  }

  const items = (kind: string) =>
    Array.from(root.querySelectorAll(`[data-item="${kind}"]`))

  return {
    page: (attr(root, "data-page") || "login") as PageKey,
    ctx: attr(root, "data-ctx"),
    usuario: {
      nombreCompleto: attr(root, "data-user-nombre"),
      nombreRol: attr(root, "data-user-rol"),
      nombreEmpresa: attr(root, "data-user-empresa"),
      alias: attr(root, "data-user-alias"),
    },
    error: attr(root, "data-error"),
    exito: attr(root, "data-exito"),
    flashSuccess: attr(root, "data-flash-success"),
    flashError: attr(root, "data-flash-error"),
    verificado: attr(root, "data-verificado") === "1",
    claveActualizada: attr(root, "data-clave-actualizada") === "1",
    codigoDemo: attr(root, "data-codigo-demo"),
    aliasPendiente: attr(root, "data-alias-pendiente"),
    ultimoEnvioMs: numAttr(root, "data-ultimo-envio"),
    pasoRecuperacion:
      attr(root, "data-paso-recuperacion") === "restablecer"
        ? "restablecer"
        : "solicitar",
    identificadorRecuperacion: attr(root, "data-identificador-recuperacion"),
    correoEnmascarado: attr(root, "data-correo-enmascarado"),
    regDraft: {
      nombre: attr(root, "data-reg-nombre"),
      empresa: attr(root, "data-reg-empresa"),
      aliasPrefijo: attr(root, "data-reg-alias-prefijo"),
      empresaSlug: attr(root, "data-reg-empresa-slug"),
      correo: attr(root, "data-reg-correo"),
      paso: attr(root, "data-reg-paso") === "2" ? 2 : 1,
    },
    periodo: attr(root, "data-periodo") || "mes",
    idCategoriaFiltro: attr(root, "data-cat-filtro"),
    resumenStock: {
      stockTotal: numAttr(root, "data-stock-total"),
      stockBajo: numAttr(root, "data-stock-bajo"),
      agotados: numAttr(root, "data-stock-agotados"),
    },
    pastel: parseJsonScript<PastelPoint>("stoncks-pastel-json", doc),
    tendencia: parseJsonScript<TendenciaPoint>("stoncks-tendencia-json", doc),
    empleados: items("empleado").map((el) => ({
      nombre: attr(el, "data-nombre"),
      rol: attr(el, "data-rol"),
      actividad: attr(el, "data-actividad"),
    })),
    vista: attr(root, "data-vista") || "catalogo",
    buscar: attr(root, "data-buscar"),
    openModal: attr(root, "data-open-modal"),
    fecha: attr(root, "data-fecha"),
    bodega: attr(root, "data-bodega"),
    tipo: attr(root, "data-tipo"),
    cntEntradas: numAttr(root, "data-cnt-entradas"),
    cntSalidas: numAttr(root, "data-cnt-salidas"),
    cntTransf: numAttr(root, "data-cnt-transf"),
    cntAjustes: numAttr(root, "data-cnt-ajustes"),
    productos: items("producto").map((el) => ({
      id: attr(el, "data-id"),
      codigoSKU: attr(el, "data-sku"),
      nombre: attr(el, "data-nombre"),
      descripcion: attr(el, "data-descripcion"),
      idCategoria: attr(el, "data-id-categoria"),
      nombreCategoria: attr(el, "data-nombre-categoria"),
      precio: attr(el, "data-precio"),
      stockDisponible: numAttr(el, "data-stock-disp"),
      stockMinimo: numAttr(el, "data-stock-min"),
      rutaImagen: attr(el, "data-imagen"),
    })),
    categorias: items("categoria").map((el) => ({
      id: attr(el, "data-id"),
      nombre: attr(el, "data-nombre"),
      descripcion: attr(el, "data-descripcion"),
      idUnidadMedida: attr(el, "data-id-unidad"),
      nombreUnidad: attr(el, "data-nombre-unidad"),
      simboloUnidad: attr(el, "data-simbolo-unidad"),
    })),
    unidades: items("unidad").map((el) => ({
      id: attr(el, "data-id"),
      nombre: attr(el, "data-nombre"),
      simbolo: attr(el, "data-simbolo"),
      unidadBase: attr(el, "data-base"),
      valorEquivalente: attr(el, "data-equivalente"),
    })),
    movimientos: items("movimiento").map((el) => ({
      id: attr(el, "data-id"),
      fechaHora: attr(el, "data-fecha"),
      referencia: attr(el, "data-referencia"),
      tipoMovimiento: attr(el, "data-tipo"),
      nombreProducto: attr(el, "data-producto"),
      codigoSKU: attr(el, "data-sku"),
      bodegaOrigen: attr(el, "data-origen"),
      bodegaDestino: attr(el, "data-destino"),
      saldoAnterior: numAttr(el, "data-saldo-ant"),
      cantidad: numAttr(el, "data-cantidad"),
      saldoResultante: numAttr(el, "data-saldo-res"),
      nombreUsuarioAutor: attr(el, "data-autor"),
      motivo: attr(el, "data-motivo"),
      loteVencimiento: attr(el, "data-lote"),
      rutaEvidencia: attr(el, "data-evidencia"),
      estado: attr(el, "data-estado"),
    })),
    personal: items("personal").map((el) => ({
      id: attr(el, "data-id"),
      nombreCompleto: attr(el, "data-nombre"),
      alias: attr(el, "data-alias"),
      correo: attr(el, "data-correo"),
      idRol: attr(el, "data-id-rol"),
      nombreRol: attr(el, "data-nombre-rol"),
      actividad: attr(el, "data-actividad"),
      resetearClave: attr(el, "data-resetear") === "true",
    })),
    roles: items("rol").map((el) => ({
      id: attr(el, "data-id"),
      nombre: attr(el, "data-nombre"),
    })),
  }
}
