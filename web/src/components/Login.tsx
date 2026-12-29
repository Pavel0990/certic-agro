import { useState, type FormEvent } from 'react'
import { mensajeError } from '../lib/errores'
import { CUENTAS_EJEMPLO } from '../lib/local/datos'
import { modoPrototipo, supabase } from '../lib/supabase'
import { AvisoPrototipo } from './AvisoPrototipo'

/**
 * Login de DESARROLLO (email + contraseña).
 * El diseño real pide teléfono + PIN con cuentas creadas por admin (sin SMS);
 * eso llega en un incremento posterior. Esto solo prueba el pipeline.
 */
export function Login() {
  const [modo, setModo] = useState<'entrar' | 'crear'>('entrar')
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setAviso(null)
    setCargando(true)
    try {
      if (modo === 'crear') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { nombre } },
        })
        if (error) throw error
        if (!data.session) {
          setAviso(
            'Cuenta creada. Si no entraste automáticamente, desactiva "Confirm email" ' +
              'en Supabase (Authentication → Providers → Email) para desarrollo.',
          )
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  async function probar(cuenta: string) {
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: cuenta, password: '' })
    if (error) setError(mensajeError(error))
  }

  return (
    <div className="card">
      <h1>CERTIC AGRO</h1>
      <p className="sub">Tu finca, tus cuentas y el mercado</p>

      {modoPrototipo && (
        <section className="ejemplos">
          <h2>Probar con una cuenta de ejemplo</h2>
          {CUENTAS_EJEMPLO.map((c) => (
            <button key={c.id} type="button" onClick={() => void probar(c.email)}>
              {c.nombre}
            </button>
          ))}
        </section>
      )}

      <div className="tabs">
        <button
          type="button"
          className={modo === 'entrar' ? 'tab activo' : 'tab'}
          onClick={() => setModo('entrar')}
        >
          Entrar
        </button>
        <button
          type="button"
          className={modo === 'crear' ? 'tab activo' : 'tab'}
          onClick={() => setModo('crear')}
        >
          Crear cuenta
        </button>
      </div>

      <form onSubmit={onSubmit}>
        {modo === 'crear' && (
          <label>
            Nombre
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Juan Productor"
              required
            />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="productor@ejemplo.com"
            required
          />
        </label>
        {modoPrototipo ? (
          <p className="nota">El prototipo no pide contraseña ni envía tu correo a ningún lado.</p>
        ) : (
          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="mínimo 6 caracteres"
              minLength={6}
              required
            />
          </label>
        )}

        {error && <p className="error">{error}</p>}
        {aviso && <p className="aviso">{aviso}</p>}

        <button type="submit" className="primary" disabled={cargando}>
          {cargando ? 'Procesando…' : modo === 'crear' ? 'Crear cuenta' : 'Entrar'}
        </button>
      </form>
      {modoPrototipo && <AvisoPrototipo />}
    </div>
  )
}
