import { describe, it, expect } from 'vitest'
import {
  enlaceWhatsApp,
  mensajeWhatsAppTarea,
  normalizarTelefono,
  type ContextoTarea,
} from '../compartir'
import type { Tarea } from '../tareas'

function tarea(parcial: Partial<Tarea> = {}): Tarea {
  return {
    id: 't1',
    finca_id: 'f1',
    lote_id: null,
    tipo_labor_id: 'tl1',
    titulo: 'Fumigar',
    descripcion: null,
    fecha_programada: '2026-12-22',
    estado: 'pendiente',
    recurrencia_dias: null,
    serie_id: null,
    completada_at: null,
    asignado_a: null,
    created_at: '2026-12-20T12:00:00Z',
    updated_at: '2026-12-20T12:00:00Z',
    tipos_labor: { nombre: 'Fumigación' },
    ...parcial,
  }
}

describe('normalizarTelefono', () => {
  it('deja solo dígitos', () => {
    expect(normalizarTelefono('+1 (809) 555-1234')).toBe('18095551234')
    expect(normalizarTelefono('')).toBe('')
  })
})

describe('mensajeWhatsAppTarea', () => {
  it('incluye título, labor, fecha y estado', () => {
    const m = mensajeWhatsAppTarea(tarea())
    expect(m).toContain('*Fumigar*')
    expect(m).toContain('Labor: Fumigación')
    expect(m).toContain('Fecha: mar 22 dic')
    expect(m).toContain('Estado: Pendiente')
  })

  it('omite finca y lote cuando no se dan; no deja líneas vacías', () => {
    const m = mensajeWhatsAppTarea(tarea())
    expect(m).not.toContain('Finca:')
    expect(m).not.toContain('Lote:')
    expect(m.split('\n').every((l) => l.trim().length > 0)).toBe(true)
  })

  it('incluye finca, lote, recurrencia y nota cuando existen', () => {
    const ctx: ContextoTarea = { finca: 'La Esperanza', lote: 'Norte' }
    const m = mensajeWhatsAppTarea(
      tarea({ recurrencia_dias: 7, descripcion: 'Usar dosis baja' }),
      ctx,
    )
    expect(m).toContain('Finca: La Esperanza')
    expect(m).toContain('Lote: Norte')
    expect(m).toContain('cada 7 días')
    expect(m).toContain('Nota: Usar dosis baja')
  })

  it('usa labor del contexto por encima del embebido', () => {
    expect(mensajeWhatsAppTarea(tarea(), { labor: 'Riego' })).toContain('Labor: Riego')
  })

  it('incluye el enlace público cuando se pasa url', () => {
    const m = mensajeWhatsAppTarea(tarea(), { url: 'https://app.certic/t#abc' })
    expect(m).toContain('Ver: https://app.certic/t#abc')
  })

  it('no añade línea de enlace si url es null', () => {
    expect(mensajeWhatsAppTarea(tarea(), { url: null })).not.toContain('Ver:')
  })
})

describe('enlaceWhatsApp', () => {
  it('sin teléfono abre el selector y codifica el texto', () => {
    const url = enlaceWhatsApp('hola mundo & más')
    expect(url.startsWith('https://wa.me/?text=')).toBe(true)
    expect(url).toContain(encodeURIComponent('hola mundo & más'))
  })

  it('con teléfono lo normaliza en la ruta', () => {
    const url = enlaceWhatsApp('hola', '+1 809-555-1234')
    expect(url.startsWith('https://wa.me/18095551234?text=')).toBe(true)
  })
})
