// Reglas de negocio puras: sin pantalla ni datos remotos. Vienen de mobile/.
import type { Cosecha } from './cosechas'
import type { Costo } from './costos'
import { sumarDias } from './fechas'
import type { Lote } from './lotes'
import type { Tarea } from './tareas'
import { redondearDinero } from './validacion'
import { porCobrar, type Venta } from './ventas'

export interface DatosFinca {
  lotes: Lote[]
  tareas: Tarea[]
  costos: Costo[]
  cosechas: Cosecha[]
  ventas: Venta[]
}

// ---------- Textos ----------
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** "lun 7 dic" */
export function fechaCorta(fecha: string): string {
  const d = new Date(Date.parse(fecha))
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`
}

/** Lunes de la semana de esa fecha. */
export function lunesDe(fecha: string): string {
  return sumarDias(fecha, -((new Date(Date.parse(fecha)).getUTCDay() + 6) % 7))
}

/** Coma para miles y punto para decimales, como se escribe en RD. */
export function leerNumero(texto: string): number | null {
  const t = texto.replace(/RD\$|\s/gi, '')
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(t)) return null
  const n = Number(t.replace(/,/g, ''))
  return n < 1e9 ? n : null
}

export function dinero(n: number): string {
  const abs = Math.abs(n)
  // Espacio duro: el monto no se parte entre dos líneas.
  return `${n < 0 ? '−' : ''}RD$\u00a0${abs.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}

/** cuantos(1, 'lote') → "1 lote"; cuantos(2, 'lote') → "2 lotes" */
export const cuantos = (n: number, cosa: string) =>
  `${n}\u00a0${cosa}${n === 1 ? '' : 's'}`

export const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

const PLURALES: Record<string, [string, string]> = {
  caja: ['caja', 'cajas'],
  racimo: ['racimo', 'racimos'],
  quintal: ['quintal', 'quintales'],
  libra: ['libra', 'libras'],
  kg: ['kg', 'kg'],
  // Las del Mercado
  saco: ['saco', 'sacos'],
  galón: ['galón', 'galones'],
  litro: ['litro', 'litros'],
  kilo: ['kilo', 'kilos'],
  unidad: ['unidad', 'unidades'],
}

/** "1 caja", "60 cajas". */
export function conUnidad(cantidad: number, unidadId: string): string {
  const [uno, varios] = PLURALES[unidadId] ?? [unidadId, unidadId]
  const n = Number(cantidad).toLocaleString('en-US', { maximumFractionDigits: 2 })
  return `${n} ${Number(cantidad) === 1 ? uno : varios}`
}

/** "809-555-1234" → "•••• 1234" (RF-ACC-08): el teléfono puede ser compartido. */
export function telefonoOculto(telefono: string | null): string | null {
  const digitos = telefono?.replace(/\D/g, '') ?? ''
  return digitos ? `•••• ${digitos.slice(-4)}` : null
}

/** Hasta dos iniciales, para el círculo del perfil. */
export function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('')
}

// ---------- Finanzas ----------
const sumar = (ns: number[]) => redondearDinero(ns.reduce((a, n) => a + Number(n), 0))

/** Lo que queda de una cosecha sin vender. */
export function restoCosecha(
  c: Pick<Cosecha, 'id' | 'cantidad'>,
  ventas: Venta[],
  salvoVenta?: string,
): number {
  const vendido = ventas.filter((v) => v.cosecha_id === c.id && v.id !== salvoVenta)
  return redondearDinero(Number(c.cantidad) - sumar(vendido.map((v) => v.cantidad)))
}

/** RN-04: una línea por unidad; cajas y quintales nunca se suman. */
function porUnidad(filas: { unidad_id: string; cantidad: number }[]) {
  const mapa = new Map<string, number>()
  for (const f of filas) mapa.set(f.unidad_id, sumar([mapa.get(f.unidad_id) ?? 0, f.cantidad]))
  return [...mapa].map(([unidad_id, cantidad]) => ({ unidad_id, cantidad }))
}

export function resumenSemana(d: DatosFinca, lunes: string) {
  const domingo = sumarDias(lunes, 6)
  const enSemana = (x: { fecha: string }) => x.fecha >= lunes && x.fecha <= domingo
  const ventas = d.ventas.filter(enSemana)
  const cosechas = d.cosechas.filter(enSemana)
  const vendido = sumar(ventas.map((v) => v.total))
  const cobrado = sumar(ventas.map((v) => v.monto_cobrado))
  const gastos = sumar(d.costos.filter(enSemana).map((c) => c.monto))

  return {
    vendido,
    cobrado,
    gastos,
    porCobrar: sumar(ventas.map(porCobrar)),
    /** Lo que deben de ventas de otras semanas; si no, se perdería de vista. */
    porCobrarOtras: sumar(d.ventas.filter((v) => !enSemana(v)).map(porCobrar)),
    resultado: sumar([cobrado, -gastos]),
    siCobrasTodo: sumar([vendido, -gastos]),
    produccion: porUnidad(cosechas),
    sinValorar: porUnidad(
      cosechas
        .map((c) => ({ unidad_id: c.unidad_id, cantidad: restoCosecha(c, d.ventas) }))
        .filter((x) => x.cantidad > 0),
    ),
  }
}
