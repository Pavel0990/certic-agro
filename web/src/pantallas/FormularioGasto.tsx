import { useState } from 'react'
import type { Costo } from '../lib/costos'
import { useDatos } from '../lib/datos'
import { guardarCosto } from '../lib/escritura'
import { hoyRD } from '../lib/fechas'
import { quitarRegistro } from '../lib/registros'
import { dinero, fechaCorta, leerNumero } from '../lib/reglas'
import type { Finca } from '../lib/types'
import type { CategoriaCosto } from '../lib/validacion'
import { Campo, Opciones, SelectorFecha } from '../ui/Campos'
import { AccionesMovimiento } from './AccionesMovimiento'
import { CATEGORIAS, interpretar } from './movimientos'

const NINGUNA = 'ninguna'
const GENERAL = 'general'

export function FormularioGasto({ finca, costo }: { finca: Finca; costo: Costo | null }) {
  const { de } = useDatos()
  const datos = de(finca.id)
  const [categoria, setCategoria] = useState<CategoriaCosto>(costo?.categoria ?? 'insumo')
  const [monto, setMonto] = useState(costo ? String(costo.monto) : '')
  const [descripcion, setDescripcion] = useState(costo?.descripcion ?? '')
  const [fecha, setFecha] = useState(costo?.fecha ?? hoyRD())
  const [labor, setLabor] = useState(costo?.tarea_id ?? NINGUNA)
  const [lote, setLote] = useState(costo?.lote_id ?? GENERAL)
  const n = leerNumero(monto)

  // Las más cercanas a hoy; siempre incluye la que ya tenía el gasto.
  const hoy = Date.parse(hoyRD())
  const lejos = (f: string) => Math.abs(Date.parse(f) - hoy)
  const labores = [...datos.tareas]
    .sort((a, b) => lejos(a.fecha_programada) - lejos(b.fecha_programada))
    .filter((t, i) => i < 6 || t.id === costo?.tarea_id)
    .map((t) => ({
      id: t.id,
      nombre: `${t.titulo} · ${datos.lotes.find((l) => l.id === t.lote_id)?.nombre ?? 'Toda la finca'} · ${fechaCorta(t.fecha_programada)}`,
    }))

  return (
    <>
      <Opciones
        pregunta="¿En qué?"
        opciones={CATEGORIAS}
        valor={categoria}
        onElegir={setCategoria}
      />
      <Campo
        etiqueta="¿Cuánto gastaste?"
        valor={monto}
        onChange={setMonto}
        marcador="1,500"
        numero
        interpretado={interpretar(monto, n, dinero)}
      />
      <Campo
        etiqueta="¿Qué fue? (si quieres)"
        valor={descripcion}
        onChange={setDescripcion}
        marcador="Abono"
      />
      <SelectorFecha valor={fecha} onCambiar={setFecha} pasado />
      {labores.length > 0 && (
        <Opciones
          pregunta="¿Fue para una labor?"
          opciones={[{ id: NINGUNA, nombre: 'No' }, ...labores]}
          valor={labor}
          onElegir={setLabor}
        />
      )}
      {/* Con labor, el lote lo pone la labor (RN-09). */}
      {labor === NINGUNA && datos.lotes.length > 0 && (
        <Opciones
          pregunta="¿Para cuál lote?"
          opciones={[{ id: GENERAL, nombre: 'Gasto general' }, ...datos.lotes]}
          valor={lote}
          onElegir={setLote}
        />
      )}
      <AccionesMovimiento
        texto={dinero(n ?? 0)}
        onGuardar={() =>
          guardarCosto(costo, finca.id, datos, {
            categoria,
            monto: n,
            descripcion,
            fecha,
            tareaId: labor === NINGUNA ? null : labor,
            loteId: lote === GENERAL ? null : lote,
          })
        }
        onArchivar={costo ? () => quitarRegistro('costos', costo) : undefined}
      />
    </>
  )
}
