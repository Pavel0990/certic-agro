import { Pressable, StyleSheet, Text } from 'react-native';

import { alturas, colores, radios, textos } from '@/theme';

type Props = {
  children: string;
  seleccionado?: boolean;
  onPress?: () => void;
  /** Dentro de una tarjeta blanca el chip apagado va gris, para que se vea. */
  enTarjeta?: boolean;
};

/**
 * Chip de filtro o selección. El lima solo marca lo seleccionado: nunca se usa
 * como adorno (certic-agro-prompt-mvp.md).
 */
export function Chip({ children, seleccionado = false, onPress, enTarjeta = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: seleccionado }}
      onPress={onPress}
      style={[base.chip, seleccionado ? base.activo : enTarjeta ? base.tenue : base.inactivo]}
    >
      <Text style={[textos.chip, seleccionado ? base.textoActivo : base.textoInactivo]}>
        {children}
      </Text>
    </Pressable>
  );
}

const base = StyleSheet.create({
  chip: {
    height: alturas.chip,
    paddingHorizontal: 13,
    borderRadius: radios.pildora,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activo: {
    backgroundColor: colores.lima,
  },
  inactivo: {
    backgroundColor: colores.superficie,
  },
  tenue: {
    backgroundColor: colores.fondo,
  },
  textoActivo: {
    color: colores.tinta,
  },
  textoInactivo: {
    color: colores.textoSecundario,
  },
});
