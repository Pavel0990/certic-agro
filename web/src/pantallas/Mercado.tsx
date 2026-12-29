import { useEffect, useState } from 'react'
import { useDatos } from '../lib/datos'
import { mensajeError } from '../lib/errores'
import {
  TIPOS,
  formatoPrecio,
  listarPublicaciones,
  type Publicacion,
  type TipoMercado,
} from '../lib/mercado'
import { ir } from '../lib/ruta'
import { Boton } from '../ui/Boton'
import { Chip } from '../ui/Campos'
import { Icono } from '../ui/Icono'
import { Pantalla } from '../ui/Pantalla'
import { Ilustracion } from '../ui/Ilustracion'

const CORTOS: Record<TipoMercado, string> = {
  producto: 'Productos',
  agroquimico: 'Agroquímicos',
  finca: 'Fincas',
}

export function Mercado() {
  const { perfil } = useDatos()
  const [pubs, setPubs] = useState<Publicacion[] | null>(null)
  const [tipo, setTipo] = useState<TipoMercado | undefined>()
  const [texto, setTexto] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    // Espera a que se deje de escribir para no preguntar por cada letra.
    const t = window.setTimeout(
      () => {
        listarPublicaciones({ tipo, texto })
          .then((p) => {
            if (!vigente) return
            setPubs(p)
            setError(null)
          })
          .catch((e) => vigente && setError(mensajeError(e)))
      },
      texto ? 250 : 0,
    )
    return () => {
      vigente = false
      window.clearTimeout(t)
    }
  }, [tipo, texto])

  return (
    <Pantalla
      titulo="Mercado"
      subtitulo="Productos, insumos y fincas"
      derecha={
        <button type="button" className="chip activo-negro" onClick={() => ir('/mis-cosas')}>
          Mis pedidos
        </button>
      }
      flotante={
        <Boton variante="lima" flotante onClick={() => ir('/publicar')}>
          + Publicar
        </Boton>
      }
    >
      <label className="busqueda">
        <Icono nombre="buscar" tamano={20} />
        <input
          type="search"
          aria-label="Buscar en el mercado"
          placeholder="Abono, banano, finca…"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </label>
      <div className="chips tira">
        <Chip activo={!tipo} onClick={() => setTipo(undefined)}>
          Todo
        </Chip>
        {TIPOS.map((t) => (
          <Chip key={t.id} activo={t.id === tipo} onClick={() => setTipo(t.id)}>
            {CORTOS[t.id]}
          </Chip>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {!pubs && !error && <p>Cargando…</p>}
      {pubs?.length === 0 && <p>No hay publicaciones para esta búsqueda.</p>}
      <div className="vitrina">
        {pubs?.map((p) => {
          const mia = p.vendedor_id === perfil.id
          return (
            <article key={p.id} className="producto">
              <div className={`foto ${p.tipo}`}>
                <Ilustracion tipo={p.tipo} />
                {(mia || p.operacion === 'alquiler') && (
                  <span className="insignia">{mia ? 'Tuya' : 'Alquiler'}</span>
                )}
              </div>
              <div>
                <strong>{p.titulo}</strong>
                <span className="etiqueta">
                  {[p.categoria, p.municipio, p.provincia].filter(Boolean).join(' · ') || '—'}
                </span>
              </div>
              <div className="fila entre">
                <strong>{formatoPrecio(p)}</strong>
                {!mia && (
                  <button
                    type="button"
                    className="redondo negro"
                    aria-label={`Hacer pedido: ${p.titulo}`}
                    onClick={() => ir(`/pedido/${p.id}`)}
                  >
                    <Icono nombre="mas" tamano={18} />
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </Pantalla>
  )
}
