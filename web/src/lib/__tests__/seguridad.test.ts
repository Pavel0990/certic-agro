import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

// Recorre todo el código del frontend y verifica que no se cuele nada peligroso.
// El frontend es PÚBLICO: solo puede usar la anon key; cualquier secreto aquí
// quedaría expuesto a todos los usuarios.

const SRC = join(process.cwd(), 'src')

function archivosFuente(dir: string): string[] {
  const out: string[] = []
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre)
    if (statSync(ruta).isDirectory()) {
      out.push(...archivosFuente(ruta))
    } else if (/\.(ts|tsx|js|jsx)$/.test(nombre) && !/\.test\.(ts|tsx)$/.test(nombre)) {
      // Se excluyen los propios archivos de prueba (mencionan 'service_role' a propósito).
      out.push(ruta)
    }
  }
  return out
}

describe('seguridad del frontend', () => {
  const archivos = archivosFuente(SRC)

  it('encuentra archivos fuente para revisar', () => {
    expect(archivos.length).toBeGreaterThan(0)
  })

  it('NUNCA referencia la service_role key', () => {
    const culpables: string[] = []
    for (const f of archivos) {
      const texto = readFileSync(f, 'utf8')
      if (/service[_-]?role/i.test(texto)) culpables.push(f)
    }
    expect(culpables, `service_role encontrada en: ${culpables.join(', ')}`).toEqual([])
  })

  it('no contiene claves JWT embebidas (posibles secretos)', () => {
    const jwt = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/
    const culpables: string[] = []
    for (const f of archivos) {
      if (jwt.test(readFileSync(f, 'utf8'))) culpables.push(f)
    }
    expect(culpables, `JWT embebido en: ${culpables.join(', ')}`).toEqual([])
  })

  it('las credenciales de Supabase se leen de variables de entorno, no hardcodeadas', () => {
    const cliente = readFileSync(join(SRC, 'lib', 'supabase.ts'), 'utf8')
    expect(cliente).toMatch(/import\.meta\.env\.VITE_SUPABASE_URL/)
    expect(cliente).toMatch(/import\.meta\.env\.VITE_SUPABASE_ANON_KEY/)
    // No debe haber una URL de proyecto supabase.co real escrita a mano.
    expect(cliente).not.toMatch(/https:\/\/[a-z0-9]{20}\.supabase\.co/)
  })
})
