import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { listarFincas } from '../lib/fincas'
import { mensajeError } from '../lib/errores'
import type { Finca } from '../lib/types'
import { Fincas } from './Fincas'
import { Lotes } from './Lotes'
import { Agenda } from './Agenda'
import { Costos } from './Costos'
import { Cosechas } from './Cosechas'
import { Ventas } from './Ventas'
import { Resumen } from './Resumen'
import { Mercado } from './Mercado'
import { AdminLogistica } from './AdminLogistica'
import { esAdmin } from '../lib/admin'

type Tab =
  | 'fincas'
  | 'lotes'
  | 'agenda'
  | 'costos'
  | 'cosechas'
  | 'ventas'
  | 'resumen'
  | 'mercado'
  | 'admin'

const TABS: { id: Tab; etiqueta: string }[] = [
  { id: 'fincas', etiqueta: 'Fincas' },
  { id: 'lotes', etiqueta: 'Lotes' },
  { id: 'agenda', etiqueta: 'Agenda' },
  { id: 'costos', etiqueta: 'Costos' },
  { id: 'cosechas', etiqueta: 'Cosechas' },
  { id: 'ventas', etiqueta: 'Ventas' },
  { id: 'resumen', etiqueta: 'Resumen' },
  { id: 'mercado', etiqueta: 'Mercado' },
]

export function Inicio({ session }: { session: Session }) {
  const [fincas, setFincas] = useState<Finca[]>([])
  const [fincaSel, setFincaSel] = useState<string>('')
  const [tab, setTab] = useState<Tab>('fincas')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [admin, setAdmin] = useState(false)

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
    void esAdmin().then(setAdmin)
  }, [])

  const tabs = admin ? [...TABS, { id: 'admin' as Tab, etiqueta: 'Admin' }] : TABS
  const necesitaFinca = tab !== 'fincas' && tab !== 'mercado' && tab !== 'admin'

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
        {tabs.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'navbtn activo' : 'navbtn'}
            onClick={() => setTab(t.id)}
          >
            {t.etiqueta}
          </button>
        ))}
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
        ) : tab === 'mercado' ? (
          <Mercado />
        ) : tab === 'admin' ? (
          <AdminLogistica />
        ) : fincas.length === 0 ? (
          <section className="panel">
            <p className="nota">Primero crea una finca en la pestaña «Fincas».</p>
          </section>
        ) : tab === 'lotes' ? (
          <Lotes fincaId={fincaSel} />
        ) : tab === 'agenda' ? (
          <Agenda fincaId={fincaSel} fincaNombre={fincas.find((f) => f.id === fincaSel)?.nombre} />
        ) : tab === 'costos' ? (
          <Costos fincaId={fincaSel} />
        ) : tab === 'cosechas' ? (
          <Cosechas fincaId={fincaSel} />
        ) : tab === 'ventas' ? (
          <Ventas fincaId={fincaSel} />
        ) : (
          <Resumen fincaId={fincaSel} />
        )}
      </main>
    </div>
  )
}
