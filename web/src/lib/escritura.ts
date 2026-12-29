// Guardar desde los formularios: crea si no hay registro previo y edita si lo
// hay, con las reglas que el servidor no puede explicar en palabras sencillas.
import { crearCosecha, type Cosecha } from './cosechas'
import { crearCosto, type Costo } from './costos'
import { crearFincaDeclarada } from './fincas'
import { crearLoteDeclarado } from './lotes'
import { actualizarRegistro, quitarRegistro } from './registros'
import { conUnidad, restoCosecha, type DatosFinca } from './reglas'
import { crearTarea, type Tarea } from './tareas'
import type { Finca } from './types'
import { redondearDinero, type CategoriaCosto } from './validacion'
import { crearVenta, type Venta } from './ventas'

function exigir(ok: unknown, mensaje: string): asserts ok {
  if (!ok) throw new Error(mensaje)
}

export async function guardarFinca(
  vieja: Finca | null,
  d: { nombre: string; cultivoId: string | null; areaTareas: number | null },
): Promise<string> {
  const nombre = d.nombre.trim()
  exigir(nombre, 'Escribe el nombre de la finca')
  exigir(d.areaTareas, 'Escribe cuántas tareas tiene la finca')
  if (!vieja) {
    return (await crearFincaDeclarada({ nombre, cultivoId: d.cultivoId, areaTareas: d.areaTareas }))
      .id
  }
  await actualizarRegistro('fincas', vieja, {
    nombre,
    cultivo_id: d.cultivoId,
    area_declarada_tareas: d.areaTareas,
  })
  return vieja.id
}

export async function guardarLote(
  fincaId: string,
  datos: DatosFinca,
  d: { nombre: string; areaTareas: number | null },
) {
  const nombre = d.nombre.trim()
  exigir(nombre, 'Escribe el nombre del lote')
  exigir(
    !datos.lotes.some((l) => l.nombre.toLowerCase() === nombre.toLowerCase()),
    'Ya hay un lote con ese nombre',
  )
  await crearLoteDeclarado({ fincaId, nombre, areaTareas: d.areaTareas })
}

export async function guardarLabor(
  vieja: Tarea | null,
  fincaId: string,
  datos: DatosFinca,
  d: {
    tipoLaborId: string | null
    titulo: string
    loteId: string | null
    fecha: string
    asignadoA: string
    recurrenciaDias: number | null
    descripcion: string
  },
): Promise<string> {
  exigir(d.tipoLaborId, 'Elige qué labor es')
  const titulo = d.titulo.trim()
  exigir(titulo, 'Escribe qué labor es')
  const r = d.recurrenciaDias
  exigir(
    r === null || (Number.isInteger(r) && r >= 1 && r <= 365),
    'Repetir: escribe entre 1 y 365 días',
  )
  if (!vieja) {
    return crearTarea({
      fincaId,
      loteId: d.loteId,
      tipoLaborId: d.tipoLaborId,
      titulo,
      fechaProgramada: d.fecha,
      recurrenciaDias: r,
      descripcion: d.descripcion,
      asignadoA: d.asignadoA,
    })
  }
  await actualizarRegistro(
    'tareas',
    { id: vieja.id },
    {
      tipo_labor_id: d.tipoLaborId,
      titulo,
      lote_id: d.loteId,
      fecha_programada: d.fecha,
      recurrencia_dias: r,
      asignado_a: d.asignadoA.trim() || null,
      descripcion: d.descripcion.trim() || null,
    },
  )
  // RN-09: el gasto usa el lote de su labor, también si la labor cambia de lote.
  if (vieja.lote_id !== d.loteId) {
    for (const c of datos.costos.filter((x) => x.tarea_id === vieja.id)) {
      await actualizarRegistro('costos', c, { lote_id: d.loteId })
    }
  }
  return vieja.id
}

