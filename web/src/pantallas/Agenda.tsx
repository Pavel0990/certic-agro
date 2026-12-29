import { useState } from 'react'
import { pendientes, useDatos } from '../lib/datos'
import { cuantos } from '../lib/reglas'
import { ir } from '../lib/ruta'
import { Boton } from '../ui/Boton'
import { Chip } from '../ui/Campos'
import { Pantalla, SelectorFinca, SinFinca } from '../ui/Pantalla'
import { TarjetaLabor } from '../ui/TarjetaLabor'

const FILTROS = ['Pendientes', 'Hechas', 'Todas'] as const

export function Agenda() {
  const { finca, de } = useDatos()
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]>('Pendientes')
  if (!finca) return <SinFinca titulo="Agenda" />

  const todas = de(finca.id).tareas
  const lista =
    filtro === 'Todas'
      ? todas
      : filtro === 'Pendientes'
        ? pendientes(todas)
        : todas.filter((t) => t.estado === 'hecha').reverse()

  return (
    <Pantalla
      titulo="Agenda"
      subtitulo={`${finca.nombre} · ${cuantos(pendientes(todas).length, 'pendiente')}`}
      flotante={
        <Boton variante="lima" flotante onClick={() => ir('/labor/nueva')}>
          + Nueva labor
        </Boton>
      }
    >
      <SelectorFinca />
      <div className="chips">
        {FILTROS.map((f) => (
          <Chip key={f} activo={f === filtro} onClick={() => setFiltro(f)}>
            {f}
          </Chip>
        ))}
      </div>
      {lista.length === 0 && (
        <p>{filtro === 'Hechas' ? 'Todavía no hay labores hechas.' : 'No hay labores aquí.'}</p>
      )}
      <div className="rejilla">
        {lista.map((t) => (
          <TarjetaLabor key={t.id} labor={t} />
        ))}
      </div>
    </Pantalla>
  )
}
