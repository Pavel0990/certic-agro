import { useEffect, useState } from 'react'

interface EventoInstalar extends Event {
  prompt(): Promise<unknown>
}

/** Aparece solo si el navegador ofrece instalar la app (Chrome y Edge). */
export function BotonInstalar() {
  const [evento, setEvento] = useState<EventoInstalar | null>(null)

  useEffect(() => {
    const ofrecer = (e: Event) => {
      e.preventDefault()
      setEvento(e as EventoInstalar)
    }
    const quitar = () => setEvento(null)
    window.addEventListener('beforeinstallprompt', ofrecer)
    window.addEventListener('appinstalled', quitar)
    return () => {
      window.removeEventListener('beforeinstallprompt', ofrecer)
      window.removeEventListener('appinstalled', quitar)
    }
  }, [])

  if (!evento) return null
  return (
    <button
      type="button"
      onClick={() => {
        // El navegador solo permite usar cada ofrecimiento una vez.
        void evento.prompt()
        setEvento(null)
      }}
    >
      Instalar app
    </button>
  )
}
