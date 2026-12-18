import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseConfigurado } from './lib/supabase'
import { Login } from './components/Login'
import { Inicio } from './components/Inicio'
import './App.css'

function SetupPendiente() {
  return (
    <div className="card">
      <h1>CERTIC AGRO</h1>
      <p className="sub">Falta configurar Supabase</p>
      <ol className="pasos">
        <li>Crea un proyecto gratis en supabase.com</li>
        <li>
          Copia <code>web/.env.example</code> a <code>web/.env</code>
        </li>
        <li>
          Rellena <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code>
        </li>
        <li>Reinicia el servidor de desarrollo</li>
      </ol>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [listo, setListo] = useState(false)

  useEffect(() => {
    if (!supabaseConfigurado) {
      setListo(true)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setListo(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  if (!supabaseConfigurado) return <SetupPendiente />
  if (!listo) return <div className="card">Cargando…</div>
  if (!session) return <Login />
  return <Inicio session={session} />
}
