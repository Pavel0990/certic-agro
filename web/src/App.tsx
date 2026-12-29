import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { esRutaPublica } from './lib/publico'
import { Login } from './components/Login'
import { Inicio } from './components/Inicio'
import { VistaPublicaLabor } from './components/VistaPublicaLabor'
import './App.css'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [listo, setListo] = useState(false)

  // Ruta pública /t/<token>: no depende de sesión ni de configuración.
  const rutaPublica = esRutaPublica(window.location.pathname)

  useEffect(() => {
    if (rutaPublica) {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (rutaPublica) return <VistaPublicaLabor />
  if (!listo) return <div className="card">Cargando…</div>
  if (!session) return <Login />
  return <Inicio session={session} />
}
