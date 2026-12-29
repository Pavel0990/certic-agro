import { describe, it, expect } from 'vitest'
import { mensajeError } from '../errores'

describe('mensajeError', () => {
  it('traduce el conflicto de concurrencia (40001) a "Requiere revisión"', () => {
    expect(mensajeError({ code: '40001', message: 'Conflicto...' })).toMatch(/revisi/i)
  })

  it('traduce violaciones comunes de Postgres', () => {
    expect(mensajeError({ code: '23505' })).toMatch(/ya existe/i)
    expect(mensajeError({ code: '23514' })).toMatch(/no cumple/i)
    expect(mensajeError({ code: '42501' })).toMatch(/permiso/i)
  })

  it('muestra tal cual los mensajes en español de nuestros triggers (P0001)', () => {
    expect(mensajeError({ code: 'P0001', message: 'La finca está archivada' })).toBe(
      'La finca está archivada',
    )
  })

  it('traduce errores de autenticación', () => {
    expect(mensajeError({ message: 'Invalid login credentials' })).toMatch(/incorrect/i)
    expect(mensajeError({ message: 'User already registered' })).toMatch(/ya tiene/i)
  })

  it('detecta fallos de red', () => {
    expect(mensajeError({ message: 'Failed to fetch' })).toMatch(/conexi/i)
  })

  it('nunca devuelve vacío', () => {
    expect(mensajeError(undefined)).not.toBe('')
    expect(mensajeError(null)).not.toBe('')
    expect(mensajeError({})).not.toBe('')
  })
})
