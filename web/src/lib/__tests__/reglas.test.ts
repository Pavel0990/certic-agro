import { describe, expect, it } from 'vitest'
import type { Cosecha } from '../cosechas'
import type { Costo } from '../costos'
import {
  conUnidad,
  dinero,
  fechaCorta,
  iniciales,
  leerNumero,
  lunesDe,
  restoCosecha,
  resumenSemana,
  telefonoOculto,
  type DatosFinca,
} from '../reglas'
import type { Venta } from '../ventas'

const cosecha = (id: string, fecha: string, cantidad: number, unidad_id = 'caja') =>
  ({ id, fecha, cantidad, unidad_id }) as Cosecha
const venta = (
  id: string,
  fecha: string,
  cantidad: number,
  total: number,
  monto_cobrado: number,
  cosecha_id: string | null = null,
) => ({ id, fecha, cantidad, total, monto_cobrado, cosecha_id }) as Venta

describe('textos y números', () => {
  it('lee coma para miles y punto para decimales', () => {
    expect(leerNumero('1,250.50')).toBe(1250.5)
    expect(leerNumero(' RD$ 300 ')).toBe(300)
    for (const malo of ['', '1,25', '1.250,50', '-5', '3.999', 'abc', '9999999999'])
      expect(leerNumero(malo)).toBeNull()
  })

  it('escribe dinero, cantidades, fechas e iniciales', () => {
    expect(dinero(45000)).toBe('RD$\u00a045,000')
    expect(dinero(-12.5)).toBe('−RD$\u00a012.50')
    expect(conUnidad(1, 'caja')).toBe('1 caja')
    expect(conUnidad(1200, 'quintal')).toBe('1,200 quintales')
    expect(fechaCorta('2026-12-28')).toBe('lun 28 dic')
    expect(conUnidad(40, 'saco')).toBe('40 sacos')
    expect(telefonoOculto('809-555-1234')).toBe('•••• 1234')
    expect(telefonoOculto(null)).toBeNull()
    expect(iniciales('ana maría pérez')).toBe('AM')
    expect(iniciales('')).toBe('')
  })

  it('la semana va de lunes a domingo, también al cambiar de año', () => {
    expect(lunesDe('2026-12-28')).toBe('2026-12-28')
    expect(lunesDe('2027-01-03')).toBe('2026-12-28')
  })
})

describe('finanzas', () => {
  const d: DatosFinca = {
    lotes: [],
    tareas: [],
    costos: [
      { fecha: '2026-12-29', monto: 100.1 },
      { fecha: '2027-01-04', monto: 999 },
    ] as Costo[],
    cosechas: [cosecha('a', '2026-12-28', 50), cosecha('b', '2027-01-03', 3, 'quintal')],
    ventas: [
      venta('1', '2026-12-30', 20, 1000, 400, 'a'),
      venta('2', '2027-01-10', 10, 500, 0, 'a'),
    ],
  }

  it('resume solo la semana pedida y no mezcla unidades', () => {
    expect(resumenSemana(d, '2026-12-28')).toEqual({
      vendido: 1000,
      cobrado: 400,
      gastos: 100.1,
      porCobrar: 600,
      porCobrarOtras: 500,
      resultado: 299.9,
      siCobrasTodo: 899.9,
      produccion: [
        { unidad_id: 'caja', cantidad: 50 },
        { unidad_id: 'quintal', cantidad: 3 },
      ],
      sinValorar: [
        { unidad_id: 'caja', cantidad: 20 },
        { unidad_id: 'quintal', cantidad: 3 },
      ],
    })
  })

  it('caso de aceptación del MVP: 100 cajas, 60 vendidas a 500, 20,000 cobrados', () => {
    const r = resumenSemana(
      {
        lotes: [],
        tareas: [],
        costos: [],
        cosechas: [cosecha('a', '2026-12-28', 100)],
        ventas: [venta('1', '2026-12-29', 60, 30000, 20000, 'a')],
      },
      '2026-12-28',
    )
    expect(r).toMatchObject({ vendido: 30000, cobrado: 20000, porCobrar: 10000 })
    expect(r.sinValorar).toEqual([{ unidad_id: 'caja', cantidad: 40 }])
  })

  it('al editar una venta no se cuenta a sí misma', () => {
    expect(restoCosecha(d.cosechas[0], d.ventas)).toBe(20)
    expect(restoCosecha(d.cosechas[0], d.ventas, '1')).toBe(40)
  })
})
