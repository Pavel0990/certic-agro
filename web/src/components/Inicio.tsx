import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { listarFincas } from '../lib/fincas'
import { mensajeError } from '../lib/errores'
import type { Finca } from '../lib/types'
import { Fincas } from './Fincas'
import { Agenda } from './Agenda'
import { Costos } from './Costos'

type Tab = 'fincas' | 'agenda' | 'costos'

export function Inicio({ session }: { session: Session }) {
  const [fincas, setFincas] = useState<Finca[]>([])
  const [fincaSel, setFincaSel] = useState<string>('')
  const [tab, setTab] = useState<Tab>('fincas')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function recargarFincas() {
    setError(null)
    try {
      const f = await listarFincas()
      setFincas(f)
      // Mantener selección válida
      setFincaSel((prev) => (f.some((x) => x.id === prev) ? prev : (f[0]?.id ?? '')))
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void recargarFincas()
  }, [])

  const necesitaFinca = tab === 'agenda' || tab === 'costos'

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <strong>CERTIC AGRO</strong>
          <span className="who"> · {session.user.email}</span>
        </div>
        <button type="button" onClick={() => supabase.auth.signOut()}>
          Salir
        </button>
      </header>

      <nav className="tabsnav">
        <button className={tab === 'fincas' ? 'navbtn activo' : 'navbtn'} onClick={() => setTab('fincas')}>
          Fincas
        </button>
        <button className={tab === 'agenda' ? 'navbtn activo' : 'navbtn'} onClick={() => setTab('agenda')}>
          Agenda
        </button>
        <button className={tab === 'costos' ? 'navbtn activo' : 'navbtn'} onClick={() => setTab('costos')}>
          Costos
        </button>
      </nav>

      <main>
        {error && <p className="error">{error}</p>}

        {necesitaFinca && fincas.length > 0 && (
          <section className="panel compacto">
            <label className="selfinca">
              Finca activa
              <select value={fincaSel} onChange={(e) => setFincaSel(e.target.value)}>
                {fincas.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nombre}
                  </option>
                ))}
              </select>
            </label>
          </section>
        )}

        {cargando ? (
          <p>Cargando…</p>
        ) : tab === 'fincas' ? (
          <Fincas fincas={fincas} recargar={recargarFincas} />
        ) : fincas.length === 0 ? (
          <section className="panel">
            <p className="nota">Primero crea una finca en la pestaña «Fincas».</p>
          </section>
        ) : tab === 'agenda' ? (
          <Agenda fincaId={fincaSel} />
        ) : (
          <Costos fincaId={fincaSel} />
        )}
      </main>
    </div>
  )
}
