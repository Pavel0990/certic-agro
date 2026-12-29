import { beforeEach, describe, expect, it } from 'vitest'
import { cargarFinca } from '../datos'
import {
  archivarCosecha,
  guardarCosecha,
  guardarCosto,
  guardarFinca,
  guardarLabor,
  guardarLote,
  guardarVenta,
} from '../escritura'
import { hoyRD, sumarDias } from '../fechas'
import { listarFincas } from '../fincas'
import { aceptarTerminos, guardarPerfil, leerPerfil, TERMINOS_VERSION } from '../perfil'
import { reiniciarPrototipo, supabase } from '../supabase'
import { completarTarea, reabrirTarea } from '../tareas'

const hoy = hoyRD()
let finca: string
const datos = () => cargarFinca(finca)

const LABOR = {
  tipoLaborId: 'labor-riego',
  titulo: 'Riego',
  loteId: null as string | null,
  fecha: hoy,
  asignadoA: 'José',
  recurrenciaDias: 7 as number | null,
  descripcion: '',
}
const VENTA = {
  comprador: 'Exportadora',
  cantidad: 60,
  unidadId: 'caja',
  precio: 100,
  cobrado: 1000 as number | null,
  fecha: hoy,
  cosechaId: null as string | null,
}

beforeEach(async () => {
  reiniciarPrototipo()
  await supabase.auth.signUp({ email: 'ana@prueba.com', password: '' })
  finca = await guardarFinca(null, { nombre: ' Prueba ', cultivoId: null, areaTareas: 10 })
})

describe('finca y lotes', () => {
  it('edita la finca y recalcula el área', async () => {
    const [vieja] = await listarFincas()
    await guardarFinca(vieja, { nombre: 'Nueva', cultivoId: 'cultivo-banano', areaTareas: 20 })
    expect((await listarFincas())[0]).toMatchObject({ nombre: 'Nueva', area_m2: 12577.2 })
    await expect(
      guardarFinca(null, { nombre: ' ', cultivoId: null, areaTareas: 1 }),
    ).rejects.toThrow('nombre')
  })

  it('no repite el nombre de un lote', async () => {
    await guardarLote(finca, await datos(), { nombre: 'Norte', areaTareas: null })
    await expect(
      guardarLote(finca, await datos(), { nombre: 'norte ', areaTareas: 2 }),
    ).rejects.toThrow('Ya hay un lote')
  })
})

describe('labores', () => {
  it('hacer, deshacer y volver a hacer no duplica la siguiente', async () => {
    await guardarLabor(null, finca, await datos(), LABOR)
    let [t] = (await datos()).tareas
    expect(t.asignado_a).toBe('José')
    expect(await completarTarea(t)).toBe(sumarDias(hoy, 7))
    expect(await completarTarea(t)).toBeNull()

    let todas = (await datos()).tareas
    expect(todas).toHaveLength(2)
    t = todas.find((x) => x.estado === 'hecha')!
    await reabrirTarea(t, todas)
    todas = (await datos()).tareas
    expect(todas.map((x) => x.estado)).toEqual(['pendiente'])

    await completarTarea(todas[0])
    expect((await datos()).tareas).toHaveLength(2)
  })

  it('el gasto sigue el lote de su labor (RN-09)', async () => {
    await guardarLote(finca, await datos(), { nombre: 'Norte', areaTareas: null })
    await guardarLote(finca, await datos(), { nombre: 'Sur', areaTareas: null })
    const { lotes } = await datos()
    const id = await guardarLabor(null, finca, await datos(), { ...LABOR, loteId: lotes[0].id })
    const gasto = {
      categoria: 'insumo' as const,
      monto: 500,
      descripcion: '',
      fecha: hoy,
      tareaId: id,
      loteId: lotes[1].id,
    }
    await guardarCosto(null, finca, await datos(), gasto)
    expect((await datos()).costos[0].lote_id).toBe(lotes[0].id)

    const d = await datos()
    await guardarLabor(d.tareas[0], finca, d, { ...LABOR, loteId: lotes[1].id })
    expect((await datos()).costos[0].lote_id).toBe(lotes[1].id)
  })

  it('pide una repetición válida', async () => {
    await expect(
      guardarLabor(null, finca, await datos(), { ...LABOR, recurrenciaDias: 400 }),
    ).rejects.toThrow('365')
  })
})

describe('cosechas y ventas', () => {
  const COSECHA = { cantidad: 100, unidadId: 'caja', loteId: null, cinta: 'Azul', fecha: hoy }
  const vender = async (cambios: Partial<typeof VENTA>) =>
    guardarVenta(null, finca, await datos(), hoy, { ...VENTA, ...cambios })

  it('no deja vender más de lo cosechado ni bajar la cosecha por debajo', async () => {
    await guardarCosecha(null, finca, await datos(), COSECHA)
    const [c] = (await datos()).cosechas
    await vender({ cosechaId: c.id })
    await expect(vender({ cosechaId: c.id })).rejects.toThrow('quedan 40 cajas')
    await expect(vender({ cosechaId: c.id, unidadId: 'racimo' })).rejects.toThrow('otra unidad')
    const d = await datos()
    await expect(guardarCosecha(c, finca, d, { ...COSECHA, cantidad: 59 })).rejects.toThrow(
      'más que esa',
    )
    await expect(guardarCosecha(c, finca, d, { ...COSECHA, unidadId: 'kg' })).rejects.toThrow(
      'unidad',
    )
    await expect(archivarCosecha(c, d)).rejects.toThrow('tiene ventas')
    await guardarCosecha(c, finca, d, { ...COSECHA, cantidad: 60 })
    expect((await datos()).cosechas[0].cantidad).toBe(60)
  })

  it('cobra el resto editando la venta', async () => {
    await vender({ fecha: sumarDias(hoy, -5) })
    const [v] = (await datos()).ventas
    expect(v).toMatchObject({ total: 6000, fecha_ultimo_cobro: sumarDias(hoy, -5) })
    const d = await datos()
    await expect(
      guardarVenta(v, finca, d, hoy, { ...VENTA, cobrado: 6001 }),
    ).rejects.toThrow('total')
    await expect(vender({ cobrado: null })).rejects.toThrow('cuánto te pagaron')
    await guardarVenta(v, finca, d, hoy, { ...VENTA, cobrado: 6000 })
    expect((await datos()).ventas[0]).toMatchObject({ monto_cobrado: 6000, fecha_ultimo_cobro: hoy })
  })
})

describe('perfil', () => {
  it('guarda los datos y los términos aceptados', async () => {
    const id = (await supabase.auth.getUser()).data.user!.id
    expect((await leerPerfil(id)).terminos_version).toBeFalsy()
    await aceptarTerminos()
    await guardarPerfil(id, { nombre: 'Ana P', telefono: '', provincia: 'Valverde', municipio: '' })
    expect(await leerPerfil(id)).toMatchObject({
      nombre: 'Ana P',
      telefono: null,
      provincia: 'Valverde',
      terminos_version: TERMINOS_VERSION,
      rol: 'productor',
    })
    await expect(
      guardarPerfil(id, { nombre: ' ', telefono: '', provincia: '', municipio: '' }),
    ).rejects.toThrow('nombre')
  })
})
