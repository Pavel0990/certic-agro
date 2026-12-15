import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { colores, espacio, radios } from '@/theme';

type Props = {
  children: ReactNode;
  estilo?: ViewStyle;
};

/** Tarjeta blanca de radio 22, la superficie base de todas las pantallas. */
export function Tarjeta({ children, estilo }: Props) {
  return <View style={[base.tarjeta, estilo]}>{children}</View>;
}

const base = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    padding: espacio.lg,
  },
});
