import { describe, it, expect, beforeEach } from 'vitest'
import type { Finca } from '../types'
import { reiniciarPrototipo, supabase } from '../supabase'
import { crearFincaDeclarada, archivarFinca, listarFincas } from '../fincas'
import { completarTarea, crearTarea, emitirEnlaceTarea, listarTareas } from '../tareas'
import { crearCosecha, listarCosechas } from '../cosechas'
import { crearCosto, listarCostos } from '../costos'
import { crearVenta, listarVentas, porCobrar } from '../ventas'
import { actualizarRegistro, quitarRegistro } from '../registros'
import { crearPublicacion, listarPublicaciones, misPublicaciones } from '../mercado'
import { cambiarEstadoPedido, crearPedido, misPedidos, pedidosRecibidos } from '../pedidos'
import { misSolicitudesLogistica, solicitarLogistica } from '../logistica'
import { cotizarLogistica, esAdmin, listarLogisticaAdmin } from '../admin'
import { mensajeError } from '../errores'
import { hoyRD, sumarDias } from '../fechas'

const entrar = (email: string) => supabase.auth.signInWithPassword({ email, password: '' })
const crear = (email: string) => supabase.auth.signUp({ email, password: '' })
const hoy = hoyRD()

beforeEach(() => reiniciarPrototipo())

describe('modo prototipo: finca', () => {
  let finca: Finca
  beforeEach(async () => {
    await crear('ana@prueba.com')
    finca = await crearFincaDeclarada({ nombre: 'Prueba', areaTareas: 10 })
  })

  it('calcula el área y cada cuenta ve solo lo suyo', async () => {
    expect(finca.area_m2).toBe(6288.6)
    expect((await listarFincas()).map((f) => f.nombre)).toEqual(['Prueba'])
    await entrar('productor@ejemplo.com')
    expect((await listarFincas()).map((f) => f.nombre)).toEqual(['Finca de ejemplo'])
    // Lo ajeno no se puede archivar.
    await archivarFinca(finca.id, 1)
    await entrar('ANA@prueba.com ')
    expect(await listarFincas()).toHaveLength(1)
  })

  it('una labor que se repite crea la siguiente al hacerla', async () => {
    await crearTarea({
      fincaId: finca.id,
      tipoLaborId: 'labor-riego',
      titulo: 'Regar',
      fechaProgramada: hoy,
      recurrenciaDias: 7,
    })
    const [t] = await listarTareas(finca.id)
    expect(t.tipos_labor?.nombre).toBe('riego')
    await completarTarea(t)
    expect((await listarTareas(finca.id)).map((x) => [x.estado, x.fecha_programada])).toEqual([
      ['hecha', hoy],
      ['pendiente', sumarDias(hoy, 7)],
    ])
    await expect(emitirEnlaceTarea(t.id)).rejects.toBeTruthy()
  })

  it('vende, cobra por partes y detecta cambios viejos', async () => {
    await crearCosecha({ fincaId: finca.id, cantidad: 5, unidadId: 'caja', fecha: hoy })
    const [cosecha] = await listarCosechas(finca.id)
    await crearVenta({
      fincaId: finca.id,
      comprador: 'X',
      cantidad: 100,
      unidadId: 'caja',
      precioUnitario: 4.35,
      fecha: hoy,
      montoCobrado: 35,
      fechaUltimoCobro: hoy,
      cosechaId: cosecha.id,
    })
    const [v] = await listarVentas(finca.id)
    expect(v.total).toBe(435)
    expect(v.cosechas?.cantidad).toBe(5)
    const cobro = { fecha_ultimo_cobro: hoy }
    await expect(
      actualizarRegistro('ventas', v, { ...cobro, monto_cobrado: 436 }),
    ).rejects.toMatchObject({ code: '23514' })
    await actualizarRegistro('ventas', v, { ...cobro, monto_cobrado: 435 })
    expect(porCobrar((await listarVentas(finca.id))[0])).toBe(0)
    await expect(actualizarRegistro('ventas', v, { comprador: 'Y' })).rejects.toMatchObject({ code: '40001' })
  })

  it('quita registros y no acepta nada en una finca archivada', async () => {
    const gasto = { fincaId: finca.id, categoria: 'otro', monto: 10, fecha: hoy }
    await crearCosto(gasto)
    const [c] = await listarCostos(finca.id)
    await quitarRegistro('costos', c)
    expect(await listarCostos(finca.id)).toEqual([])
    await archivarFinca(finca.id, finca.revision)
    expect(await listarFincas()).toEqual([])
    await expect(crearCosto(gasto)).rejects.toMatchObject({ message: 'La finca está archivada' })
  })
})

