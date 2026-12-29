import { useEffect, useState } from 'react'
import { avisar, intentar } from '../lib/avisos'
import { useDatos } from '../lib/datos'
import { mensajeError } from '../lib/errores'
import { solicitarLogistica, validarSolicitud } from '../lib/logistica'
import { formatoPrecio, listarPublicaciones, type Publicacion } from '../lib/mercado'
import { crearPedido } from '../lib/pedidos'
import { conUnidad, dinero, leerNumero } from '../lib/reglas'
import { ir } from '../lib/ruta'
import { redondearDinero } from '../lib/validacion'
import { Boton } from '../ui/Boton'
import { Campo } from '../ui/Campos'
import { Pantalla } from '../ui/Pantalla'
import { interpretar } from './movimientos'

export function Pedido({ id }: { id: string }) {
  const [pub, setPub] = useState<Publicacion | null | undefined>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listarPublicaciones()
      .then((ps) => setPub(ps.find((p) => p.id === id) ?? null))
      .catch((e) => setError(mensajeError(e)))
  }, [id])

  if (pub) return <Formulario pub={pub} />
  return (
    <Pantalla
      titulo={pub === null ? 'Esa publicación ya no está' : 'Hacer pedido'}
      atras="/mercado"
    >
      {error && <p className="error">{error}</p>}
    </Pantalla>
  )
}

function Formulario({ pub }: { pub: Publicacion }) {
  const { perfil } = useDatos()
  const [cantidad, setCantidad] = useState('1')
  const [mensaje, setMensaje] = useState('')
  const [envio, setEnvio] = useState(false)
  const lugar = [pub.municipio, pub.provincia].filter(Boolean).join(', ')
  const [origen, setOrigen] = useState(lugar)
  const [destino, setDestino] = useState(
    [perfil.municipio, perfil.provincia].filter(Boolean).join(', '),
  )
  const n = leerNumero(cantidad)
  const unidad = pub.unidad ?? ''

  const enviar = () =>
    intentar(async () => {
      if (!n) throw new Error('Escribe la cantidad')
      if (pub.cantidad_disponible != null && n > pub.cantidad_disponible)
        throw new Error(`Solo hay ${conUnidad(pub.cantidad_disponible, unidad)}`.trim())
      // Se revisa antes de crear el pedido, para que no quede sin su envío.
      const v = validarSolicitud({ pedidoId: 'nuevo', origen, destino })
      if (envio && !v.ok) throw new Error(v.errores.join('. '))
      const pedidoId = await crearPedido({
        publicacionId: pub.id,
        cantidad: n,
        mensaje,
        quiereLogistica: envio,
      })
      if (envio) {
        try {
          await solicitarLogistica({ pedidoId, origen, destino })
        } catch (e) {
          ir('/mis-cosas')
          throw new Error(`El pedido se envió, pero no la solicitud de envío: ${mensajeError(e)}`)
        }
      }
      ir('/mis-cosas')
      avisar(envio ? 'Pedido enviado ✓ · Certic te cotizará el envío' : 'Pedido enviado ✓')
    })

  return (
    <Pantalla titulo="Hacer pedido" subtitulo={pub.titulo} atras="/mercado">
      <section className="negra">
        <div>
          <strong className="cifra">{pub.titulo}</strong>
          <span className="etiqueta">
            {[pub.categoria, lugar].filter(Boolean).join(' · ') || 'Sin ubicación'}
          </span>
        </div>
        <strong className="cifra lima">{formatoPrecio(pub)}</strong>
        {pub.descripcion && <p>{pub.descripcion}</p>}
        {pub.cantidad_disponible != null && (
          <span className="etiqueta">
            Disponible: {conUnidad(pub.cantidad_disponible, unidad)}
          </span>
        )}
      </section>
      <Campo
        etiqueta={unidad ? `¿Cuánto quieres? (${unidad})` : '¿Cuánto quieres?'}
        valor={cantidad}
        onChange={setCantidad}
        numero
        interpretado={interpretar(cantidad, n, (x) =>
          pub.precio == null
            ? 'Precio a convenir con el vendedor'
            : `Total aproximado: ${dinero(redondearDinero(x * pub.precio))}`,
        )}
      />
      <Campo
        etiqueta="Mensaje al vendedor"
        valor={mensaje}
        onChange={setMensaje}
        marcador="Puedes dejarlo vacío"
      />
      {pub.tipo !== 'finca' && (
        <label className="tarjeta fila repetir">
          <span className="crece">
            <span className="etiqueta">Envío</span>
            <strong>{envio ? 'Certic lo gestiona' : 'Me pongo de acuerdo con el vendedor'}</strong>
          </span>
          <input
            type="checkbox"
            role="switch"
            className="interruptor"
            aria-label="Quiero que Certic gestione el envío"
            checked={envio}
            onChange={(e) => setEnvio(e.target.checked)}
          />
        </label>
      )}
      {envio && (
        <>
          <Campo etiqueta="¿Dónde se recoge?" valor={origen} onChange={setOrigen} />
          <Campo
            etiqueta="¿Dónde lo recibes?"
            valor={destino}
            onChange={setDestino}
            marcador="Tu dirección"
          />
        </>
      )}
      <p>No se paga en la app: el vendedor recibe tu pedido y decide si lo acepta.</p>
      <Boton onClick={enviar}>Enviar pedido</Boton>
    </Pantalla>
  )
}
