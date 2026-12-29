import { useState } from 'react'
import type { Cosecha } from '../lib/cosechas'
import { useDatos } from '../lib/datos'
import { archivarCosecha, guardarCosecha } from '../lib/escritura'
import { hoyRD } from '../lib/fechas'
import { conUnidad, leerNumero } from '../lib/reglas'
import type { Finca } from '../lib/types'
import { Campo, Opciones, SelectorFecha } from '../ui/Campos'
import { AccionesMovimiento } from './AccionesMovimiento'
import { interpretar } from './movimientos'

const TODA = 'toda'

export function FormularioCosecha({ finca, cosecha }: { finca: Finca; cosecha: Cosecha | null }) {
  const { de, unidades, cultivos } = useDatos()
  const datos = de(finca.id)
  const [cantidad, setCantidad] = useState(cosecha ? String(cosecha.cantidad) : '')
  const [unidad, setUnidad] = useState(cosecha?.unidad_id ?? 'caja')
  const [lote, setLote] = useState(cosecha?.lote_id ?? TODA)
  const [cinta, setCinta] = useState(cosecha?.cinta ?? '')
  const [fecha, setFecha] = useState(cosecha?.fecha ?? hoyRD())
  const n = leerNumero(cantidad)
  const esBanano = cultivos.find((c) => c.id === finca.cultivo_id)?.nombre === 'banano'

  return (
    <>
      <Opciones
        pregunta="¿En qué lo mides?"
        opciones={unidades}
        valor={unidad}
        onElegir={setUnidad}
      />
      <Campo
        etiqueta="¿Cuánto cosechaste?"
        valor={cantidad}
        onChange={setCantidad}
        marcador="100"
        numero
        interpretado={interpretar(cantidad, n, (x) => conUnidad(x, unidad))}
      />
      {datos.lotes.length > 0 && (
        <Opciones
          pregunta="¿De dónde salió?"
          opciones={[{ id: TODA, nombre: 'Toda la finca' }, ...datos.lotes]}
          valor={lote}
          onElegir={setLote}
        />
      )}
      {(esBanano || cinta) && (
        <Campo
          etiqueta="Color de cinta (si quieres)"
          valor={cinta}
          onChange={setCinta}
          marcador="Azul"
        />
      )}
      <SelectorFecha valor={fecha} onCambiar={setFecha} pasado />
      <AccionesMovimiento
        texto={conUnidad(n ?? 0, unidad)}
        onGuardar={() =>
          guardarCosecha(cosecha, finca.id, datos, {
            cantidad: n,
            unidadId: unidad,
            loteId: lote === TODA ? null : lote,
            cinta,
            fecha,
          })
        }
        onArchivar={cosecha ? () => archivarCosecha(cosecha, datos) : undefined}
      />
    </>
  )
}