describe('modo prototipo: cuentas', () => {
  it('avisa correo repetido o desconocido, y sin sesión no guarda', async () => {
    expect(mensajeError((await crear('productor@ejemplo.com')).error)).toBe(
      'Ese correo ya tiene una cuenta',
    )
    expect((await entrar('nadie@prueba.com')).error?.message).toMatch(/no tiene cuenta/)
    await expect(crearFincaDeclarada({ nombre: 'A', areaTareas: 1 })).rejects.toThrow('sesión')
  })
})

describe('modo prototipo: mercado', () => {
  it('va de la publicación al envío cotizado con tres cuentas', async () => {
    await entrar('productor@ejemplo.com')
    await crearPublicacion({ tipo: 'producto', titulo: 'Auyama fresca', precio: 100 })
    const [pub] = await listarPublicaciones({ texto: 'auyama, (fresca' }).then((r) =>
      r.length ? r : listarPublicaciones({ texto: 'AUYAMA' }),
    )
    await expect(crearPedido({ publicacionId: pub.id, cantidad: 1 })).rejects.toMatchObject({
      message: 'No puedes pedir tu propia publicación',
    })

    await entrar('comprador@ejemplo.com')
    const pedidoId = await crearPedido({ publicacionId: pub.id, cantidad: 3, quiereLogistica: true })
    const [mio] = await misPedidos()
    await expect(cambiarEstadoPedido(mio.id, 'aceptado', mio.revision)).rejects.toMatchObject({
      message: 'Ese cambio no está permitido en este pedido',
    })
    await solicitarLogistica({ pedidoId, origen: 'Mao', destino: 'Santiago' })
    expect(await esAdmin()).toBe(false)
    const [solicitud] = await misSolicitudesLogistica()
    await expect(cotizarLogistica(solicitud.id, 1)).rejects.toMatchObject({
      message: 'Solo el equipo Certic puede cotizar',
    })

    await entrar('equipo@ejemplo.com')
    expect(await esAdmin()).toBe(true)
    const [s] = await listarLogisticaAdmin()
    expect(s.mercado_pedidos?.mercado_publicaciones?.titulo).toBe('Auyama fresca')
    await cotizarLogistica(s.id, 2500)

    await entrar('productor@ejemplo.com')
    const [recibido] = await pedidosRecibidos()
    await cambiarEstadoPedido(recibido.id, 'aceptado', recibido.revision)
    expect(await misPublicaciones()).toHaveLength(2)

    await entrar('comprador@ejemplo.com')
    expect((await misPedidos())[0].estado).toBe('aceptado')
    expect((await misSolicitudesLogistica())[0].costo_estimado).toBe(2500)
  })
})

describe('modo prototipo: pedido cancelado', () => {
  it('cancela también su envío', async () => {
    await entrar('comprador@ejemplo.com')
    const pedidoId = await crearPedido({ publicacionId: 'ej-pub-1', cantidad: 2 })
    await solicitarLogistica({ pedidoId, origen: 'Mao', destino: 'Santiago' })
    const [p] = await misPedidos()
    await cambiarEstadoPedido(p.id, 'cancelado', p.revision)
    expect((await misSolicitudesLogistica())[0].estado).toBe('cancelada')
  })
})

describe('fechas de RD', () => {
  it('a las 9 p. m. sigue siendo hoy', () => {
    expect(hoyRD(Date.parse('2026-12-29T01:00:00Z'))).toBe('2026-12-28')
  })
})
