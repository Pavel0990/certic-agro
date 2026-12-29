import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fechaCorta, hoyRD, sumarDias } from '@/lib/reglas';
import { alturas, colores, espacio, radios, textos } from '@/theme';

import { Chip } from './Chip';
import { Tarjeta } from './Tarjeta';

type Props = {
  pregunta: string;
  valor: string;
  onCambiar: (fecha: string) => void;
  /** Lo que ya pasó (gastos, ventas) no admite fechas futuras. */
  pasado?: boolean;
};

export function SelectorFecha({ pregunta, valor, onCambiar, pasado = false }: Props) {
  const hoy = hoyRD();
  const atajos = pasado
    ? [
        { nombre: 'Hoy', fecha: hoy },
        { nombre: 'Ayer', fecha: sumarDias(hoy, -1) },
      ]
    : [
        { nombre: 'Hoy', fecha: hoy },
        { nombre: 'Mañana', fecha: sumarDias(hoy, 1) },
        { nombre: 'En 7 días', fecha: sumarDias(hoy, 7) },
      ];

  const paso = (dias: number, texto: string, etiqueta: string) => {
    const fecha = sumarDias(valor, dias);
    const apagado = pasado && fecha > hoy;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityState={{ disabled: apagado }}
        disabled={apagado}
        onPress={() => onCambiar(fecha)}
        style={[base.paso, apagado && base.apagado]}
      >
        <Text style={textos.botonMenor}>{texto}</Text>
      </Pressable>
    );
  };

  return (
    <Tarjeta estilo={base.tarjeta}>
      <Text style={base.pregunta}>{pregunta}</Text>
      <View style={base.atajos}>
        {atajos.map((a) => (
          <Chip
            key={a.nombre}
            enTarjeta
            seleccionado={a.fecha === valor}
            onPress={() => onCambiar(a.fecha)}
          >
            {a.nombre}
          </Chip>
        ))}
      </View>
      <View style={base.fila}>
        {paso(-7, '−7', 'Una semana antes')}
        {paso(-1, '−1', 'Un día antes')}
        <Text style={base.fecha}>{fechaCorta(valor)}</Text>
        {paso(1, '+1', 'Un día después')}
        {paso(7, '+7', 'Una semana después')}
      </View>
    </Tarjeta>
  );
}

const base = StyleSheet.create({
  tarjeta: { gap: espacio.sm, padding: espacio.md },
  pregunta: { ...textos.etiqueta, color: colores.textoSecundario },
  atajos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  paso: {
    width: alturas.atras,
    height: alturas.atras,
    borderRadius: radios.pildora,
    backgroundColor: colores.fondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apagado: { opacity: 0.35 },
  fecha: { ...textos.cuerpoFuerte, flex: 1, textAlign: 'center', color: colores.tinta },
});
