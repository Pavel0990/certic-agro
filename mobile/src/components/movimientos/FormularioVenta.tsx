import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Campo, Chip, Opciones, SelectorFecha } from '@/components/ui';
import { conUnidad, UNIDADES } from '@/db/catalogos';
import type { Finca, Venta } from '@/db/tipos';
import { useDatos } from '@/hooks/useDatos';
import { guardarVenta } from '@/lib/escritura';
import {
  dinero,
  fechaCorta,
  hoyRD,
  leerNumero,
  porCobrar,
  restoCosecha,
  totalVenta,
} from '@/lib/reglas';

import { Acciones, interpretar } from './Acciones';

const SIN_INDICAR = 'sin';
const COBROS = [
  { id: 'todo', nombre: 'Sí, todo' },
  { id: 'parte', nombre: 'Una parte' },
  { id: 'nada', nombre: 'Todavía no' },
] as const;

type Cobro = (typeof COBROS)[number]['id'];

function cobroDe(v: Venta | null): Cobro {
  if (!v || porCobrar(v) === 0) return 'todo';
  return v.monto_cobrado > 0 ? 'parte' : 'nada';
}

export function FormularioVenta({ finca, venta }: { finca: Finca; venta: Venta | null }) {
  const { base, nombreLote } = useDatos();
  const [comprador, setComprador] = useState(venta?.comprador ?? '');
  const [unidad, setUnidad] = useState(venta?.unidad_id ?? 'caja');
  const [cantidad, setCantidad] = useState(venta ? String(venta.cantidad) : '');
  const [precio, setPrecio] = useState(venta ? String(venta.precio_unitario) : '');
  const [cobro, setCobro] = useState<Cobro>(cobroDe(venta));
  const [parte, setParte] = useState(
    venta && cobroDe(venta) === 'parte' ? String(venta.monto_cobrado) : ''
  );
  const [fecha, setFecha] = useState(venta?.fecha ?? hoyRD());
  // null = no ha elegido: la app propone la cosecha más reciente que alcance.
  const [elegida, setElegida] = useState<string | null>(
    venta ? (venta.cosecha_id ?? SIN_INDICAR) : null
  );

  const n = leerNumero(cantidad);
  const p = leerNumero(precio);
  const pagado = leerNumero(parte);
  const total = totalVenta({ cantidad: n ?? 0, precio_unitario: p ?? 0 });

  const cosechas = base.cosechas
    .filter((c) => c.finca_id === finca.id && !c.deleted_at && c.unidad_id === unidad)
    .map((c) => ({ ...c, queda: restoCosecha(c, base.ventas, venta?.id) }))
    .filter((c) => c.queda > 0)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const propuesta = cosechas.find((c) => c.queda >= (n ?? 0))?.id ?? SIN_INDICAR;
  const cosecha =
    elegida && (elegida === SIN_INDICAR || cosechas.some((c) => c.id === elegida))
      ? elegida
      : propuesta;

  const compradores = [
    ...new Set(base.ventas.filter((v) => !v.deleted_at).map((v) => v.comprador)),
  ].slice(-5);

  const guardar = () => {
    if (cobro === 'parte' && !pagado) throw new Error('Escribe cuánto te pagaron');
    const cobrado = cobro === 'todo' ? total : cobro === 'parte' ? (pagado ?? 0) : 0;
    guardarVenta(venta?.id ?? null, {
      finca_id: finca.id,
      cosecha_id: cosecha === SIN_INDICAR ? null : cosecha,
      comprador,
      cantidad: n ?? 0,
      unidad_id: unidad,
      precio_unitario: p ?? 0,
      fecha,
      monto_cobrado: cobrado,
      fecha_ultimo_cobro:
        cobrado === 0
          ? null
          : cobrado === venta?.monto_cobrado
            ? venta.fecha_ultimo_cobro
            : venta
              ? hoyRD()
              : fecha,
    });
  };

  return (
    <>
      <Campo
        etiqueta="¿A quién le vendiste?"
        valor={comprador}
        onChange={setComprador}
        marcador="Exportadora"
      />
      {compradores.length ? (
        <View style={estilos.fila}>
          {compradores.map((c) => (
            <Chip key={c} seleccionado={c === comprador} onPress={() => setComprador(c)}>
              {c}
            </Chip>
          ))}
        </View>
      ) : null}
      <Opciones
        pregunta="¿En qué lo mides?"
        opciones={UNIDADES}
        valor={unidad}
        onElegir={setUnidad}
      />
      <Campo
        etiqueta="¿Cuánto vendiste?"
        valor={cantidad}
        onChange={setCantidad}
        marcador="60"
        teclado="decimal-pad"
        interpretado={interpretar(cantidad, n, (x) => conUnidad(x, unidad))}
      />
      <Campo
        etiqueta="¿A cómo cada una?"
        valor={precio}
        onChange={setPrecio}
        marcador="500"
        teclado="decimal-pad"
        interpretado={interpretar(precio, p, (x) =>
          n ? `${conUnidad(n, unidad)} × ${dinero(x)} = ${dinero(total)}` : dinero(x)
        )}
      />
      <Opciones pregunta="¿Ya te pagaron?" opciones={COBROS} valor={cobro} onElegir={setCobro} />
      {cobro === 'parte' ? (
        <Campo
          etiqueta="¿Cuánto te han pagado en total?"
          valor={parte}
          onChange={setParte}
          marcador="20,000"
          teclado="decimal-pad"
          interpretado={interpretar(parte, pagado, (x) =>
            x > total
              ? `Eso pasa del total, que es ${dinero(total)}`
              : `${dinero(x)} · te deben ${dinero(total - x)}`
          )}
        />
      ) : null}
      {cosechas.length ? (
        <Opciones
          pregunta="¿De cuál cosecha?"
          opciones={[
            ...cosechas.slice(0, 5).map((c) => ({
              id: c.id,
              nombre: `${fechaCorta(c.fecha)} · ${nombreLote(c.lote_id) ?? 'Toda la finca'} · quedan ${conUnidad(c.queda, unidad)}`,
            })),
            { id: SIN_INDICAR, nombre: 'Sin indicar' },
          ]}
          valor={cosecha}
          onElegir={setElegida}
        />
      ) : null}
      <SelectorFecha pregunta="¿Cuándo?" valor={fecha} onCambiar={setFecha} pasado />
      <Acciones tabla="ventas" id={venta?.id ?? null} texto={dinero(total)} onGuardar={guardar} />
    </>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
