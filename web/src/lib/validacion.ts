// Validación de entrada en el cliente (defensa en profundidad).
// Refleja las restricciones de supabase/migrations/0001_init.sql.
// El servidor SIEMPRE revalida: esto solo mejora la experiencia y evita viajes inútiles.

export interface Resultado {
  ok: boolean
  errores: string[]
}

export const CATEGORIAS_COSTO = [
  'insumo',
  'mano_obra',
  'transporte',
  'maquinaria',
  'otro',
] as const
export type CategoriaCosto = (typeof CATEGORIAS_COSTO)[number]

function resultado(errores: string[]): Resultado {
  return { ok: errores.length === 0, errores }
}

/** Fecha en formato ISO YYYY-MM-DD y que exista en el calendario. */
export function esFechaISOValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const d = new Date(valor + 'T00:00:00Z')
  if (Number.isNaN(d.getTime())) return false
  // Evita que "2026-02-31" se normalice silenciosamente a marzo.
  return d.toISOString().slice(0, 10) === valor
}

export function validarFinca(input: { nombre: string; areaTareas: number }): Resultado {
  const e: string[] = []
  const nombre = (input.nombre ?? '').trim()
  if (nombre.length === 0) e.push('El nombre de la finca es obligatorio')
  if (nombre.length > 120) e.push('El nombre es demasiado largo (máx. 120)')
  if (!Number.isFinite(input.areaTareas) || input.areaTareas <= 0)
    e.push('El área (tareas) debe ser un número mayor que 0')
  return resultado(e)
}

export function validarTarea(input: {
  tipoLaborId: string
  titulo: string
  fechaProgramada: string
  recurrenciaDias: number | null
}): Resultado {
  const e: string[] = []
  if (!input.tipoLaborId) e.push('Selecciona el tipo de labor')
  if ((input.titulo ?? '').trim().length === 0) e.push('El título de la labor es obligatorio')
  if (!esFechaISOValida(input.fechaProgramada)) e.push('La fecha programada no es válida')
  if (input.recurrenciaDias !== null) {
    const r = input.recurrenciaDias
    if (!Number.isInteger(r) || r < 1 || r > 365)
      e.push('La recurrencia debe ser un número entero entre 1 y 365 días')
  }
  return resultado(e)
}

export function validarCosto(input: {
  categoria: string
  monto: number
  fecha: string
}): Resultado {
  const e: string[] = []
  if (!CATEGORIAS_COSTO.includes(input.categoria as CategoriaCosto))
    e.push('Categoría de gasto inválida')
  if (!Number.isFinite(input.monto) || input.monto < 0)
    e.push('El monto no puede ser negativo')
  if (!esFechaISOValida(input.fecha)) e.push('La fecha del gasto no es válida')
  return resultado(e)
}
