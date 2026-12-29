import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { esAdmin } from '../lib/admin'
import {
  listarCultivos,
  listarTiposLabor,
  listarUnidades,
  type Cultivo,
  type TipoLabor,
  type Unidad,
} from '../lib/catalogos'
import { ContextoDatos, cargarFinca, type Datos } from '../lib/datos'
import { mensajeError } from '../lib/errores'
import { listarFincas } from '../lib/fincas'
import { TERMINOS_VERSION, leerPerfil } from '../lib/perfil'
import type { DatosFinca } from '../lib/reglas'
import { useRuta } from '../lib/ruta'
import { supabase } from '../lib/supabase'
import type { Finca, Perfil as PerfilDatos } from '../lib/types'
import { Boton } from '../ui/Boton'
import { Navegacion } from '../ui/Navegacion'
import { Agenda } from './Agenda'
import { Consentimiento } from './Consentimiento'
import { Envios } from './Envios'
import { Finanzas } from './Finanzas'
import { Finca as PantallaFinca } from './Finca'
import { Fincas } from './Fincas'
import { Inicio } from './Inicio'
import { Labor } from './Labor'
import { Mercado } from './Mercado'
import { MisCosas } from './MisCosas'
import { Movimiento } from './Movimiento'
import { Pedido } from './Pedido'
import { Perfil } from './Perfil'
import { Publicar } from './Publicar'

type Cargado = {
  perfil: PerfilDatos
  admin: boolean
  fincas: Finca[]
  porFinca: Record<string, DatosFinca>
  tipos: TipoLabor[]
  unidades: Unidad[]
  cultivos: Cultivo[]
}

const VACIA: DatosFinca = { lotes: [], tareas: [], costos: [], cosechas: [], ventas: [] }

async function cargarTodo(uid: string): Promise<Cargado> {
  const [perfil, admin, fincas, tipos, unidades, cultivos] = await Promise.all([
    leerPerfil(uid),
    esAdmin(),
    listarFincas(),
    listarTiposLabor(),
    listarUnidades(),
    listarCultivos(),
  ])
  const datos = await Promise.all(fincas.map((f) => cargarFinca(f.id)))
  const porFinca = Object.fromEntries(fincas.map((f, i) => [f.id, datos[i]]))
  return { perfil, admin, fincas, porFinca, tipos, unidades, cultivos }
}

export function AppConSesion({ session }: { session: Session }) {
  const uid = session.user.id
  const claveFinca = `certic-agro:finca:${uid}`
  const [cargado, setCargado] = useState<Cargado | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activa, setActiva] = useState(() => localStorage.getItem(claveFinca))

  const recargar = useCallback(async () => {
    setCargado(await cargarTodo(uid))
  }, [uid])

  const empezar = useCallback(() => {
    setError(null)
    recargar().catch((e) => setError(mensajeError(e)))
  }, [recargar])

  useEffect(empezar, [empezar])

  const datos = useMemo<Datos | null>(() => {
    if (!cargado) return null
    const { porFinca, ...resto } = cargado
    return {
      ...resto,
      finca: resto.fincas.find((f) => f.id === activa) ?? resto.fincas[0] ?? null,
      activar: (id) => {
        localStorage.setItem(claveFinca, id)
        setActiva(id)
      },
      de: (id) => porFinca[id] ?? VACIA,
      recargar,
    }
  }, [cargado, activa, claveFinca, recargar])

  if (!datos) {
    return (
      <main className="pantalla suelta">
        {error ? (
          <>
            <h1>No se pudo abrir</h1>
            <p>{error}</p>
            <Boton onClick={empezar}>Intentar otra vez</Boton>
            <Boton variante="blanco" onClick={() => supabase.auth.signOut()}>
              Salir
            </Boton>
          </>
        ) : (
          <p>Cargando…</p>
        )}
      </main>
    )
  }

  return (
    <ContextoDatos.Provider value={datos}>
      {datos.perfil.terminos_version === TERMINOS_VERSION ? (
        <div className="app">
          <Navegacion />
          <Rutas />
        </div>
      ) : (
        <Consentimiento />
      )}
    </ContextoDatos.Provider>
  )
}

function Rutas() {
  const ruta = useRuta()
  const [, seccion, a = '', b = ''] = ruta.split('/')
  // La llave deja los formularios limpios al pasar de un registro a otro.
  switch (seccion) {
    case 'fincas':
      return <Fincas />
    case 'finca':
      return <PantallaFinca key={ruta} id={a} />
    case 'agenda':
      return <Agenda />
    case 'labor':
      return <Labor key={ruta} id={a} />
    case 'finanzas':
      return <Finanzas />
    case 'movimiento':
      return <Movimiento key={ruta} tipo={a} id={b} />
    case 'mercado':
      return <Mercado />
    case 'pedido':
      return <Pedido key={ruta} id={a} />
    case 'publicar':
      return <Publicar />
    case 'mis-cosas':
      return <MisCosas />
    case 'envios':
      return <Envios />
    case 'perfil':
      return <Perfil />
    default:
      return <Inicio />
  }
}
