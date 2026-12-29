// Trazos de mobile/src/components/ui/Icono.tsx y de diseno/pantallas.
const TRAZOS = {
  atras: 'M15 6l-6 6 6 6',
  check: 'M20 6 9 17l-5-5',
  hoja: 'M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19 13 11',
  casa: 'M4 11l8-6 8 6v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
  mapa: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  lista: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  dinero:
    'M12 5v14M15.5 8.5a3 3 0 0 0-3-1.5h-1a2.5 2.5 0 0 0 0 5h1a2.5 2.5 0 0 1 0 5h-1a3 3 0 0 1-3-1.5',
  persona: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-3.5 3-6 7-6s7 2.5 7 6',
  mercado:
    'M6 6h15l-2 9H8zM6 6 5 3H2M10.5 20a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM19.5 20a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z',
  camion:
    'M3 7h11v9H3zM14 10h4l3 3v3h-7M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM19 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  mas: 'M12 5v14M5 12h14',
  buscar: 'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM20 20l-3.5-3.5',
}

export type NombreIcono = keyof typeof TRAZOS

export function Icono({ nombre, tamano = 22 }: { nombre: NombreIcono; tamano?: number }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={TRAZOS[nombre]}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
