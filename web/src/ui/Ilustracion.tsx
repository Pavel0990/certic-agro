import type { TipoMercado } from '../lib/mercado'

/** Dibujos en el estilo de diseno/pantallas/Mercado: todavía no hay fotos reales. */
export function Ilustracion({ tipo }: { tipo: TipoMercado }) {
  return (
    <svg
      width="64"
      height="72"
      viewBox="0 0 64 72"
      aria-hidden="true"
      fill="#fff"
      stroke="#1e6b3f"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {tipo === 'agroquimico' && (
        <>
          <path d="M14 10Q32 2 50 10L56 62Q32 70 8 62Z" />
          <path d="M20 30h24M22 40h20" fill="none" />
        </>
      )}
      {tipo === 'producto' && (
        <>
          <path d="M14 16c0 26 14 42 38 42 5 0 6-6 1-8C36 45 26 34 23 14c-1-5-9-4-9 2Z" />
          <path d="M18 14l-2-7M32 50c-7-6-11-14-13-24" fill="none" />
        </>
      )}
      {tipo === 'finca' && (
        <>
          <path d="M6 22 24 14l16 8 18-8v38l-18 8-16-8-18 8Z" />
          <path d="M24 14v38M40 22v38" fill="none" />
        </>
      )}
    </svg>
  )
}
