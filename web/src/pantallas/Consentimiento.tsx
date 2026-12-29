import { intentar } from '../lib/avisos'
import { useDatos } from '../lib/datos'
import { aceptarTerminos } from '../lib/perfil'
import { cerrarSesion } from '../lib/sesion'
import { modoPrototipo } from '../lib/supabase'
import { Boton } from '../ui/Boton'

// Qué se guarda, para qué y quién lo ve, en español sencillo (D12, RF-ACC-04).
// El texto definitivo lo revisa un abogado antes del piloto.
const PUNTOS = [
  {
    titulo: 'Qué guardamos',
    texto:
      'Tu nombre y correo, tus fincas y lotes, las labores, gastos, cosechas y ventas que registres, y lo que publiques o pidas en el Mercado.',
  },
  {
    titulo: 'Dónde se guarda',
    texto: modoPrototipo
      ? 'En este prototipo, solo en este navegador. No hay copia en internet: si borras sus datos, se pierden.'
      : 'En el servidor de CERTIC AGRO, asociado a tu cuenta.',
  },
  {
    titulo: 'Para qué',
    texto: 'Para que veas tu agenda y tus números, y puedas comprar y vender.',
  },
  {
    titulo: 'Quién lo ve',
    texto:
      'Tus fincas y tus cuentas, solo tú. Lo que publiques en el Mercado lo ven los demás. Un pedido lo ven quien compra, quien vende y el equipo de CERTIC.',
  },
]

export function Consentimiento() {
  const { recargar } = useDatos()
  return (
    <main className="pantalla suelta">
      <h1>Antes de empezar</h1>
      <p>Esto es tuyo. Queremos que sepas exactamente qué pasa con tu información.</p>
      {PUNTOS.map((p) => (
        <section key={p.titulo} className="tarjeta">
          <strong>{p.titulo}</strong>
          <p>{p.texto}</p>
        </section>
      ))}
      <Boton
        onClick={() =>
          intentar(async () => {
            await aceptarTerminos()
            await recargar()
          })
        }
      >
        Entiendo y acepto
      </Boton>
      <Boton variante="blanco" onClick={cerrarSesion}>
        Ahora no · salir
      </Boton>
    </main>
  )
}
