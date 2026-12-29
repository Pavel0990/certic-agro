import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { modoPrototipo, supabase } from '../lib/supabase'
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
import { AvisoPrototipo } from './AvisoPrototipo'
import { BotonInstalar } from './BotonInstalar'
import { Icono, type NombreIcono } from './Icono'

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

/** Cinco secciones caben en la barra del celular; las demás pantallas van dentro. */
const SECCIONES: { id: NombreIcono; etiqueta: string; tabs: { id: Tab; etiqueta: string }[] }[] = [
  { id: 'inicio', etiqueta: 'Inicio', tabs: [{ id: 'resumen', etiqueta: 'Resumen' }] },
  { id: 'agenda', etiqueta: 'Agenda', tabs: [{ id: 'agenda', etiqueta: 'Agenda' }] },
  {
    id: 'registros',
    etiqueta: 'Registros',
    tabs: [
      { id: 'costos', etiqueta: 'Gastos' },
      { id: 'cosechas', etiqueta: 'Cosechas' },
      { id: 'ventas', etiqueta: 'Ventas' },
    ],
  },
  { id: 'mercado', etiqueta: 'Mercado', tabs: [{ id: 'mercado', etiqueta: 'Mercado' }] },
  {
    id: 'fincas',
    etiqueta: 'Fincas',
    tabs: [
      { id: 'fincas', etiqueta: 'Fincas' },
      { id: 'lotes', etiqueta: 'Lotes' },
    ],
  },
]
const SECCION_ADMIN: (typeof SECCIONES)[number] = {
  id: 'admin',
  etiqueta: 'Envíos',
  tabs: [{ id: 'admin', etiqueta: 'Envíos' }],
}

export function Inicio({ session }: { session: Session }) {
  const [fincas, setFincas] = useState<Finca[]>([])
  const [fincaSel, setFincaSel] = useState<string>('')
  const [tab, setTab] = useState<Tab>('resumen')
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

  const secciones = admin ? [...SECCIONES, SECCION_ADMIN] : SECCIONES
  const seccion = secciones.find((s) => s.tabs.some((t) => t.id === tab)) ?? SECCIONES[0]
  const necesitaFinca = tab !== 'fincas' && tab !== 'mercado' && tab !== 'admin'

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <strong>CERTIC AGRO</strong>
          <span className="who"> · {session.user.email}</span>
        </div>
        <div className="topbar-acciones">
          <BotonInstalar />
          <button type="button" onClick={() => supabase.auth.signOut()}>
            Salir
          </button>
        </div>
      </header>

      <nav className="tabsnav" aria-label="Secciones">
        {secciones.map((s) => (
          <button
            key={s.id}
            type="button"
            className={s === seccion ? 'navbtn activo' : 'navbtn'}
            aria-current={s === seccion ? 'page' : undefined}
            onClick={() => {
              setTab(s.tabs[0].id)
              window.scrollTo(0, 0)
            }}
          >
            <Icono nombre={s.id} />
            {s.etiqueta}
          </button>
        ))}
      </nav>

      <main>
        {modoPrototipo && <AvisoPrototipo />}

        {seccion.tabs.length > 1 && (
          <nav className="subnav" aria-label={seccion.etiqueta}>
            {seccion.tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={tab === t.id ? 'chipf activo' : 'chipf'}
                aria-current={tab === t.id ? 'page' : undefined}
                onClick={() => setTab(t.id)}
              >
                {t.etiqueta}
              </button>
            ))}
          </nav>
        )}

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
            <h2>Empieza por tu finca</h2>
            <p className="nota">Las labores, los gastos y las ventas se anotan dentro de una finca.</p>
            <button type="button" className="primary" onClick={() => setTab('fincas')}>
              Crear mi finca
            </button>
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
