/**
 * Fecha de hoy (AAAA-MM-DD) en República Dominicana, que es UTC−4 todo el año.
 * Con la hora UTC, después de las 8 p. m. ya saldría la fecha de mañana.
 */
export function hoyRD(ahora = Date.now()): string {
  return new Date(ahora - 4 * 3_600_000).toISOString().slice(0, 10)
}

export function sumarDias(iso: string, dias: number): string {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}
