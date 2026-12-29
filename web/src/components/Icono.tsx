const TRAZOS = {
  inicio: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  agenda: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4',
  registros: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  mercado: 'M4 9h16l-1 11H5zM8 9V7a4 4 0 0 1 8 0v2',
  fincas: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l8-8',
  admin: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
}

export type NombreIcono = keyof typeof TRAZOS

export function Icono({ nombre }: { nombre: NombreIcono }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d={TRAZOS[nombre]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
