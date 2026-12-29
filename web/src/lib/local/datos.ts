// Datos iniciales del modo prototipo: catálogos (basados en supabase/seed.sql) y
// tres cuentas de ejemplo para recorrer la app sin servidor.
import { hoyRD, sumarDias } from '../fechas'

export type Fila = Record<string, unknown> & { id: string }

export const TABLAS = [
  'perfiles',
  'cultivos',
  'tipos_labor',
  'unidades',
  'fincas',
  'lotes',
  'tareas',
  'costos',
  'cosechas',
  'ventas',
  'mercado_publicaciones',
  'mercado_pedidos',
  'mercado_logistica',
] as const
export type Tabla = (typeof TABLAS)[number]

export interface BaseLocal {
  usuarios: { id: string; email: string }[]
  sesion: string | null
  tablas: Record<Tabla, Fila[]>
}

export const CUENTAS_EJEMPLO = [
  { id: 'ej-productor', email: 'productor@ejemplo.com', nombre: 'Productor', rol: 'productor' },
  { id: 'ej-comprador', email: 'comprador@ejemplo.com', nombre: 'Comprador', rol: 'comprador' },
  { id: 'ej-certic', email: 'equipo@ejemplo.com', nombre: 'Equipo Certic', rol: 'admin' },
] as const

const LABORES_BANANO = [
  'deshije',
  'deshoje',
  'desflore',
  'embolse',
  'apuntalamiento',
  'fertilización',
  'fumigación',
  'control de malezas',
  'riego',
  'drenaje',
  'cosecha',
]
const LABORES_GENERALES = ['siembra', 'otro']

export function baseInicial(): BaseLocal {
  const hoy = hoyRD()
  const ahora = new Date().toISOString()
  const comunes = { created_at: ahora, updated_at: ahora, deleted_at: null, revision: 1 }
  const deFinca = { ...comunes, productor_id: 'ej-productor', finca_id: 'ej-finca' }
  const publicacion = {
    ...comunes,
    operacion: 'venta',
    moneda: 'DOP',
    provincia: 'Valverde',
    municipio: 'Mao',
    contacto_nombre: null,
    contacto_whatsapp: null,
    detalles: {},
    estado: 'activa',
  }
  const labor = {
    ...deFinca,
    descripcion: null,
    estado: 'pendiente',
    recurrencia_dias: null,
    serie_id: null,
    completada_at: null,
  }

  return {
    usuarios: CUENTAS_EJEMPLO.map(({ id, email }) => ({ id, email })),
    sesion: null,
    tablas: {
      perfiles: CUENTAS_EJEMPLO.map(({ id, nombre, rol }) => ({ id, nombre, rol })),
      cultivos: ['arroz', 'banano', 'cacao', 'otro', 'plátano'].map((nombre) => ({
        id: `cultivo-${nombre}`,
        nombre,
      })),
      tipos_labor: [...LABORES_BANANO, ...LABORES_GENERALES].map((nombre, i) => ({
        id: `labor-${nombre}`,
        cultivo_id: null,
        nombre,
        frecuencia_sugerida_dias: null,
        orden: i + 1,
        activo: true,
      })),
      unidades: [
        { id: 'caja', nombre: 'Caja', tipo: 'conteo' },
        { id: 'racimo', nombre: 'Racimo', tipo: 'conteo' },
        { id: 'quintal', nombre: 'Quintal', tipo: 'peso' },
        { id: 'libra', nombre: 'Libra', tipo: 'peso' },
        { id: 'kg', nombre: 'Kilogramo', tipo: 'peso' },
      ],
      fincas: [
        {
          ...comunes,
          id: 'ej-finca',
          productor_id: 'ej-productor',
          nombre: 'Finca de ejemplo',
          cultivo_id: 'cultivo-banano',
          area_declarada_tareas: 50,
          area_m2: 31443,
          area_tareas: 50,
          metodo_captura: 'declarada',
        },
      ],
      lotes: [
        {
          ...deFinca,
          id: 'ej-lote',
          nombre: 'Lote norte',
          cultivo_id: null,
          area_declarada_tareas: 20,
          area_m2: 12577.2,
          metodo_captura: 'declarada',
        },
      ],
      tareas: [
        {
          ...labor,
          id: 'ej-tarea-1',
          lote_id: 'ej-lote',
          tipo_labor_id: 'labor-deshoje',
          titulo: 'Deshoje del lote norte',
          fecha_programada: hoy,
          recurrencia_dias: 7,
        },
        {
          ...labor,
          id: 'ej-tarea-2',
          lote_id: null,
          tipo_labor_id: 'labor-riego',
          titulo: 'Riego general',
          fecha_programada: sumarDias(hoy, 2),
        },
      ],
      costos: [
        {
          ...deFinca,
          id: 'ej-costo',
          lote_id: 'ej-lote',
          tarea_id: null,
          categoria: 'insumo',
          descripcion: 'Abono',
          monto: 8500,
          fecha: sumarDias(hoy, -3),
        },
      ],
      cosechas: [
        {
          ...deFinca,
          id: 'ej-cosecha',
          lote_id: 'ej-lote',
          fecha: sumarDias(hoy, -2),
          cantidad: 120,
          unidad_id: 'caja',
          cinta: 'Azul',
        },
      ],
      ventas: [
        {
          ...deFinca,
          id: 'ej-venta',
          cosecha_id: 'ej-cosecha',
          comprador: 'Exportadora de ejemplo',
          cantidad: 100,
          unidad_id: 'caja',
          precio_unitario: 450,
          total: 45000,
          fecha: sumarDias(hoy, -1),
          monto_cobrado: 20000,
          fecha_ultimo_cobro: sumarDias(hoy, -1),
        },
      ],
      mercado_publicaciones: [
        {
          ...publicacion,
          id: 'ej-pub-1',
          vendedor_id: 'ej-productor',
          tipo: 'producto',
          titulo: 'Banano verde (ejemplo)',
          descripcion: 'Publicación de ejemplo para probar el mercado.',
          categoria: 'Banano',
          precio: 450,
          unidad: 'caja',
          cantidad_disponible: 80,
        },
        {
          ...publicacion,
          id: 'ej-pub-2',
          vendedor_id: 'ej-comprador',
          tipo: 'agroquimico',
          titulo: 'Abono orgánico (ejemplo)',
          descripcion: 'Publicación de ejemplo para probar el mercado.',
          categoria: 'Abono',
          precio: 950,
          unidad: 'saco',
          cantidad_disponible: 40,
        },
      ],
      mercado_pedidos: [],
      mercado_logistica: [],
    },
  }
}
