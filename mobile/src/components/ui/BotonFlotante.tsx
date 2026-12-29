import { Pressable, StyleSheet, Text } from 'react-native';

import { alturas, colores, radios, sombras, textos } from '@/theme';

type Props = { children: string; onPress: () => void };

export function BotonFlotante({ children, onPress }: Props) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={base.boton}>
      <Text style={textos.boton}>{children}</Text>
    </Pressable>
  );
}

const base = StyleSheet.create({
  boton: {
    position: 'absolute',
    right: 16,
    bottom: 104,
    height: alturas.fab,
    paddingHorizontal: 20,
    borderRadius: radios.pildora,
    backgroundColor: colores.lima,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombras.fab,
  },
});
