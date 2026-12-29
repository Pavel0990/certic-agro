import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SinFinca } from '@/components/SinFinca';
import {
  BotonFlotante,
  Chip,
  EstadoGuardado,
  Icono,
  Pantalla,
  SelectorFinca,
  Tarjeta,
} from '@/components/ui';
import { conUnidad, nombreCategoria } from '@/db/catalogos';
import type { TipoMovimiento } from '@/db/tipos';
import { useDatos } from '@/hooks/useDatos';
import {
  dinero,
  fechaCorta,
  hoyRD,
  lunesDe,
  porCobrar,
  resumenSemana,
  sumarDias,
  totalVenta,
} from '@/lib/reglas';
import { alturas, colores, espacio, radios, textos } from '@/theme';

const FILTROS = [
  { id: 'todos', nombre: 'Todos' },
  { id: 'gasto', nombre: 'Gastos' },
  { id: 'cosecha', nombre: 'Cosechas' },
  { id: 'venta', nombre: 'Ventas' },
  { id: 'cobrar', nombre: 'Por cobrar' },
] as const;

type Linea = {
  id: string;
  tipo: TipoMovimiento;
  fecha: string;
  creado: string;
  titulo: string;
  valor: string;
  debe: number;
};

const unidades = (xs: { unidad_id: string; cantidad: number }[]) =>
  xs.length ? xs.map((x) => conUnidad(x.cantidad, x.unidad_id)).join('\n') : 'Nada';

