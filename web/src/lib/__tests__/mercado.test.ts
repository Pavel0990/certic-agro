import { describe, it, expect } from 'vitest'
import { etiquetaTipo, formatoPrecio, validarPublicacion } from '../mercado'
import { validarPedido } from '../pedidos'
import { etiquetaEstadoLogistica, validarSolicitud } from '../logistica'

describe('formatoPrecio', () => {
  it('muestra "A convenir" cuando no hay precio', () => {
    expect(formatoPrecio({ precio: null, moneda: 'DOP', unidad: null })).toBe('A convenir')
  })
  it('formatea DOP con unidad', () => {
    expect(formatoPrecio({ precio: 1200, moneda: 'DOP', unidad: 'saco' })).toBe('RD$ 1,200 / saco')
  })
  it('formatea sin unidad', () => {
    expect(formatoPrecio({ precio: 2500000, moneda: 'DOP', unidad: null })).toBe('RD$ 2,500,000')
  })
})

describe('etiquetaTipo', () => {
  it('traduce los tipos', () => {
    expect(etiquetaTipo('producto')).toBe('Productos agrícolas')
    expect(etiquetaTipo('agroquimico')).toBe('Agroquímicos')
    expect(etiquetaTipo('finca')).toBe('Fincas')
  })
})

describe('validarPublicacion', () => {
  it('exige título', () => {
    const r = validarPublicacion({ tipo: 'producto', titulo: '   ' })
    expect(r.ok).toBe(false)
    expect(r.errores.join()).toMatch(/título/i)
  })
  it('rechaza precio negativo', () => {
    const r = validarPublicacion({ tipo: 'producto', titulo: 'X', precio: -1 })
    expect(r.ok).toBe(false)
  })
  it('acepta precio nulo (a convenir)', () => {
    expect(validarPublicacion({ tipo: 'finca', titulo: 'Finca', precio: null }).ok).toBe(true)
  })
})

describe('validarPedido', () => {
  it('exige cantidad > 0', () => {
    expect(validarPedido({ publicacionId: 'p', cantidad: 0 }).ok).toBe(false)
    expect(validarPedido({ publicacionId: 'p', cantidad: 5 }).ok).toBe(true)
  })
  it('rechaza precio ofrecido negativo', () => {
    expect(validarPedido({ publicacionId: 'p', cantidad: 1, precioOfrecido: -5 }).ok).toBe(false)
  })
})

describe('logística', () => {
  it('validarSolicitud exige origen y destino', () => {
    expect(validarSolicitud({ pedidoId: 'x', origen: '', destino: 'Mao' }).ok).toBe(false)
    expect(validarSolicitud({ pedidoId: 'x', origen: 'Santiago', destino: 'Mao' }).ok).toBe(true)
  })
  it('etiquetaEstadoLogistica traduce estados', () => {
    expect(etiquetaEstadoLogistica('solicitada')).toBe('Solicitada')
    expect(etiquetaEstadoLogistica('en_ruta')).toBe('En ruta')
  })
})
