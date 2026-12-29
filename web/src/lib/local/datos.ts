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
  'otro',
]
const LABORES_GENERALES = [
  'siembra',
  'fertilización',
  'fumigación',
  'riego',
  'control de malezas',
  'cosecha',
  'otro',
]

// Seis semanas inventadas, de hoy hacia atrás, para que Finanzas no salga vacía.
const SEMANAS: { dias: number; cajas: number; gasto: number; cobrado?: number }[] = [
  { dias: 0, cajas: 100, gasto: 8500, cobrado: 20000 },
  { dias: 7, cajas: 90, gasto: 4200 },
  { dias: 14, cajas: 110, gasto: 9000, cobrado: 40000 },
  { dias: 21, cajas: 80, gasto: 3500 },
  { dias: 28, cajas: 95, gasto: 7800 },
  { dias: 35, cajas: 70, gasto: 5200 },
]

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
    asignado_a: null,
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
      tipos_labor: [
        ...LABORES_BANANO.map((nombre) => ({ nombre, cultivo_id: 'cultivo-banano' })),
        ...LABORES_GENERALES.map((nombre) => ({ nombre, cultivo_id: null })),
      ].map((t, i) => ({
        ...t,
        id: `${t.cultivo_id ? 'labor' : 'general'}-${t.nombre}`,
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
        {
          ...deFinca,
          id: 'ej-lote-2',
          nombre: 'Lote sur',
          cultivo_id: null,
          area_declarada_tareas: 30,
          area_m2: 18865.8,
          metodo_captura: 'declarada',
        },
      ],
      tareas: [
        {
          ...labor,
          id: 'ej-tarea-1',
          lote_id: 'ej-lote',
          tipo_labor_id: 'labor-deshoje',
          titulo: 'Deshoje',
          fecha_programada: hoy,
          recurrencia_dias: 7,
          asignado_a: 'José',
        },
        {
          ...labor,
          id: 'ej-tarea-2',
          lote_id: null,
          tipo_labor_id: 'labor-riego',
          titulo: 'Riego',
          fecha_programada: sumarDias(hoy, 2),
        },
        {
          ...labor,
          id: 'ej-tarea-3',
          lote_id: 'ej-lote-2',
          tipo_labor_id: 'labor-fertilización',
          titulo: 'Fertilización',
          fecha_programada: sumarDias(hoy, 4),
          asignado_a: 'María',
        },
        {
          ...labor,
          id: 'ej-tarea-4',
          lote_id: 'ej-lote-2',
          tipo_labor_id: 'labor-embolse',
          titulo: 'Embolse',
          fecha_programada: sumarDias(hoy, -1),
          estado: 'hecha',
          completada_at: ahora,
          asignado_a: 'José',
        },
      ],
      costos: SEMANAS.flatMap(({ dias, gasto }, i) => [
        {
          ...deFinca,
          id: `ej-costo-${i}`,
          lote_id: 'ej-lote',
          tarea_id: null,
          categoria: 'insumo',
          descripcion: 'Abono',
          monto: gasto,
          fecha: sumarDias(hoy, -dias),
        },
        {
          ...deFinca,
          id: `ej-jornal-${i}`,
          lote_id: null,
          tarea_id: null,
          categoria: 'mano_obra',
          descripcion: 'Jornales',
          monto: 6000,
          fecha: sumarDias(hoy, -dias),
        },
      ]),
      cosechas: SEMANAS.map(({ dias, cajas }, i) => ({
        ...deFinca,
        id: `ej-cosecha-${i}`,
        lote_id: i % 2 ? 'ej-lote-2' : 'ej-lote',
        fecha: sumarDias(hoy, -dias),
        cantidad: cajas + (i ? 0 : 20),
        unidad_id: 'caja',
        cinta: ['Azul', 'Roja', 'Verde'][i % 3],
      })),
      ventas: SEMANAS.map(({ dias, cajas, cobrado }, i) => ({
        ...deFinca,
        id: `ej-venta-${i}`,
        cosecha_id: `ej-cosecha-${i}`,
        comprador: i % 2 ? 'Comprador de ejemplo' : 'Exportadora de ejemplo',
        cantidad: cajas,
        unidad_id: 'caja',
        precio_unitario: 450,
        total: cajas * 450,
        fecha: sumarDias(hoy, -dias),
        monto_cobrado: cobrado ?? cajas * 450,
        fecha_ultimo_cobro: sumarDias(hoy, -dias),
      })),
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
        {
          ...publicacion,
          id: 'ej-pub-3',
          vendedor_id: 'ej-comprador',
          tipo: 'finca',
          operacion: 'alquiler',
          titulo: 'Finca de 30 tareas (ejemplo)',
          descripcion: 'Publicación de ejemplo para probar el mercado.',
          categoria: null,
          precio: 60000,
          unidad: null,
          cantidad_disponible: null,
        },
        {
          ...publicacion,
          id: 'ej-pub-4',
          vendedor_id: 'ej-comprador',
          tipo: 'producto',
          titulo: 'Yuca (ejemplo)',
          descripcion: 'Publicación de ejemplo para probar el mercado.',
          categoria: 'Yuca',
          precio: 1200,
          unidad: 'quintal',
          cantidad_disponible: 25,
        },
      ],
      mercado_pedidos: [],
      mercado_logistica: [],
    },
  }
}
