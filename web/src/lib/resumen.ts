import { totalCostos, type Costo } from './costos'
import { totalPorCobrar, totalVendido, type Venta } from './ventas'
import type { Tarea } from './tareas'

export interface Resumen {
  tareasPendientes: number
  gastos: number
  vendido: number
  porCobrar: number
  balance: number // vendido cobrado - gastos (dinero real en mano, aproximado)
}

/** Agrega los datos de una finca en cifras para el resumen. Función pura y testeable. */
export function calcularResumen(input: {
  tareas: Tarea[]
  costos: Costo[]
  ventas: Venta[]
}): Resumen {
  const tareasPendientes = input.tareas.filter((t) => t.estado !== 'hecha').length
  const gastos = totalCostos(input.costos)
  const vendido = totalVendido(input.ventas)
  const porCobrar = totalPorCobrar(input.ventas)
  const cobrado = vendido - porCobrar
  return {
    tareasPendientes,
    gastos,
    vendido,
    porCobrar,
    balance: cobrado - gastos,
  }
}