export async function guardarCosto(
  vieja: Costo | null,
  fincaId: string,
  datos: DatosFinca,
  d: {
    categoria: CategoriaCosto
    monto: number | null
    descripcion: string
    fecha: string
    tareaId: string | null
    loteId: string | null
  },
) {
  exigir(d.monto, 'Escribe cuánto gastaste')
  const labor = datos.tareas.find((t) => t.id === d.tareaId)
  const loteId = labor ? labor.lote_id : d.loteId
  if (!vieja) {
    await crearCosto({ ...d, monto: d.monto, fincaId, loteId })
    return
  }
  await actualizarRegistro('costos', vieja, {
    categoria: d.categoria,
    monto: d.monto,
    descripcion: d.descripcion.trim() || null,
    fecha: d.fecha,
    tarea_id: d.tareaId,
    lote_id: loteId,
  })
}

export async function guardarCosecha(
  vieja: Cosecha | null,
  fincaId: string,
  datos: DatosFinca,
  d: {
    cantidad: number | null
    unidadId: string
    loteId: string | null
    cinta: string
    fecha: string
  },
) {
  exigir(d.cantidad, 'Escribe cuánto cosechaste')
  if (!vieja) {
    await crearCosecha({ ...d, cantidad: d.cantidad, fincaId })
    return
  }
  const vendida = restoCosecha({ id: vieja.id, cantidad: d.cantidad }, datos.ventas)
  exigir(
    d.unidadId === vieja.unidad_id || !datos.ventas.some((v) => v.cosecha_id === vieja.id),
    'Ya vendiste de esta cosecha: no se puede cambiar la unidad',
  )
  exigir(vendida >= 0, 'Ya vendiste más que esa cantidad')
  await actualizarRegistro('cosechas', vieja, {
    cantidad: d.cantidad,
    unidad_id: d.unidadId,
    lote_id: d.loteId,
    cinta: d.cinta.trim() || null,
    fecha: d.fecha,
  })
}

export async function guardarVenta(
  vieja: Venta | null,
  fincaId: string,
  datos: DatosFinca,
  hoy: string,
  d: {
    comprador: string
    cantidad: number | null
    unidadId: string
    precio: number | null
    /** null = falta escribir cuánto pagaron. */
    cobrado: number | null
    fecha: string
    cosechaId: string | null
  },
) {
  const comprador = d.comprador.trim()
  exigir(comprador, 'Escribe a quién le vendiste')
  exigir(d.cantidad, 'Escribe cuánto vendiste')
  exigir(d.precio, 'Escribe el precio')
  exigir(d.cobrado !== null, 'Escribe cuánto te pagaron')
  exigir(
    d.cobrado <= redondearDinero(d.cantidad * d.precio),
    'Lo cobrado no puede pasar del total',
  )
  const cosecha = datos.cosechas.find((c) => c.id === d.cosechaId)
  if (cosecha) {
    const queda = restoCosecha(cosecha, datos.ventas, vieja?.id)
    exigir(cosecha.unidad_id === d.unidadId, 'La cosecha está en otra unidad')
    exigir(
      d.cantidad <= queda,
      `De esa cosecha te quedan ${conUnidad(queda, d.unidadId)}. Baja la cantidad o elige «Sin indicar».`,
    )
  }
  if (!vieja) {
    await crearVenta({
      fincaId,
      comprador,
      cantidad: d.cantidad,
      unidadId: d.unidadId,
      precioUnitario: d.precio,
      fecha: d.fecha,
      montoCobrado: d.cobrado,
      fechaUltimoCobro: d.fecha,
      cosechaId: d.cosechaId,
    })
    return
  }
  await actualizarRegistro('ventas', vieja, {
    comprador,
    cantidad: d.cantidad,
    unidad_id: d.unidadId,
    precio_unitario: d.precio,
    fecha: d.fecha,
    cosecha_id: d.cosechaId,
    monto_cobrado: d.cobrado,
    fecha_ultimo_cobro:
      d.cobrado === 0
        ? null
        : d.cobrado === Number(vieja.monto_cobrado)
          ? vieja.fecha_ultimo_cobro
          : hoy,
  })
}

export async function archivarCosecha(c: Cosecha, datos: DatosFinca) {
  exigir(
    !datos.ventas.some((v) => v.cosecha_id === c.id),
    'Esta cosecha tiene ventas. Archiva primero las ventas.',
  )
  await quitarRegistro('cosechas', c)
}
