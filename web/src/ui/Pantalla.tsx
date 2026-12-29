import type { ReactNode } from 'react'
import { useDatos } from '../lib/datos'
import { iniciales } from '../lib/reglas'
import { ir, volver } from '../lib/ruta'
import { modoPrototipo } from '../lib/supabase'
import { Boton } from './Boton'
import { Chip } from './Campos'
import { Icono } from './Icono'

export function Pantalla({
  titulo,
  subtitulo,
  atras,
  derecha,
  flotante,
  children,
}: {
  titulo: string
  subtitulo?: string
  /** Muestra la flecha; es la ruta a la que vuelve si se entró por un enlace. */
  atras?: string
  derecha?: ReactNode
  flotante?: ReactNode
  children?: ReactNode
}) {
  const { perfil } = useDatos()
  return (
    <main className={`pantalla${atras ? ' angosta' : ''}${flotante ? ' con-flotante' : ''}`}>
      <header className="cabecera">
        {atras && (
          <button
            type="button"
            className="redondo"
            aria-label="Volver"
            onClick={() => volver(atras)}
          >
            <Icono nombre="atras" />
          </button>
        )}
        <div className="crece">
          <h1>{titulo}</h1>
          {subtitulo && <p className="etiqueta">{subtitulo}</p>}
        </div>
        {derecha}
        {!atras && (
          <button
            type="button"
            className="avatar solo-movil"
            aria-label="Perfil"
            onClick={() => ir('/perfil')}
          >
            {iniciales(perfil.nombre) || <Icono nombre="persona" />}
          </button>
        )}
      </header>
      {children}
      {flotante}
    </main>
  )
}

/** Cambia la finca activa. Con una sola finca no hay nada que elegir (D19). */
export function SelectorFinca() {
  const { fincas, finca, activar } = useDatos()
  if (fincas.length < 2) return null
  return (
    <div className="chips tira">
      {fincas.map((f) => (
        <Chip key={f.id} activo={f.id === finca?.id} onClick={() => activar(f.id)}>
          {f.nombre}
        </Chip>
      ))}
    </div>
  )
}

/** Mismo texto en toda la app (RF-SYN-02, D16). */
export function EstadoGuardado() {
  return (
    <span className={modoPrototipo ? 'guardado' : 'guardado servidor'}>
      <Icono nombre="check" tamano={16} />
      {modoPrototipo ? (
        <span>
          Guardado en este <span className="solo-movil">teléfono</span>
          <span className="solo-pc">navegador</span>
        </span>
      ) : (
        'Guardado en el servidor'
      )}
    </span>
  )
}

/** Sin finca no hay dónde registrar: lleva directo a crearla. */
export function SinFinca({ titulo, atras }: { titulo: string; atras?: string }) {
  return (
    <Pantalla titulo={titulo} subtitulo="Primero hace falta una finca" atras={atras}>
      <Boton onClick={() => ir('/finca/nueva')}>Crear mi primera finca</Boton>
    </Pantalla>
  )
}
