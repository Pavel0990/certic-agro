// Único punto de escritura (RNF-MAN-05). Aquí se generan los uuid, se sube
// `revision` en cada edición y se repiten los límites de la migración, para que
// nada de lo guardado sin servidor sea rechazado cuando lo haya.
import * as Crypto from 'expo-crypto';

import { transaccion } from '@/db/base';
import type { Base, Cosecha, Costo, Fila, Finca, Labor, Lote, Tablas, Venta } from '@/db/tipos';

import { alternarLabor, hoyRD, restoCosecha, totalVenta } from './reglas';

type Meta = keyof Fila | 'revision';
type Datos<T> = Omit<T, Meta>;

const ahora = () => new Date().toISOString();

function exigir(ok: unknown, mensaje: string): asserts ok {
  if (!ok) throw new Error(mensaje);
}

function fincaViva(b: Base, id: string) {
  exigir(
    b.fincas.some((f) => f.id === id && !f.deleted_at),
    'Esa finca está archivada'
  );
}

/** El lote debe ser de ESA finca, como la llave compuesta de la migración. */
function loteDeFinca(b: Base, loteId: string | null, fincaId: string) {
  exigir(
    !loteId || b.lotes.some((l) => l.id === loteId && l.finca_id === fincaId),
    'Ese lote no es de esta finca'
  );
}

function poner<K extends keyof Tablas>(
  b: Base,
  tabla: K,
  usuarioId: string,
  id: string | null,
  datos: Partial<Tablas[K][number]>
): { base: Base; id: string } {
  const t = ahora();
  const filas = b[tabla] as Fila[];

  if (id === null) {
    const nuevo = Crypto.randomUUID();
    const fila = {
      ...datos,
      id: nuevo,
      productor_id: usuarioId,
      created_at: t,
      updated_at: t,
      deleted_at: null,
      // Las labores no llevan revision: en ellas gana el último cambio (RN-11).
      ...(tabla === 'tareas' ? null : { revision: 1 }),
    };
    return { id: nuevo, base: { ...b, [tabla]: [...filas, fila] } };
  }

  const vieja = filas.find((f) => f.id === id);
  // RN-12: lo archivado no se reactiva ni se edita.
  exigir(vieja && !vieja.deleted_at, 'Ese registro ya está archivado');
  const revision = 'revision' in vieja ? { revision: Number(vieja.revision) + 1 } : null;
  const editada = { ...vieja, ...datos, ...revision, updated_at: t };
  return { id, base: { ...b, [tabla]: filas.map((f) => (f.id === id ? editada : f)) } };
}

// ---------- Fincas y lotes ----------
export function guardarFinca(
  id: string | null,
  d: Pick<Finca, 'nombre' | 'cultivo_id' | 'area_declarada_tareas'>
) {
  let guardada = '';
  transaccion((b, u) => {
    exigir(d.nombre.trim(), 'Escribe el nombre de la finca');
    exigir(d.area_declarada_tareas > 0, 'Escribe cuántas tareas tiene la finca');
    const r = poner(b, 'fincas', u, id, {
      ...d,
      nombre: d.nombre.trim(),
      metodo_captura: 'declarada',
    });
    guardada = r.id;
    // Una finca recién creada pasa a ser la activa: es donde va a registrar.
    return id ? r.base : { ...r.base, finca_activa_id: r.id };
  });
  return guardada;
}

export function activarFinca(id: string) {
  transaccion((b) => {
    fincaViva(b, id);
    return { ...b, finca_activa_id: id };
  });
}

export function archivarFinca(id: string) {
  transaccion((b, u) => {
    const { base } = poner(b, 'fincas', u, id, { deleted_at: ahora() });
    const otra = base.fincas.find((f) => !f.deleted_at)?.id ?? null;
    return { ...base, finca_activa_id: b.finca_activa_id === id ? otra : b.finca_activa_id };
  });
}

export function guardarLote(
  id: string | null,
  d: Pick<Lote, 'finca_id' | 'nombre' | 'area_declarada_tareas'>
) {
  transaccion((b, u) => {
    const nombre = d.nombre.trim();
    exigir(nombre, 'Escribe el nombre del lote');
    fincaViva(b, d.finca_id);
    exigir(
      !b.lotes.some(
        (l) =>
          l.id !== id &&
          !l.deleted_at &&
          l.finca_id === d.finca_id &&
          l.nombre.toLowerCase() === nombre.toLowerCase()
      ),
      'Ya hay un lote con ese nombre'
    );
    return poner(b, 'lotes', u, id, { ...d, nombre, metodo_captura: 'declarada' }).base;
  });
}

// ---------- Agenda ----------
export type DatosLabor = Omit<Datos<Labor>, 'estado' | 'completada_at' | 'serie_id'>;

