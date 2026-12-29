// Lo que necesitan todas las pantallas del productor, cargado una sola vez.
import { createContext, useContext } from 'react'
import { listarCosechas } from './cosechas'
import { listarCostos } from './costos'
import { listarLotes } from './lotes'
import type { Cultivo, TipoLabor, Unidad } from './catalogos'
import type { DatosFinca } from './reglas'
import { listarTareas, type Tarea } from './tareas'
import type { Finca, Perfil } from './types'
import { listarVentas } from './ventas'

export interface Datos {
  perfil: Perfil
  admin: boolean
  fincas: Finca[]
  /** La finca activa: ahí va lo que se registra. */
  finca: Finca | null
  activar: (id: string) => void
  de: (fincaId: string) => DatosFinca
  tipos: TipoLabor[]
  unidades: Unidad[]
  cultivos: Cultivo[]
  recargar: () => Promise<void>
}

export const ContextoDatos = createContext<Datos | null>(null)

export function useDatos(): Datos {
  const d = useContext(ContextoDatos)
  if (!d) throw new Error('useDatos se usa dentro de la app con sesión')
  return d
}

export async function cargarFinca(id: string): Promise<DatosFinca> {
  const [lotes, tareas, costos, cosechas, ventas] = await Promise.all([
    listarLotes(id),
    listarTareas(id),
    listarCostos(id),
    listarCosechas(id),
    listarVentas(id),
  ])
  return { lotes, tareas, costos, cosechas, ventas }
}

export const pendientes = (tareas: Tarea[]) => tareas.filter((t) => t.estado !== 'hecha')

/** Labores del cultivo de la finca o, si no tiene lista propia, las generales. */
export function laboresPara(tipos: TipoLabor[], finca: Finca): TipoLabor[] {
  const propias = tipos.filter((t) => t.cultivo_id && t.cultivo_id === finca.cultivo_id)
  return propias.length ? propias : tipos.filter((t) => !t.cultivo_id)
}
