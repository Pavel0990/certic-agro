import { useDatos } from '../lib/datos'
import { ir, useRuta } from '../lib/ruta'
import { modoPrototipo } from '../lib/supabase'
import { Icono, type NombreIcono } from './Icono'

type Seccion = { ruta: string; nombre: string; icono: NombreIcono; dentro?: string[] }

const SECCIONES: Seccion[] = [
  { ruta: '/', nombre: 'Inicio', icono: 'casa' },
  { ruta: '/fincas', nombre: 'Fincas', icono: 'mapa', dentro: ['/finca/'] },
  { ruta: '/agenda', nombre: 'Agenda', icono: 'lista', dentro: ['/labor/'] },
  { ruta: '/finanzas', nombre: 'Finanzas', icono: 'dinero', dentro: ['/movimiento/'] },
  {
    ruta: '/mercado',
    nombre: 'Mercado',
    icono: 'mercado',
    dentro: ['/pedido/', '/publicar', '/mis-cosas'],
  },
]
// En el celular, Perfil es el círculo de arriba y Envíos se abre desde Perfil.
const SOLO_PC: Seccion[] = [{ ruta: '/perfil', nombre: 'Perfil', icono: 'persona' }]
const ENVIOS: Seccion = { ruta: '/envios', nombre: 'Envíos', icono: 'camion' }

/** Barra negra flotante en el celular; menú negro lateral en la computadora. */
export function Navegacion() {
  const { admin } = useDatos()
  const ruta = useRuta()
  // Los formularios ocupan toda la pantalla del celular, como en mobile/.
  const enFormulario = /^\/(finca|labor|movimiento|pedido|publicar)\b(?!s)/.test(ruta)

  const boton = (s: Seccion, soloPc: boolean) => {
    const activa = s.ruta === ruta || s.dentro?.some((d) => ruta.startsWith(d))
    return (
      <button
        key={s.ruta}
        type="button"
        className={soloPc ? 'solo-pc' : undefined}
        aria-current={activa ? 'page' : undefined}
        onClick={() => ir(s.ruta)}
      >
        <Icono nombre={s.icono} tamano={20} />
        {s.nombre}
      </button>
    )
  }

  return (
    <aside className={enFormulario ? 'menu en-formulario' : 'menu'}>
      <div className="marca solo-pc">
        <span className="logo">
          <Icono nombre="hoja" tamano={20} />
        </span>
        CERTIC AGRO
      </div>
      <nav aria-label="Secciones">
        {SECCIONES.map((s) => boton(s, false))}
        {[...SOLO_PC, ...(admin ? [ENVIOS] : [])].map((s) => boton(s, true))}
      </nav>
      <div className="pie-menu solo-pc">
        <strong>
          <i />
          {modoPrototipo ? 'Guardado en este navegador' : 'Todo guardado en el servidor'}
        </strong>
        {modoPrototipo ? 'Prototipo: sin copia en internet' : 'Mismos datos que en tu teléfono'}
      </div>
    </aside>
  )
}
