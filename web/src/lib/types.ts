// Tipos mínimos alineados con supabase/migrations/0001_init.sql

export type MetodoCaptura = 'toque' | 'gps' | 'declarada'

export interface Finca {
  id: string
  productor_id: string
  nombre: string
  cultivo_id: string | null
  area_declarada_tareas: number | null
  area_m2: number
  area_tareas: number | null
  metodo_captura: MetodoCaptura
  revision: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Perfil {
  id: string
  nombre: string
  telefono: string | null
  provincia: string | null
  municipio: string | null
  rol: 'productor' | 'suplidor' | 'comprador' | 'admin'
  verificado: boolean
  terminos_version: string | null
}
