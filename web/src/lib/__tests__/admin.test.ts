import { describe, it, expect } from 'vitest'
import { ESTADOS_COTIZABLES } from '../admin'
import { ESTADOS_LOGISTICA } from '../logistica'

describe('admin · estados cotizables', () => {
  it('no incluye "solicitada" (ese es el estado inicial del comprador)', () => {
    expect(ESTADOS_COTIZABLES).not.toContain('solicitada')
  })
  it('todos los estados cotizables tienen etiqueta legible', () => {
    for (const e of ESTADOS_COTIZABLES) {
      expect(ESTADOS_LOGISTICA[e]).toBeTruthy()
    }
  })
  it('incluye el flujo de gestión esperado', () => {
    expect(ESTADOS_COTIZABLES).toEqual(['cotizada', 'en_ruta', 'entregada', 'cancelada'])
  })
})