export default function Finanzas() {
  const { base, finca, nombreLote } = useDatos();
  const estaSemana = lunesDe(hoyRD());
  const [lunes, setLunes] = useState(estaSemana);
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]['id']>('todos');

  if (!finca) return <SinFinca titulo="Finanzas" />;

  const r = resumenSemana(base, finca.id, lunes);
  const domingo = sumarDias(lunes, 6);
  const mia = (x: { finca_id: string; deleted_at: string | null }) =>
    x.finca_id === finca.id && !x.deleted_at;
  const con = (texto: string, extra: string | null) => (extra ? `${texto} · ${extra}` : texto);

  const lineas: Linea[] = [
    ...base.costos.filter(mia).map((c) => ({
      id: c.id,
      tipo: 'gasto' as const,
      fecha: c.fecha,
      creado: c.created_at,
      titulo: con(nombreCategoria(c.categoria), c.descripcion ?? nombreLote(c.lote_id)),
      valor: `−${dinero(c.monto)}`,
      debe: 0,
    })),
    ...base.cosechas.filter(mia).map((c) => ({
      id: c.id,
      tipo: 'cosecha' as const,
      fecha: c.fecha,
      creado: c.created_at,
      titulo: con(con('Cosecha', nombreLote(c.lote_id)), c.cinta && `cinta ${c.cinta}`),
      valor: conUnidad(c.cantidad, c.unidad_id),
      debe: 0,
    })),
    ...base.ventas.filter(mia).map((v) => ({
      id: v.id,
      tipo: 'venta' as const,
      fecha: v.fecha,
      creado: v.created_at,
      titulo: `Venta · ${v.comprador}`,
      valor: `+${dinero(totalVenta(v))}`,
      debe: porCobrar(v),
    })),
  ]
    // "Por cobrar" busca en todas las semanas: una deuda vieja no se esconde.
    .filter((x) =>
      filtro === 'cobrar'
        ? x.debe > 0
        : x.fecha >= lunes && x.fecha <= domingo && (filtro === 'todos' || x.tipo === filtro)
    )
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado));

  const pct = r.vendido ? Math.round((r.cobrado / r.vendido) * 100) : 0;
  const bien = r.resultado >= 0;

  return (
    <Pantalla
      titulo="Finanzas"
      subtitulo={finca.nombre}
      flotante={
        <BotonFlotante
          onPress={() => router.push({ pathname: '/movimiento/[id]', params: { id: 'nuevo' } })}
        >
          + Registrar
        </BotonFlotante>
      }
    >
      <SelectorFinca />
      <View style={estilos.fila}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Semana anterior"
          onPress={() => setLunes(sumarDias(lunes, -7))}
          style={estilos.flecha}
        >
          <Icono nombre="atras" />
        </Pressable>
        <Text style={estilos.semana}>
          {lunes === estaSemana ? 'Esta semana\n' : ''}
          {fechaCorta(lunes)} – {fechaCorta(domingo)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Semana siguiente"
          accessibilityState={{ disabled: lunes >= estaSemana }}
          disabled={lunes >= estaSemana}
          onPress={() => setLunes(sumarDias(lunes, 7))}
          style={[estilos.flecha, estilos.alReves, lunes >= estaSemana && estilos.apagada]}
        >
          <Icono nombre="atras" />
        </Pressable>
      </View>

      <View style={estilos.negra}>
        <View>
          <Text style={estilos.etiquetaClara}>Vendido</Text>
          <Text style={estilos.vendido}>{dinero(r.vendido)}</Text>
        </View>
        <View style={estilos.riel}>
          <View style={[estilos.barra, { width: `${pct}%` }]} />
        </View>
        <View style={estilos.fila}>
          <View style={estilos.crece}>
            <Text style={estilos.etiquetaClara}>Cobrado</Text>
            <Text style={[estilos.cifraClara, estilos.lima]}>{dinero(r.cobrado)}</Text>
          </View>
          <View style={estilos.crece}>
            <Text style={estilos.etiquetaClara}>Por cobrar</Text>
            <Text style={estilos.cifraClara}>{dinero(r.porCobrar)}</Text>
          </View>
        </View>
        {r.porCobrarOtras > 0 ? (
          <Text style={estilos.etiquetaClara}>
            Y {dinero(r.porCobrarOtras)} por cobrar de otras semanas
          </Text>
        ) : null}
      </View>

      <Tarjeta estilo={estilos.renglon}>
        <Text style={estilos.etiqueta}>Gastos</Text>
        <Text style={textos.seccion}>{dinero(r.gastos)}</Text>
      </Tarjeta>
      <View style={estilos.filaAlta}>
        <Tarjeta estilo={estilos.crece}>
          <Text style={estilos.etiqueta}>Producción</Text>
          <Text style={textos.seccion}>{unidades(r.produccion)}</Text>
        </Tarjeta>
        <Tarjeta estilo={estilos.crece}>
          <Text style={estilos.etiqueta}>Sin valorar</Text>
          <Text style={textos.seccion}>{unidades(r.sinValorar)}</Text>
        </Tarjeta>
      </View>
      <Tarjeta
        estilo={{ backgroundColor: bien ? colores.verdeFondo : colores.alertaFondo, gap: 4 }}
      >
        <Text style={[textos.cuerpoFuerte, { color: bien ? colores.verde : colores.alerta }]}>
          Cobrado − gastos = {dinero(r.resultado)}
        </Text>
        {r.porCobrar > 0 ? (
          <Text style={estilos.etiqueta}>Si cobras todo: {dinero(r.siCobrasTodo)}</Text>
        ) : null}
      </Tarjeta>

      <Text style={textos.seccion}>Movimientos</Text>
      <View style={estilos.filtros}>
        {FILTROS.map((f) => (
          <Chip key={f.id} seleccionado={f.id === filtro} onPress={() => setFiltro(f.id)}>
            {f.nombre}
          </Chip>
        ))}
      </View>
      {lineas.length === 0 ? (
        <Text style={estilos.vacio}>
          {filtro === 'cobrar' ? 'Nadie te debe. Todo cobrado.' : 'Nada anotado en esta semana.'}
        </Text>
      ) : null}
      {lineas.map((x) => (
        <Pressable
          key={x.id}
          accessibilityRole="button"
          onPress={() =>
            router.push({ pathname: '/movimiento/[id]', params: { id: x.id, tipo: x.tipo } })
          }
        >
          <Tarjeta estilo={estilos.movimiento}>
            <View style={estilos.crece}>
              <Text style={textos.cuerpoFuerte}>{x.titulo}</Text>
              <Text style={[estilos.etiqueta, x.debe > 0 && estilos.debe]}>
                {fechaCorta(x.fecha)}
                {x.tipo === 'venta'
                  ? x.debe > 0
                    ? ` · por cobrar ${dinero(x.debe)}`
                    : ' · cobrada'
                  : ''}
              </Text>
              <EstadoGuardado estado="telefono" />
            </View>
            <Text style={[textos.cuerpoFuerte, x.tipo === 'venta' && estilos.verde]}>
              {x.valor}
            </Text>
          </Tarjeta>
        </Pressable>
      ))}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  filaAlta: { flexDirection: 'row', gap: 10 },
  crece: { flex: 1, gap: 2 },
  flecha: {
    width: alturas.atras,
    height: alturas.atras,
    borderRadius: radios.pildora,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alReves: { transform: [{ rotate: '180deg' }] },
  apagada: { opacity: 0.35 },
  semana: { ...textos.cuerpoFuerte, flex: 1, textAlign: 'center', color: colores.tinta },
  negra: {
    backgroundColor: colores.tinta,
    borderRadius: radios.modal,
    padding: espacio.lg,
    gap: 12,
  },
  etiquetaClara: { ...textos.etiqueta, color: colores.inactivo },
  vendido: { ...textos.cifra, fontSize: 34, color: colores.sobreTinta },
  cifraClara: { ...textos.seccion, color: colores.sobreTinta },
  lima: { color: colores.lima },
  riel: { height: 10, borderRadius: radios.pildora, backgroundColor: '#3A3A38' },
  barra: { height: 10, borderRadius: radios.pildora, backgroundColor: colores.lima },
  renglon: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  etiqueta: { ...textos.etiqueta, color: colores.textoSecundario },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  vacio: { ...textos.cuerpo, color: colores.textoSecundario },
  movimiento: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: espacio.md },
  debe: { color: colores.atencion },
  verde: { color: colores.verde },
});
