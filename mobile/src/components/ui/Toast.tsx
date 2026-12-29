import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colores, curvas, desplazamientos, duraciones, espacio, radios, textos } from '@/theme';

type Props = {
  mensaje: string;
  onCerrar: () => void;
  /** Milisegundos antes de irse solo. */
  duracion?: number;
};

/** Aviso que sube desde abajo, como en el prototipo. */
export function Toast({ mensaje, onCerrar, duracion = 2600 }: Props) {
  // Solo se anima la posición: si la animación se atrasa, el texto ya se lee.
  // (Con `entering` la web lo escondía más de un segundo.)
  const y = useSharedValue<number>(desplazamientos.toast);
  const animado = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  useEffect(() => {
    y.set(withTiming(0, { duration: duraciones.toast, easing: curvas.suave }));
  }, [y]);

  useEffect(() => {
    const t = setTimeout(onCerrar, duracion);
    return () => clearTimeout(t);
  }, [mensaje, duracion, onCerrar]);

  return (
    <Animated.View
      style={[base.toast, animado]}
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
    // No tapa los botones que quedan debajo.
    pointerEvents: 'none',
  },
  texto: {
    ...textos.cuerpoFuerte,
    color: colores.sobreTinta,
    textAlign: 'center',
  },
});
