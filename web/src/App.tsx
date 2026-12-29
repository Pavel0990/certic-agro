import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { esRutaPublica } from './lib/publico'
import { supabase } from './lib/supabase'
import { AppConSesion } from './pantallas/App'
import { Login } from './pantallas/Login'
import { VistaPublicaLabor } from './pantallas/VistaPublicaLabor'
import { Aviso } from './ui/Aviso'
import './App.css'

export default function App() {
  // La ruta pública /t#<token> no depende de la sesión.
  if (esRutaPublica(window.location.pathname)) return <VistaPublicaLabor />
  return (
    <>
      <ConSesion />
      <Aviso />
    </>
  )
}

function ConSesion() {
  // undefined = todavía no se sabe si hay sesión.
  const [session, setSession] = useState<Session | null | undefined>()

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <main className="pantalla suelta">Cargando…</main>
  if (!session) return <Login />
  return <AppConSesion key={session.user.id} session={session} />
}
