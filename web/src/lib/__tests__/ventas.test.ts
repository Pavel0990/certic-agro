import { describe, it, expect } from 'vitest'
import { porCobrar, totalPorCobrar, totalVendido, type Venta } from '../ventas'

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
