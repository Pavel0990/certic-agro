import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { FormularioCosecha } from '@/components/movimientos/FormularioCosecha';
import { FormularioGasto } from '@/components/movimientos/FormularioGasto';
import { FormularioVenta } from '@/components/movimientos/FormularioVenta';
import { SinFinca } from '@/components/SinFinca';
import { Opciones, Pantalla, SelectorFinca } from '@/components/ui';
import type { TipoMovimiento } from '@/db/tipos';
import { useDatos } from '@/hooks/useDatos';

const TIPOS = [
  { id: 'gasto', nombre: 'Gasto' },
  { id: 'cosecha', nombre: 'Cosecha' },
  { id: 'venta', nombre: 'Venta' },
] as const;

export default function Movimiento() {
  const { id, tipo: tipoUrl } = useLocalSearchParams<{ id: string; tipo?: TipoMovimiento }>();
  const { base, fincas, finca: activa } = useDatos();
  const [tipo, setTipo] = useState<TipoMovimiento>(tipoUrl ?? 'gasto');

  const esNuevo = id === 'nuevo';
  const costo = base.costos.find((x) => x.id === id && !x.deleted_at) ?? null;
  const cosecha = base.cosechas.find((x) => x.id === id && !x.deleted_at) ?? null;
  const venta = base.ventas.find((x) => x.id === id && !x.deleted_at) ?? null;
  const fila = costo ?? cosecha ?? venta;

  if (!esNuevo && !fila) {
    return <Pantalla titulo="Ese registro ya no está" atras conBarra={false} />;
  }
  const finca = fila ? fincas.find((f) => f.id === fila.finca_id) : activa;
  if (!finca) return <SinFinca titulo="Registrar" conBarra={false} />;

  // Al cambiar de finca el formulario empieza limpio en lotes y cosechas, que
  // son de cada finca; por eso la llave la incluye.
  const llave = `${id}-${finca.id}`;
  const cual = costo ? 'gasto' : cosecha ? 'cosecha' : venta ? 'venta' : tipo;

  return (
    <Pantalla
      titulo={esNuevo ? 'Registrar' : `Cambiar ${cual}`}
      subtitulo={finca.nombre}
      atras
      conBarra={false}
    >
      {esNuevo ? (
        <>
          <SelectorFinca />
          <Opciones
            pregunta="¿Qué vas a anotar?"
            opciones={TIPOS}
            valor={tipo}
            onElegir={setTipo}
          />
        </>
      ) : null}
      {cual === 'gasto' ? <FormularioGasto key={llave} finca={finca} costo={costo} /> : null}
      {cual === 'cosecha' ? (
        <FormularioCosecha key={llave} finca={finca} cosecha={cosecha} />
      ) : null}
      {cual === 'venta' ? <FormularioVenta key={llave} finca={finca} venta={venta} /> : null}
    </Pantalla>
  );
}
