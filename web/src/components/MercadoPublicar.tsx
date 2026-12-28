import { useState, type FormEvent } from 'react'
import {
  CATEGORIAS,
  TIPOS,
  UNIDADES,
  crearPublicacion,
  type OperacionMercado,
  type TipoMercado,
} from '../lib/mercado'
import { mensajeError } from '../lib/errores'

export function MercadoPublicar({ onPublicado }: { onPublicado: () => void }) {
  const [tipo, setTipo] = useState<TipoMercado>('producto')
  const [operacion, setOperacion] = useState<OperacionMercado>('venta')
  const [titulo, setTitulo] = useState('')
  const [categoria, setCategoria] = useState('')
  const [precio, setPrecio] = useState('')
  const [unidad, setUnidad] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [provincia, setProvincia] = useState('')
  const [municipio, setMunicipio] = useState('')
  const [contactoNombre, setContactoNombre] = useState('')
  const [contactoWhatsapp, setContactoWhatsapp] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState(false)

  const esFinca = tipo === 'finca'

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setOk(false)
    setGuardando(true)
    try {
      await crearPublicacion({
        tipo,
        operacion: esFinca ? operacion : 'venta',
        titulo,
        categoria: categoria || undefined,
        precio: precio.trim() === '' ? null : Number(precio),
        unidad: esFinca ? undefined : unidad || undefined,
        cantidadDisponible: cantidad.trim() === '' ? null : Number(cantidad),
        provincia: provincia || undefined,
        municipio: municipio || undefined,
        contactoNombre: contactoNombre || undefined,
        contactoWhatsapp: contactoWhatsapp || undefined,
        descripcion: descripcion || undefined,
      })
      setTitulo('')
      setCategoria('')
      setPrecio('')
      setUnidad('')
      setCantidad('')
      setDescripcion('')
      setOk(true)
      onPublicado()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className="panel">
      <h2>Publicar en el mercado</h2>
      <form onSubmit={onSubmit} className="fila">
        <label>
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoMercado)}>
            {TIPOS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.etiqueta}
              </option>
            ))}
          </select>
        </label>

        {esFinca && (
          <label>
            Operación
            <select
              value={operacion}
              onChange={(e) => setOperacion(e.target.value as OperacionMercado)}
            >
              <option value="venta">Venta</option>
              <option value="alquiler">Alquiler</option>
            </select>
          </label>
        )}

        <label>
          Título
          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder={esFinca ? 'Finca bananera 50 tareas' : 'Abono orgánico saco 100 lb'}
          />
        </label>

        <label>
          Categoría
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Elige…</option>
            {CATEGORIAS[tipo].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label>
          Precio (RD$) · vacío = a convenir
          <input
            type="number"
            min="0"
            step="0.01"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
          />
        </label>

        {!esFinca && (
          <>
            <label>
              Unidad
              <select value={unidad} onChange={(e) => setUnidad(e.target.value)}>
                <option value="">—</option>
                {UNIDADES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cantidad disponible
              <input
                type="number"
                min="0"
                step="0.01"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
              />
            </label>
          </>
        )}

        <label>
          Provincia
          <input
            value={provincia}
            onChange={(e) => setProvincia(e.target.value)}
            placeholder="Valverde"
          />
        </label>
        <label>
          Municipio
          <input value={municipio} onChange={(e) => setMunicipio(e.target.value)} placeholder="Mao" />
        </label>

        <label>
          Contacto (nombre)
          <input value={contactoNombre} onChange={(e) => setContactoNombre(e.target.value)} />
        </label>
        <label>
          WhatsApp
          <input
            value={contactoWhatsapp}
            onChange={(e) => setContactoWhatsapp(e.target.value)}
            placeholder="+1 809…"
          />
        </label>

        <label className="ancho">
          Descripción
          <input
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Detalles, estado, condiciones…"
          />
        </label>

        <button type="submit" className="primary" disabled={guardando}>
          {guardando ? 'Publicando…' : 'Publicar'}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      {ok && <p className="aviso">Publicación creada. Ya aparece en la vitrina.</p>}
    </section>
  )
}
