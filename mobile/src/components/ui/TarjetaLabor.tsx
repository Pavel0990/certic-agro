import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Labor } from '@/db/tipos';
import { useDatos } from '@/hooks/useDatos';
import { avisar, intentar } from '@/lib/avisos';
import { alternarHecha } from '@/lib/escritura';
import { fechaCorta, hoyRD, textoLabor } from '@/lib/reglas';
import { compartirPorWhatsApp } from '@/lib/soporte';
import { colores, espacio, radios, textos } from '@/theme';

import { EstadoGuardado } from './EstadoGuardado';
import { Icono } from './Icono';
import { Tarjeta } from './Tarjeta';

type Props = { labor: Labor; compacta?: boolean };

export function TarjetaLabor({ labor, compacta = false }: Props) {
  const { fincas, nombreLote } = useDatos();
  const hecha = labor.estado === 'hecha';
  const atrasada = !hecha && labor.fecha_programada < hoyRD();
  const lote = nombreLote(labor.lote_id);

  const alternar = () =>
    intentar(() => {
      const siguiente = alternarHecha(labor.id);
      if (hecha) avisar('Marcada como pendiente');
      else if (siguiente) avisar(`Hecha ✓ · la próxima queda para el ${fechaCorta(siguiente)}`);
      else avisar('Labor hecha ✓');
    });

  const compartir = () => {
    const finca = fincas.find((f) => f.id === labor.finca_id);
    if (finca) compartirPorWhatsApp(textoLabor(labor, finca.nombre, lote));
  };

  return (
    <Tarjeta estilo={{ ...base.tarjeta, opacity: hecha && !compacta ? 0.7 : 1 }}>
      <View style={base.fila}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: hecha }}
          accessibilityLabel={`${hecha ? 'Marcar pendiente' : 'Marcar hecha'}: ${labor.titulo}`}
          onPress={alternar}
          hitSlop={8}
          style={[base.circulo, hecha && base.circuloHecho]}
        >
          {hecha ? <Icono nombre="check" tamano={18} color={colores.sobreTinta} /> : null}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Abre la labor para cambiarla"
          onPress={() => router.push({ pathname: '/labor/[id]', params: { id: labor.id } })}
          style={base.textos}
        >
          <Text style={base.titulo}>
            {labor.titulo} · {lote ?? 'Toda la finca'}
          </Text>
          <Text style={[base.detalle, atrasada && base.atrasada]}>
            {atrasada ? 'Atrasada · ' : ''}
            {fechaCorta(labor.fecha_programada)} · {labor.asignado_a ?? 'Sin asignar'}
            {labor.recurrencia_dias ? ` · cada ${labor.recurrencia_dias} días` : ''}
          </Text>
        </Pressable>
      </View>
      {compacta ? null : (
        <View style={base.pie}>
          <EstadoGuardado estado="telefono" />
          <Pressable accessibilityRole="button" onPress={compartir} hitSlop={8} style={base.wa}>
            <Text style={base.textoWa}>WhatsApp</Text>
          </Pressable>
        </View>
      )}
    </Tarjeta>
  );
}

const base = StyleSheet.create({
  tarjeta: { padding: espacio.md, gap: 10 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  circulo: {
    width: 42,
    height: 42,
    borderRadius: radios.pildora,
    borderWidth: 2,
    borderColor: colores.tinta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circuloHecho: { backgroundColor: colores.verde, borderColor: colores.verde },
  textos: { flex: 1, gap: 2, minHeight: 42, justifyContent: 'center' },
  titulo: { ...textos.cuerpoFuerte, color: colores.tinta },
  detalle: { ...textos.etiqueta, color: colores.textoSecundario },
  atrasada: { color: colores.atencion },
  pie: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wa: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radios.pildora,
    backgroundColor: colores.verdeFondo,
    justifyContent: 'center',
  },
  textoWa: { ...textos.etiqueta, color: colores.verde },
});
