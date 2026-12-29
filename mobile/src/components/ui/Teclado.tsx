import { Pressable, StyleSheet, Text, View } from 'react-native';

import { alturas, colores, espacio, radios, textos } from '@/theme';

// El '' del centro-abajo deja hueco a la izquierda del cero, como el prototipo.
const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

type Props = {
  onTecla: (t: string) => void;
};

/** Teclado numérico grande, pensado para usarse con una mano y al sol. */
export function Teclado({ onTecla }: Props) {
  return (
    <View style={base.rejilla}>
      {TECLAS.map((t, i) =>
        t === '' ? (
          <View key={`hueco-${i}`} style={base.tecla} />
        ) : (
          <Pressable
            key={t}
            accessibilityRole="button"
            accessibilityLabel={t === '⌫' ? 'Borrar' : t}
            onPress={() => onTecla(t)}
            style={({ pressed }) => [base.tecla, base.activa, pressed && base.hundida]}
          >
            <Text style={base.texto}>{t}</Text>
          </Pressable>
        )
      )}
    </View>
  );
}

const base = StyleSheet.create({
  rejilla: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.sm,
  },
  tecla: {
    width: '31.5%',
    height: alturas.tecla,
    borderRadius: radios.interno,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activa: {
    backgroundColor: colores.superficie,
  },
  hundida: {
    opacity: 0.6,
  },
  texto: {
    ...textos.tecla,
    color: colores.tinta,
  },
});
