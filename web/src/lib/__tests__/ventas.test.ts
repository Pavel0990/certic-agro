import { describe, it, expect } from 'vitest'
import { origenVenta, porCobrar, totalPorCobrar, totalVendido, type Venta } from '../ventas'
import { etiquetaCosecha } from '../cosechas'

function venta(total: number, cobrado: number): Venta {
  return {
    id: crypto.randomUUID(),
    finca_id: 'f',
    cosecha_id: null,
    comprador: 'X',
    cantidad: 1,
    unidad_id: 'caja',
    precio_unitario: total,
    total,
    fecha: '2026-12-01',
    monto_cobrado: cobrado,
    fecha_ultimo_cobro: cobrado > 0 ? '2026-12-01' : null,
    revision: 1,
    created_at: '2026-12-01T00:00:00Z',
  }
}

describe('cálculos de ventas', () => {
  it('porCobrar = total - cobrado', () => {
    expect(porCobrar(venta(1000, 300))).toBe(700)
    expect(porCobrar(venta(1000, 1000))).toBe(0)
  })
  it('totales agregan sobre la lista', () => {
    const vs = [venta(1000, 300), venta(500, 500), venta(200, 0)]
    expect(totalVendido(vs)).toBe(1700)
    expect(totalPorCobrar(vs)).toBe(700 + 0 + 200)
  })
})

describe('trazabilidad venta ↔ cosecha', () => {
  it('etiquetaCosecha incluye fecha, cantidad y unidad', () => {
    expect(etiquetaCosecha({ fecha: '2026-01-15', cantidad: 120, unidad_id: 'caja', cinta: null })).toBe(
      '2026-01-15 · 120 caja',
    )
  })
  it('etiquetaCosecha usa el nombre de unidad y muestra la cinta', () => {
    expect(
      etiquetaCosecha({ fecha: '2026-01-15', cantidad: 120, unidad_id: 'caja', cinta: 'Azul' }, 'Cajas'),
    ).toBe('2026-01-15 · 120 Cajas (Azul)')
  })
  it('origenVenta muestra la cosecha enlazada o — cuando no hay', () => {
    const base = venta(1000, 0)
    expect(origenVenta(base)).toBe('—')
    expect(
      origenVenta({
        ...base,
        cosechas: { fecha: '2026-01-15', cantidad: 50, unidad_id: 'caja', cinta: 'Roja' },
      }),
    ).toBe('2026-01-15 · 50 caja (Roja)')
  })
})
