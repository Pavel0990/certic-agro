import { describe, it, expect } from 'vitest'
import { totalCostos, type Costo } from '../costos'

function costo(monto: number): Costo {
  return {
    id: crypto.randomUUID(),
    finca_id: 'f',
    lote_id: null,
    tarea_id: null,
    categoria: 'insumo',
    descripcion: null,
    monto,
    fecha: '2026-12-01',
    revision: 1,
    created_at: '2026-12-01T00:00:00Z',
  }
}

describe('totalCostos', () => {
  it('suma 0 para una lista vacía', () => {
    expect(totalCostos([])).toBe(0)
  })
  it('suma los montos', () => {
    expect(totalCostos([costo(1500), costo(500.5), costo(99.5)])).toBe(2100)
  })
})