export function guardarLabor(id: string | null, d: DatosLabor) {
  transaccion((b, u) => {
    exigir(d.titulo.trim(), 'Escribe qué labor es');
    exigir(
      d.recurrencia_dias === null ||
        (Number.isInteger(d.recurrencia_dias) &&
          d.recurrencia_dias >= 1 &&
          d.recurrencia_dias <= 365),
      'Repetir: escribe entre 1 y 365 días'
    );
    fincaViva(b, d.finca_id);
    loteDeFinca(b, d.lote_id, d.finca_id);

    const vieja = b.tareas.find((l) => l.id === id);
    let { base } = poner(b, 'tareas', u, id, {
      ...d,
      titulo: d.titulo.trim(),
      serie_id: vieja?.serie_id ?? (d.recurrencia_dias ? Crypto.randomUUID() : null),
      estado: vieja?.estado ?? 'pendiente',
      completada_at: vieja?.completada_at ?? null,
    });
    // RN-09: el gasto usa el lote de su labor, también si la labor cambia de lote.
    if (vieja && vieja.lote_id !== d.lote_id) {
      for (const c of base.costos.filter((x) => x.tarea_id === id && !x.deleted_at)) {
        base = poner(base, 'costos', u, c.id, { lote_id: d.lote_id }).base;
      }
    }
    return base;
  });
}

/** Devuelve la fecha de la siguiente labor si se repite. */
export function alternarHecha(id: string): string | null {
  let siguiente: string | null = null;
  transaccion((b) => {
    const r = alternarLabor(b.tareas, id, {
      ahora: ahora(),
      hoy: hoyRD(),
      nuevoId: Crypto.randomUUID(),
    });
    siguiente = r.siguiente?.fecha_programada ?? null;
    return { ...b, tareas: r.labores };
  });
  return siguiente;
}

// ---------- Finanzas ----------
export function guardarCosto(id: string | null, d: Datos<Costo>) {
  transaccion((b, u) => {
    exigir(d.monto > 0, 'Escribe cuánto gastaste');
    fincaViva(b, d.finca_id);
    const labor = d.tarea_id ? b.tareas.find((l) => l.id === d.tarea_id) : null;
    exigir(!d.tarea_id || labor?.finca_id === d.finca_id, 'Esa labor no es de esta finca');
    const lote_id = labor ? labor.lote_id : d.lote_id;
    loteDeFinca(b, lote_id, d.finca_id);
    return poner(b, 'costos', u, id, { ...d, lote_id }).base;
  });
}

export function guardarCosecha(id: string | null, d: Datos<Cosecha>) {
  transaccion((b, u) => {
    exigir(d.cantidad > 0, 'Escribe cuánto cosechaste');
    fincaViva(b, d.finca_id);
    loteDeFinca(b, d.lote_id, d.finca_id);
    const ventas = b.ventas.filter((v) => v.cosecha_id === id && !v.deleted_at);
    if (id && ventas.length) {
      exigir(
        ventas.every((v) => v.unidad_id === d.unidad_id),
        'Ya vendiste de esta cosecha: no se puede cambiar la unidad'
      );
      const { base } = poner(b, 'cosechas', u, id, d);
      const nueva = base.cosechas.find((c) => c.id === id)!;
      exigir(restoCosecha(nueva, base.ventas) >= 0, 'Ya vendiste más que esa cantidad');
      return base;
    }
    return poner(b, 'cosechas', u, id, d).base;
  });
}

export function guardarVenta(id: string | null, d: Datos<Venta>) {
  transaccion((b, u) => {
    exigir(d.comprador.trim(), 'Escribe a quién le vendiste');
    exigir(d.cantidad > 0, 'Escribe cuánto vendiste');
    exigir(d.precio_unitario > 0, 'Escribe el precio');
    exigir(d.monto_cobrado >= 0, 'Escribe cuánto te pagaron');
    exigir(d.monto_cobrado <= totalVenta(d), 'Lo cobrado no puede pasar del total');
    fincaViva(b, d.finca_id);
    if (d.cosecha_id) {
      const c = b.cosechas.find((x) => x.id === d.cosecha_id && !x.deleted_at);
      exigir(c && c.finca_id === d.finca_id, 'Esa cosecha ya no está');
      exigir(c.unidad_id === d.unidad_id, 'La cosecha está en otra unidad');
      exigir(
        d.cantidad <= restoCosecha(c, b.ventas, id ?? undefined),
        'De esa cosecha no te queda tanto. Baja la cantidad o elige "Sin indicar".'
      );
    }
    return poner(b, 'ventas', u, id, { ...d, comprador: d.comprador.trim() }).base;
  });
}

export function archivar(tabla: 'lotes' | 'tareas' | 'costos' | 'cosechas' | 'ventas', id: string) {
  transaccion((b, u) => {
    exigir(
      tabla !== 'cosechas' || !b.ventas.some((v) => v.cosecha_id === id && !v.deleted_at),
      'Esta cosecha tiene ventas. Archiva primero las ventas.'
    );
    return poner(b, tabla, u, id, { deleted_at: ahora() }).base;
  });
}
