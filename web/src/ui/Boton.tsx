import { useEffect, useRef, useState, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  onClick?: () => unknown
  variante?: 'negro' | 'blanco' | 'lima' | 'gris' | 'salir'
  tipo?: 'button' | 'submit'
  flotante?: boolean
  disabled?: boolean
}

/** Mientras `onClick` está guardando no acepta otro toque: evita registros dobles. */
export function Boton({
  children,
  onClick,
  variante = 'negro',
  tipo = 'button',
  flotante = false,
  disabled = false,
}: Props) {
  const [ocupado, setOcupado] = useState(false)

  async function tocar() {
    setOcupado(true)
    try {
      await onClick?.()
    } finally {
      setOcupado(false)
    }
  }

  return (
    <button
      type={tipo}
      className={`boton ${variante}${flotante ? ' flotante' : ''}`}
      disabled={disabled || ocupado}
      onClick={onClick ? () => void tocar() : undefined}
    >
      {children}
    </button>
  )
}

/** Pide un segundo toque antes de archivar, porque no se puede deshacer. */
export function BotonArchivar({
  children,
  onConfirmar,
}: {
  children: string
  onConfirmar: () => unknown
}) {
  const [seguro, setSeguro] = useState(false)
  const reloj = useRef(0)
  useEffect(() => () => window.clearTimeout(reloj.current), [])

  return (
    <button
      type="button"
      className={seguro ? 'boton archivar seguro' : 'boton archivar'}
      onClick={() => {
        window.clearTimeout(reloj.current)
        setSeguro(!seguro)
        if (seguro) onConfirmar()
        else reloj.current = window.setTimeout(() => setSeguro(false), 4000)
      }}
    >
      {seguro ? 'Toca otra vez para confirmar' : children}
    </button>
  )
}
