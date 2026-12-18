import { describe, it, expect } from 'vitest'
import { calcularResumen } from '../resumen'
import type { Tarea } from '../tareas'
import type { Costo } from '../costos'
import type { Venta } from '../ventas'

function tarea(estado: Tarea['estado']): Tarea {
  return {
    id: crypto.randomUUID(),
    finca_id: 'f',
    lote_id: null,
    tipo_labor_id: 'tl',
    titulo: 't',
    descripcion: null,
    fecha_programada: '2026-12-01',
    estado,
    recurrencia_dias: null,
    serie_id: null,
    completada_at: null,
  }
}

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

describe('calcularResumen', () => {
  it('cuenta pendientes y agrega dinero', () => {
    const r = calcularResumen({
      tareas: [tarea('pendiente'), tarea('en_proceso'), tarea('hecha')],
      costos: [costo(1000), costo(500)],
      ventas: [venta(4000, 1000), venta(2000, 2000)],
    })
    expect(r.tareasPendientes).toBe(2) // pendiente + en_proceso
    expect(r.gastos).toBe(1500)
    expect(r.vendido).toBe(6000)
    expect(r.porCobrar).toBe(3000) // 3000 + 0
    // cobrado = vendido - porCobrar = 3000 ; balance = 3000 - 1500
    expect(r.balance).toBe(1500)
  })

  it('maneja finca vacía', () => {
    const r = calcularResumen({ tareas: [], costos: [], ventas: [] })
    expect(r).toEqual({ tareasPendientes: 0, gastos: 0, vendido: 0, porCobrar: 0, balance: 0 })
  })
})
