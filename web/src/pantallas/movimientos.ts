export const CATEGORIAS = [
  { id: 'insumo', nombre: 'Insumo' },
  { id: 'mano_obra', nombre: 'Mano de obra' },
  { id: 'transporte', nombre: 'Transporte' },
  { id: 'maquinaria', nombre: 'Maquinaria' },
  { id: 'otro', nombre: 'Otro' },
] as const

/** Lo que la app entendió del número escrito (RF-FZA-09). */
export function interpretar(texto: string, n: number | null, mostrar: (n: number) => string) {
  if (!texto) return undefined
  return n === null ? 'Revisa el número. Usa punto para los centavos: 1500.50' : mostrar(n)
}
