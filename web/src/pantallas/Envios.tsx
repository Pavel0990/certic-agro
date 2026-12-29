import { useCallback, useEffect, useState } from 'react'
import {
  ESTADOS_COTIZABLES,
  cotizarLogistica,
  listarLogisticaAdmin,
  type LogisticaAdmin,
} from '../lib/admin'
import { avisar, intentar } from '../lib/avisos'
import { useDatos } from '../lib/datos'
import { mensajeError } from '../lib/errores'
import { ESTADOS_LOGISTICA, type EstadoLogistica } from '../lib/logistica'
import { dinero, leerNumero } from '../lib/reglas'
import { Boton } from '../ui/Boton'
import { Campo, Opciones } from '../ui/Campos'
import { Pantalla } from '../ui/Pantalla'
import { interpretar } from './movimientos'

/** Panel del equipo Certic: cotiza y mueve los envíos entre vendedor y comprador. */
export function Envios() {
  const { admin } = useDatos()
  const [items, setItems] = useState<LogisticaAdmin[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [abierto, setAbierto] = useState<string | null>(null)

  const cargar = useCallback(async () => setItems(await listarLogisticaAdmin()), [])
  useEffect(() => {
    if (admin) cargar().catch((e) => setError(mensajeError(e)))
  }, [admin, cargar])

  if (!admin) return <Pantalla titulo="Solo para el equipo Certic" atras="/" />

  const porCotizar = items?.filter((l) => l.estado === 'solicitada').length ?? 0
  return (
    <Pantalla titulo="Envíos" subtitulo={`Equipo Certic · ${porCotizar} por cotizar`}>
      {error && <p className="error">{error}</p>}
      {items?.length === 0 && <p>No hay solicitudes de envío.</p>}
      <div className="rejilla">
        {items?.map((l) => {
          const pub = l.mercado_pedidos?.mercado_publicaciones
          return (
            <article key={l.id} className="tarjeta pila-corta">
              <div className="fila">
                <strong className="crece">{pub?.titulo ?? 'Publicación'}</strong>
                <span className={`estado ${l.estado}`}>{ESTADOS_LOGISTICA[l.estado]}</span>
              </div>
              <p>
                {l.origen} → {l.destino}
              </p>
              <span className="etiqueta">
                Cantidad: {l.mercado_pedidos?.cantidad ?? '—'} · Costo:{' '}
                {l.costo_estimado == null ? 'sin cotizar' : dinero(l.costo_estimado)}
              </span>
              {pub?.contacto_whatsapp && (
                <span className="etiqueta">WhatsApp del vendedor: {pub.contacto_whatsapp}</span>
              )}
              {abierto === l.id ? (
                <Cotizar
                  envio={l}
                  onListo={async () => {
                    setAbierto(null)
                    await cargar()
                  }}
                />
              ) : (
                <Boton variante="gris" onClick={() => setAbierto(l.id)}>
                  Cotizar o cambiar estado
                </Boton>
              )}
            </article>
          )
        })}
      </div>
    </Pantalla>
  )
}

function Cotizar({ envio, onListo }: { envio: LogisticaAdmin; onListo: () => Promise<void> }) {
  const [costo, setCosto] = useState(envio.costo_estimado?.toString() ?? '')
  const [estado, setEstado] = useState<EstadoLogistica>(
    ESTADOS_COTIZABLES.includes(envio.estado) ? envio.estado : 'cotizada',
  )
  const n = leerNumero(costo)

  const guardar = () =>
    intentar(async () => {
      if (n === null && (costo || estado !== 'cancelada'))
        throw new Error('Escribe el costo del envío')
      await cotizarLogistica(envio.id, n, estado)
      await onListo()
      avisar('Envío actualizado ✓')
    })

  return (
    <div className="pila-corta en-tarjeta">
      <Campo
        etiqueta="Costo del envío"
        valor={costo}
        onChange={setCosto}
        marcador="2,500"
        numero
        interpretado={interpretar(costo, n, dinero)}
      />
      <Opciones
        pregunta="Estado"
        opciones={ESTADOS_COTIZABLES.map((e) => ({ id: e, nombre: ESTADOS_LOGISTICA[e] }))}
        valor={estado}
        onElegir={setEstado}
      />
      <Boton onClick={guardar}>Guardar envío</Boton>
    </div>
  )
}
