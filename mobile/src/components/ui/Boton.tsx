import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { alturas, colores, curvas, duraciones, ESCALA_TOQUE, radios, textos } from '@/theme';

type Variante = 'negro' | 'blanco' | 'lima';

type Props = {
  children: ReactNode;
  onPress?: () => void;
  variante?: Variante;
  deshabilitado?: boolean;
  /** Texto que lee el lector de pantalla si el contenido no basta. */
  etiqueta?: string;
  estilo?: ViewStyle;
};

const PresionableAnimado = Animated.createAnimatedComponent(Pressable);

/**
 * Botón del sistema visual. Se hunde al tocarlo, como en el prototipo.
 * Los íconos van siempre acompañados de texto (D16), así que el contenido
 * se pasa como children y nunca es un ícono suelto.
 */
export function Boton({
  children,
  onPress,
  variante = 'negro',
  deshabilitado = false,
  etiqueta,
  estilo,
}: Props) {
  const escala = useSharedValue(1);

  // Se usan get() y set() en vez de .value porque el compilador de React 19
  // trata .value como una mutación ilegal. Reanimated añadió estos métodos
  // justamente para eso.
  const animado = useAnimatedStyle(() => ({
    transform: [{ scale: escala.get() }],
  }));

  const hundir = () => {
    escala.set(withTiming(ESCALA_TOQUE, { duration: duraciones.toque, easing: curvas.suave }));
  };

  const soltar = () => {
    escala.set(withTiming(1, { duration: duraciones.toque, easing: curvas.suave }));
  };

  return (
    <PresionableAnimado
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      onPressIn={hundir}
      onPressOut={soltar}
      style={[base.boton, base[variante], deshabilitado && base.apagado, animado, estilo]}
    >
      <Text style={[base.texto, textoPorVariante[variante]]} numberOfLines={1}>
        {children}
      </Text>
    </PresionableAnimado>
  );
}

const base = StyleSheet.create({
  boton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radios.pildora,
    width: '100%',
    paddingHorizontal: 20,
  },
  negro: {
    height: alturas.boton,
    backgroundColor: colores.tinta,
  },
  blanco: {
    height: alturas.botonMenor,
    backgroundColor: colores.superficie,
  },
  lima: {
    height: alturas.fab,
    backgroundColor: colores.lima,
  },
  apagado: {
    opacity: 0.4,
  },
  texto: {
    textAlign: 'center',
  },
});

const textoPorVariante: Record<Variante, object> = {
  negro: { ...textos.boton, color: colores.sobreTinta },
  blanco: { ...textos.botonMenor, color: colores.tinta },
  lima: { ...textos.botonMenor, color: colores.tinta },
};
