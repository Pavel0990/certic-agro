// Traduce errores de Supabase/Postgres/PostgREST a mensajes claros en español.
// Clave de seguridad: nunca mostramos detalles internos crudos al usuario final,
// salvo los mensajes que los propios triggers del esquema ya escriben en español.

interface ErrorConCodigo {
  code?: string
  message?: string
}

function leer(err: unknown): ErrorConCodigo {
  if (err && typeof err === 'object') {
    const o = err as Record<string, unknown>
    return {
      code: typeof o.code === 'string' ? o.code : undefined,
      message: typeof o.message === 'string' ? o.message : undefined,
    }
  }
  if (typeof err === 'string') return { message: err }
  return {}
}

export function mensajeError(err: unknown): string {
  const { code, message } = leer(err)
  const msg = message ?? ''

  // --- Errores de autenticación (supabase-js / GoTrue) ---
  if (/invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos'
  if (/user already registered/i.test(msg)) return 'Ese correo ya tiene una cuenta'
  if (/password should be at least/i.test(msg))
    return 'La contraseña debe tener al menos 6 caracteres'
  if (/email not confirmed/i.test(msg))
    return 'Falta confirmar el correo (o desactiva "Confirm email" en Supabase para desarrollo)'

  // --- Errores de Postgres por código (SQLSTATE) ---
  switch (code) {
    case '40001': // serialization_failure: lo usa chequear_revision()
      return 'Este registro cambió en otro dispositivo. Requiere revisión antes de guardar.'
    case '23505': // unique_violation
      return 'Ya existe un registro con esos datos'
    case '23503': // foreign_key_violation
      return 'Falta un dato relacionado o la referencia no existe'
    case '23502': // not_null_violation
      return 'Falta completar un campo obligatorio'
    case '23514': // check_violation
      return 'Algún valor no cumple las reglas del sistema'
    case '42501': // insufficient_privilege (RLS)
    case 'PGRST301':
      return 'No tienes permiso para esta acción'
    case 'P0001':
      // RAISE EXCEPTION de nuestros triggers: ya vienen en español y son seguros de mostrar.
      return msg || 'No se pudo completar la operación'
  }

  // --- Red / conexión ---
  if (/failed to fetch|networkerror|fetch failed/i.test(msg))
    return 'Sin conexión con el servidor. Revisa tu internet e inténtalo de nuevo.'

  return msg || 'Ocurrió un error inesperado'
}
