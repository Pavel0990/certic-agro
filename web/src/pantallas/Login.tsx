import { useState, type FormEvent } from 'react'
import { mensajeError } from '../lib/errores'
import { CUENTAS_EJEMPLO } from '../lib/local/datos'
import { modoPrototipo, supabase } from '../lib/supabase'
import { Boton } from '../ui/Boton'
import { Campo } from '../ui/Campos'
import { Icono } from '../ui/Icono'

const DETALLE: Record<string, string> = {
  productor: 'Finca, labores, ventas y cobros',
  comprador: 'Pedidos y envíos del Mercado',
  admin: 'Cotiza los envíos',
}

/** Entrada con correo. El teléfono + PIN del diseño necesita cuentas en el servidor. */
export function Login() {
  const [modo, setModo] = useState<'entrar' | 'crear'>('entrar')
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  async function hacer(accion: () => Promise<{ error: unknown }>) {
    setError(null)
    setAviso(null)
    setCargando(true)
    try {
      const { error } = await accion()
      if (error) throw error
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCargando(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void hacer(async () => {
      if (modo === 'entrar') return supabase.auth.signInWithPassword({ email, password })
      const r = await supabase.auth.signUp({ email, password, options: { data: { nombre } } })
      if (!r.error && !r.data.session)
        setAviso('Cuenta creada. Revisa tu correo para confirmarla y luego entra.')
      return r
    })
  }

  return (
    <div className="entrada">
      <section className="portada solo-pc" aria-hidden="true">
        <svg viewBox="0 0 600 860" preserveAspectRatio="xMidYMid slice">
          <g stroke="#1e6b3f" strokeWidth="14" strokeLinecap="round" fill="none">
            {[160, 230, 300, 370, 440, 510, 580, 650, 720].map((y) => (
              <path key={y} d={`M-40 ${y}Q300 ${y - 90} 640 ${y + 30}`} />
            ))}
          </g>
          <path
            d="M140 330 390 250 500 390 420 560 170 520Z"
            fill="rgba(201,240,91,.16)"
            stroke="#c9f05b"
            strokeWidth="3"
            strokeDasharray="10 8"
          />
        </svg>
        <div className="marca">
          <span className="logo">
            <Icono nombre="hoja" />
          </span>
          CERTIC AGRO
        </div>
        <p>Tu finca, tus cuentas y el mercado en un solo lugar.</p>
      </section>

      <main className="pantalla suelta">
        <div className="marca solo-movil">
          <span className="logo oscuro">
            <Icono nombre="hoja" />
          </span>
          CERTIC AGRO
        </div>
        <h1>Entra a tu finca</h1>

        {modoPrototipo && (
          <section className="pila-corta">
            <h2>Probar con una cuenta de ejemplo</h2>
            {CUENTAS_EJEMPLO.map((c) => (
              <button
                key={c.id}
                type="button"
                className="tarjeta fila cuenta"
                disabled={cargando}
                onClick={() =>
                  void hacer(() =>
                    supabase.auth.signInWithPassword({ email: c.email, password: '' }),
                  )
                }
              >
                <span className="avatar">{c.nombre.charAt(0)}</span>
                <span className="crece">
                  <strong>{c.nombre}</strong>
                  <span className="etiqueta">{DETALLE[c.rol]}</span>
                </span>
                <span className="derecha">
                  <Icono nombre="atras" />
                </span>
              </button>
            ))}
          </section>
        )}

        {modoPrototipo && <h2>O usa tu propia cuenta</h2>}
        <div className="pestanas" role="group" aria-label="Entrar o crear cuenta">
          <button type="button" aria-pressed={modo === 'entrar'} onClick={() => setModo('entrar')}>
            Entrar
          </button>
          <button type="button" aria-pressed={modo === 'crear'} onClick={() => setModo('crear')}>
            Crear cuenta
          </button>
        </div>
        <form onSubmit={onSubmit}>
          {modo === 'crear' && (
            <Campo etiqueta="Tu nombre" valor={nombre} onChange={setNombre} requerido />
          )}
          <Campo etiqueta="Correo" tipo="email" valor={email} onChange={setEmail} requerido />
          {modoPrototipo ? (
            <p>El prototipo no pide contraseña ni envía tu correo a ningún lado.</p>
          ) : (
            <Campo
              etiqueta="Contraseña"
              tipo="password"
              valor={password}
              onChange={setPassword}
              requerido
              minimo={6}
            />
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {aviso && <p className="tarjeta bien">{aviso}</p>}
          <Boton tipo="submit" disabled={cargando}>
            {modo === 'crear' ? 'Crear mi cuenta' : 'Entrar'}
          </Boton>
        </form>
      </main>
    </div>
  )
}
