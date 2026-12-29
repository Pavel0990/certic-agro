import { pendientes, useDatos } from '../lib/datos'
import { cuantos, mayuscula } from '../lib/reglas'
import { ir } from '../lib/ruta'
import { Boton } from '../ui/Boton'
import { Chip } from '../ui/Campos'
import { EstadoGuardado, Pantalla } from '../ui/Pantalla'

export function Fincas() {
  const { fincas, finca, activar, de, cultivos } = useDatos()
  return (
    <Pantalla
      titulo="Fincas"
      subtitulo="Lo que registres va a la finca activa"
      flotante={
        <Boton variante="lima" flotante onClick={() => ir('/finca/nueva')}>
          + Nueva finca
        </Boton>
      }
    >
      {fincas.length === 0 && <p>Todavía no tienes fincas.</p>}
      <div className="rejilla">
        {fincas.map((f) => {
          const activa = f.id === finca?.id
          const cultivo = cultivos.find((c) => c.id === f.cultivo_id)?.nombre
          return (
            <article key={f.id} className="tarjeta pila-corta">
              <div className="fila">
                <h2 className="crece">{f.nombre}</h2>
                <Chip activo={activa} onClick={() => activar(f.id)}>
                  {activa ? 'Activa' : 'Usar esta'}
                </Chip>
              </div>
              <p>
                {cultivo ? `${mayuscula(cultivo)} · ` : ''}
                {Number(f.area_declarada_tareas ?? 0).toLocaleString('en-US')} tareas ·{' '}
                {cuantos(de(f.id).lotes.length, 'lote')} ·{' '}
                {cuantos(pendientes(de(f.id).tareas).length, 'pendiente')}
              </p>
              <EstadoGuardado />
              <Boton variante="gris" onClick={() => ir(`/finca/${f.id}`)}>
                Ver lotes y cambiar datos
              </Boton>
            </article>
          )
        })}
      </div>
    </Pantalla>
  )
}
