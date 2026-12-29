import { useState } from 'react';

import { Campo, Opciones, SelectorFecha } from '@/components/ui';
import { CATEGORIAS } from '@/db/catalogos';
import type { CategoriaCosto, Costo, Finca } from '@/db/tipos';
import { useDatos } from '@/hooks/useDatos';
import { guardarCosto } from '@/lib/escritura';
import { dinero, fechaCorta, hoyRD, leerNumero } from '@/lib/reglas';

import { Acciones, interpretar } from './Acciones';

const NINGUNA = 'ninguna';
const GENERAL = 'general';

export function FormularioGasto({ finca, costo }: { finca: Finca; costo: Costo | null }) {
  const { lotesDe, laboresDe, nombreLote } = useDatos();
  const [categoria, setCategoria] = useState<CategoriaCosto>(costo?.categoria ?? 'insumo');
  const [monto, setMonto] = useState(costo ? String(costo.monto) : '');
  const [descripcion, setDescripcion] = useState(costo?.descripcion ?? '');
  const [fecha, setFecha] = useState(costo?.fecha ?? hoyRD());
  const [labor, setLabor] = useState(costo?.tarea_id ?? NINGUNA);
  const [lote, setLote] = useState(costo?.lote_id ?? GENERAL);
  const n = leerNumero(monto);

  // Las más cercanas a hoy; siempre incluye la que ya tenía el gasto.
  const hoy = Date.parse(hoyRD());
  const lejos = (f: string) => Math.abs(Date.parse(f) - hoy);
  const labores = laboresDe(finca.id)
    .sort((a, b) => lejos(a.fecha_programada) - lejos(b.fecha_programada))
    .filter((l, i) => i < 6 || l.id === costo?.tarea_id)
    .map((l) => ({
      id: l.id,
      nombre: `${l.titulo} · ${nombreLote(l.lote_id) ?? 'Toda la finca'} · ${fechaCorta(l.fecha_programada)}`,
    }));
  const lotes = lotesDe(finca.id);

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
        teclado="decimal-pad"
        interpretado={interpretar(monto, n, dinero)}
      />
      <Campo
        etiqueta="¿Qué fue? (si quieres)"
        valor={descripcion}
        onChange={setDescripcion}
        marcador="Abono"
      />
      <SelectorFecha pregunta="¿Cuándo?" valor={fecha} onCambiar={setFecha} pasado />
      {labores.length ? (
        <Opciones
          pregunta="¿Fue para una labor?"
          opciones={[{ id: NINGUNA, nombre: 'No' }, ...labores]}
          valor={labor}
          onElegir={setLabor}
        />
      ) : null}
      {/* Con labor, el lote lo pone la labor (RN-09). */}
      {labor === NINGUNA && lotes.length ? (
        <Opciones
          pregunta="¿Para cuál lote?"
          opciones={[{ id: GENERAL, nombre: 'Gasto general' }, ...lotes]}
          valor={lote}
          onElegir={setLote}
        />
      ) : null}
      <Acciones
        tabla="costos"
        id={costo?.id ?? null}
        texto={dinero(n ?? 0)}
        onGuardar={() =>
          guardarCosto(costo?.id ?? null, {
            finca_id: finca.id,
            lote_id: lote === GENERAL ? null : lote,
            tarea_id: labor === NINGUNA ? null : labor,
            categoria,
            descripcion: descripcion.trim() || null,
            monto: n ?? 0,
            fecha,
          })
        }
      />
    </>
  );
}
