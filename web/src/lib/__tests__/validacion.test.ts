import { describe, it, expect } from 'vitest'
import {
  esFechaISOValida,
  validarCosecha,
  validarCosto,
  validarFinca,
  validarLote,
  validarTarea,
  validarVenta,
} from '../validacion'

describe('esFechaISOValida', () => {
  it('acepta fechas ISO reales', () => {
    expect(esFechaISOValida('2026-12-14')).toBe(true)
    expect(esFechaISOValida('2024-02-29')).toBe(true) // bisiesto
  })
  it('rechaza formatos o fechas imposibles', () => {
    expect(esFechaISOValida('14/12/2026')).toBe(false)
    expect(esFechaISOValida('2026-13-01')).toBe(false)
    expect(esFechaISOValida('2026-02-31')).toBe(false)
    expect(esFechaISOValida('')).toBe(false)
  })
})

describe('validarFinca', () => {
  it('acepta una finca válida', () => {
    expect(validarFinca({ nombre: 'La Esperanza', areaTareas: 25 }).ok).toBe(true)
  })
  it('exige nombre', () => {
    const r = validarFinca({ nombre: '   ', areaTareas: 25 })
    expect(r.ok).toBe(false)
    expect(r.errores.join()).toMatch(/nombre/i)
  })
  it('exige área > 0 (refleja el CHECK del esquema)', () => {
    expect(validarFinca({ nombre: 'X', areaTareas: 0 }).ok).toBe(false)
    expect(validarFinca({ nombre: 'X', areaTareas: -3 }).ok).toBe(false)
    expect(validarFinca({ nombre: 'X', areaTareas: Number.NaN }).ok).toBe(false)
  })
})

describe('validarLote', () => {
  it('acepta lote con área o sin área (opcional)', () => {
    expect(validarLote({ nombre: 'Lote norte', areaTareas: 10 }).ok).toBe(true)
    expect(validarLote({ nombre: 'Lote sur', areaTareas: null }).ok).toBe(true)
  })
  it('exige nombre y, si hay área, que sea > 0', () => {
    expect(validarLote({ nombre: '', areaTareas: null }).ok).toBe(false)
    expect(validarLote({ nombre: 'X', areaTareas: 0 }).ok).toBe(false)
    expect(validarLote({ nombre: 'X', areaTareas: -2 }).ok).toBe(false)
  })
})

describe('validarTarea', () => {
  const base = {
    tipoLaborId: 'abc',
    titulo: 'Fumigar lote 2',
    fechaProgramada: '2026-12-20',
    recurrenciaDias: null as number | null,
  }
  it('acepta una tarea válida', () => {
    expect(validarTarea(base).ok).toBe(true)
  })
  it('exige tipo de labor y título', () => {
    expect(validarTarea({ ...base, tipoLaborId: '' }).ok).toBe(false)
    expect(validarTarea({ ...base, titulo: '' }).ok).toBe(false)
  })
  it('valida la recurrencia dentro de 1..365', () => {
    expect(validarTarea({ ...base, recurrenciaDias: 0 }).ok).toBe(false)
    expect(validarTarea({ ...base, recurrenciaDias: 366 }).ok).toBe(false)
    expect(validarTarea({ ...base, recurrenciaDias: 7 }).ok).toBe(true)
    expect(validarTarea({ ...base, recurrenciaDias: 7.5 }).ok).toBe(false)
  })
})

describe('validarCosto', () => {
  it('acepta un gasto válido', () => {
    expect(validarCosto({ categoria: 'insumo', monto: 1500, fecha: '2026-12-01' }).ok).toBe(true)
    expect(validarCosto({ categoria: 'mano_obra', monto: 0, fecha: '2026-12-01' }).ok).toBe(true)
  })
  it('rechaza categoría fuera del enum y montos negativos', () => {
    expect(validarCosto({ categoria: 'viaje', monto: 10, fecha: '2026-12-01' }).ok).toBe(false)
    expect(validarCosto({ categoria: 'otro', monto: -1, fecha: '2026-12-01' }).ok).toBe(false)
  })
})

describe('validarCosecha', () => {
  it('acepta una cosecha válida', () => {
    expect(validarCosecha({ cantidad: 120, unidadId: 'caja', fecha: '2026-12-01' }).ok).toBe(true)
  })
  it('exige cantidad > 0 y unidad', () => {
    expect(validarCosecha({ cantidad: 0, unidadId: 'caja', fecha: '2026-12-01' }).ok).toBe(false)
    expect(validarCosecha({ cantidad: 5, unidadId: '', fecha: '2026-12-01' }).ok).toBe(false)
  })
})

describe('validarVenta', () => {
  const base = {
    comprador: 'Exportadora X',
    cantidad: 100,
    precioUnitario: 50,
    fecha: '2026-12-01',
    montoCobrado: 0,
    fechaUltimoCobro: null as string | null,
  }
  it('acepta una venta sin cobro', () => {
    expect(validarVenta(base).ok).toBe(true)
  })
  it('acepta cobro parcial con fecha de cobro', () => {
    expect(
      validarVenta({ ...base, montoCobrado: 2000, fechaUltimoCobro: '2026-12-02' }).ok,
    ).toBe(true)
  })
  it('rechaza cobro mayor que el total (regla del esquema)', () => {
    // total = 100 * 50 = 5000
    const r = validarVenta({ ...base, montoCobrado: 6000, fechaUltimoCobro: '2026-12-02' })
    expect(r.ok).toBe(false)
    expect(r.errores.join()).toMatch(/superar el total/i)
  })
  it('exige fecha de cobro si hubo cobro', () => {
    const r = validarVenta({ ...base, montoCobrado: 1000, fechaUltimoCobro: null })
    expect(r.ok).toBe(false)
    expect(r.errores.join()).toMatch(/último cobro/i)
  })
  it('exige comprador', () => {
    expect(validarVenta({ ...base, comprador: '  ' }).ok).toBe(false)
  })
})
