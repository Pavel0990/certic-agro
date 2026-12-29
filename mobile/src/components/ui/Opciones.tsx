import { StyleSheet, Text, View } from 'react-native';

import { colores, espacio, textos } from '@/theme';

import { Chip } from './Chip';
import { Tarjeta } from './Tarjeta';

type Props<T extends string> = {
  pregunta: string;
  opciones: readonly { id: T; nombre: string }[];
  valor: T | null;
  onElegir: (id: T) => void;
};

/** Pregunta con respuestas para tocar: se escribe lo menos posible. */
export function Opciones<T extends string>({ pregunta, opciones, valor, onElegir }: Props<T>) {
  return (
    <Tarjeta estilo={base.tarjeta}>
      <Text style={base.pregunta}>{pregunta}</Text>
      <View style={base.fila}>
        {opciones.map((o) => (
          <Chip key={o.id} enTarjeta seleccionado={o.id === valor} onPress={() => onElegir(o.id)}>
            {o.nombre}
          </Chip>
        ))}
      </View>
    </Tarjeta>
  );
}

const base = StyleSheet.create({
  tarjeta: { gap: espacio.sm, padding: espacio.md },
  pregunta: { ...textos.etiqueta, color: colores.textoSecundario },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
