// Filas locales. Usan los MISMOS nombres de columna que
// supabase/migrations/0001_init.sql, para que conectar el servidor sea subir
// estas filas y no rehacer la app.

export type Fila = {
  id: string;
  productor_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type ConRevision = { revision: number };

export type Finca = Fila &
  ConRevision & {
    nombre: string;
    cultivo_id: string;
    area_declarada_tareas: number;
    metodo_captura: 'declarada';
  };

export type Lote = Fila &
  ConRevision & {
    finca_id: string;
    nombre: string;
    area_declarada_tareas: number | null;
    metodo_captura: 'declarada';
  };

/** Labor de la agenda. En la base de datos la tabla se llama `tareas`. */
export type Labor = Fila & {
  finca_id: string;
  lote_id: string | null;
  tipo_labor_id: string;
  titulo: string;
  recurrencia_dias: number | null;
  serie_id: string | null;
  /** Instrucciones para quien la hace. */
  descripcion: string | null;
  fecha_programada: string;
  estado: 'pendiente' | 'hecha';
  asignado_a: string | null;
  completada_at: string | null;
};

export type CategoriaCosto = 'insumo' | 'mano_obra' | 'transporte' | 'maquinaria' | 'otro';

export type Costo = Fila &
  ConRevision & {
    finca_id: string;
    lote_id: string | null;
    tarea_id: string | null;
    categoria: CategoriaCosto;
    descripcion: string | null;
    monto: number;
    fecha: string;
  };

export type Cosecha = Fila &
  ConRevision & {
    finca_id: string;
    lote_id: string | null;
    fecha: string;
    cantidad: number;
    unidad_id: string;
    cinta: string | null;
  };

export type Venta = Fila &
  ConRevision & {
    finca_id: string;
    cosecha_id: string | null;
    comprador: string;
    cantidad: number;
    unidad_id: string;
    precio_unitario: number;
    fecha: string;
    monto_cobrado: number;
    fecha_ultimo_cobro: string | null;
  };

export type Tablas = {
  fincas: Finca[];
  lotes: Lote[];
  tareas: Labor[];
  costos: Costo[];
  cosechas: Cosecha[];
  ventas: Venta[];
};

export type Base = Tablas & {
  version: 1;
  finca_activa_id: string | null;
};

export type TipoMovimiento = 'gasto' | 'cosecha' | 'venta';

export type Usuario = {
  id: string;
  nombre: string;
  telefono: string;
  provincia: string;
  municipio: string;
  sal: string;
  pin_hash: string;
  terminos_version: string | null;
  terminos_at: string | null;
  fallos: number;
  bloqueado_hasta: number;
};
