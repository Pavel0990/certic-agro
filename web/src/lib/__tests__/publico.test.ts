import { describe, it, expect } from 'vitest'
import { esRutaPublica, tokenDesdeHash, urlVistaPublica } from '../publico'

describe('esRutaPublica', () => {
  it('reconoce /t y /t/', () => {
    expect(esRutaPublica('/t')).toBe(true)
    expect(esRutaPublica('/t/')).toBe(true)
  })
  it('rechaza otras rutas', () => {
    expect(esRutaPublica('/')).toBe(false)
    expect(esRutaPublica('/tareas')).toBe(false)
    expect(esRutaPublica('/login')).toBe(false)
  })
})

describe('tokenDesdeHash', () => {
  it('extrae el token del hash', () => {
    expect(tokenDesdeHash('#abc123')).toBe('abc123')
    expect(tokenDesdeHash('abc123')).toBe('abc123')
  })
  it('decodifica y recorta', () => {
    expect(tokenDesdeHash('#a%20b')).toBe('a b')
  })
  it('devuelve null si está vacío', () => {
    expect(tokenDesdeHash('')).toBeNull()
    expect(tokenDesdeHash('#')).toBeNull()
  })
})

describe('urlVistaPublica', () => {
  it('pone el token en el hash y lo codifica', () => {
    expect(urlVistaPublica('abc', 'https://app.certic')).toBe('https://app.certic/t#abc')
    expect(urlVistaPublica('a/b', 'https://app.certic')).toBe('https://app.certic/t#a%2Fb')
  })
  it('tolera origin con barra final y sin origin', () => {
    expect(urlVistaPublica('abc', 'https://app.certic/')).toBe('https://app.certic/t#abc')
    expect(urlVistaPublica('abc')).toBe('/t#abc')
  })
})
