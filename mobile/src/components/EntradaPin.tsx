import { StyleSheet, Text, View } from 'react-native';

import { Teclado } from '@/components/ui';
import { colores, espacio, radios, textos } from '@/theme';

export const LARGO_PIN = 6;

type Props = {
  instruccion: string;
  pin: string;
  onPin: (pin: string) => void;
  onCompleto: (pin: string) => void;
};

/** Puntos y teclado del PIN. Avisa una sola vez al llegar al sexto número. */
export function EntradaPin({ instruccion, pin, onPin, onCompleto }: Props) {
  const tocar = (t: string) => {
    if (t === '⌫') return onPin(pin.slice(0, -1));
    if (pin.length >= LARGO_PIN) return;
    const nuevo = pin + t;
    onPin(nuevo);
    if (nuevo.length === LARGO_PIN) onCompleto(nuevo);
  };

  return (
    <View style={base.grupo}>
      <Text style={base.instruccion}>{instruccion}</Text>
      <View style={base.puntos} accessibilityLabel={`${pin.length} de ${LARGO_PIN} números`}>
        {Array.from({ length: LARGO_PIN }).map((_, i) => (
          <View key={i} style={[base.punto, i < pin.length && base.lleno]} />
        ))}
      </View>
      <Teclado onTecla={tocar} />
    </View>
  );
}

const base = StyleSheet.create({
  grupo: { gap: espacio.lg },
  instruccion: { ...textos.cuerpo, color: colores.textoSecundario, textAlign: 'center' },
  puntos: { flexDirection: 'row', gap: espacio.md, justifyContent: 'center' },
  punto: {
    width: 18,
    height: 18,
    borderRadius: radios.pildora,
    borderWidth: 2,
    borderColor: colores.tinta,
  },
  lleno: { backgroundColor: colores.tinta },
});
