import { useState } from 'react';

import { Campo, Opciones, SelectorFecha } from '@/components/ui';
import { conUnidad, UNIDADES } from '@/db/catalogos';
import type { Cosecha, Finca } from '@/db/tipos';
import { useDatos } from '@/hooks/useDatos';
import { guardarCosecha } from '@/lib/escritura';
import { hoyRD, leerNumero } from '@/lib/reglas';

import { Acciones, interpretar } from './Acciones';

const TODA = 'toda';

export function FormularioCosecha({ finca, cosecha }: { finca: Finca; cosecha: Cosecha | null }) {
  const { lotesDe } = useDatos();
  const [cantidad, setCantidad] = useState(cosecha ? String(cosecha.cantidad) : '');
  const [unidad, setUnidad] = useState(cosecha?.unidad_id ?? 'caja');
  const [lote, setLote] = useState(cosecha?.lote_id ?? TODA);
  const [cinta, setCinta] = useState(cosecha?.cinta ?? '');
  const [fecha, setFecha] = useState(cosecha?.fecha ?? hoyRD());
  const n = leerNumero(cantidad);
  const lotes = lotesDe(finca.id);

  return (
    <>
      <Opciones
        pregunta="¿En qué lo mides?"
        opciones={UNIDADES}
        valor={unidad}
        onElegir={setUnidad}
      />
      <Campo
        etiqueta="¿Cuánto cosechaste?"
        valor={cantidad}
        onChange={setCantidad}
        marcador="100"
        teclado="decimal-pad"
        interpretado={interpretar(cantidad, n, (x) => conUnidad(x, unidad))}
      />
      {lotes.length ? (
        <Opciones
          pregunta="¿De dónde salió?"
          opciones={[{ id: TODA, nombre: 'Toda la finca' }, ...lotes]}
          valor={lote}
          onElegir={setLote}
        />
      ) : null}
      {finca.cultivo_id === 'banano' ? (
        <Campo
          etiqueta="Color de cinta (si quieres)"
          valor={cinta}
          onChange={setCinta}
          marcador="Azul"
        />
      ) : null}
      <SelectorFecha pregunta="¿Cuándo?" valor={fecha} onCambiar={setFecha} pasado />
      <Acciones
        tabla="cosechas"
        id={cosecha?.id ?? null}
        texto={conUnidad(n ?? 0, unidad)}
        onGuardar={() =>
          guardarCosecha(cosecha?.id ?? null, {
            finca_id: finca.id,
            lote_id: lote === TODA ? null : lote,
            cantidad: n ?? 0,
            unidad_id: unidad,
            cinta: cinta.trim() || null,
            fecha,
          })
        }
      />
    </>
  );
}
