import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeOutDown, SlideInDown } from 'react-native-reanimated';

import { colores, duraciones, espacio, radios, textos } from '@/theme';

type Props = {
  mensaje: string;
  onCerrar: () => void;
  /** Milisegundos antes de irse solo. */
  duracion?: number;
};

/** Aviso que sube desde abajo, como en el prototipo. */
export function Toast({ mensaje, onCerrar, duracion = 2600 }: Props) {
  useEffect(() => {
    const t = setTimeout(onCerrar, duracion);
    return () => clearTimeout(t);
  }, [mensaje, duracion, onCerrar]);

  return (
    <Animated.View
      entering={SlideInDown.duration(duraciones.toast)}
      exiting={FadeOutDown.duration(duraciones.toast)}
      style={base.toast}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={base.texto}>{mensaje}</Text>
    </Animated.View>
  );
}

const base = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: espacio.lg,
    right: espacio.lg,
    bottom: 104,
    backgroundColor: colores.tinta,
    borderRadius: radios.interno,
    paddingHorizontal: espacio.lg,
    paddingVertical: espacio.md,
    zIndex: 10,
  },
  texto: {
    ...textos.cuerpoFuerte,
    color: colores.sobreTinta,
    textAlign: 'center',
  },
});
