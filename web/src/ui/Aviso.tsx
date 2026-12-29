import { useAviso } from '../lib/avisos'

export function Aviso() {
  const aviso = useAviso()
  return (
    <div role="status" className="zona-aviso">
      {aviso && <p className="aviso">{aviso.texto}</p>}
    </div>
  )
}
