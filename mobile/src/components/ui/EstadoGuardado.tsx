import { StyleSheet, Text, View } from 'react-native';

import { espacio, ESTADOS_GUARDADO, textos, type EstadoGuardado as Estado } from '@/theme';

import { Icono, type NombreIcono } from './Icono';

// Cada estado tiene SIEMPRE el mismo texto y el mismo ícono, en toda la app.
// Cambiarlos aquí los cambia en todas partes; ninguna pantalla los redefine
// (RF-SYN-02, D16).
const ICONO_POR_ESTADO: Record<Estado, NombreIcono> = {
  telefono: 'check',
  pendiente: 'reloj',
  enviando: 'reloj',
  servidor: 'check',
  revision: 'aviso',
};

type Props = {
  estado: Estado;
  /** Motivo del rechazo, en español simple. Solo para "Requiere revisión". */
  motivo?: string;
};

export function EstadoGuardado({ estado, motivo }: Props) {
  const { texto, color } = ESTADOS_GUARDADO[estado];

  return (
    <View style={base.fila} accessibilityRole="text" accessibilityLabel={texto}>
      <Icono nombre={ICONO_POR_ESTADO[estado]} tamano={16} color={color} />
      <Text style={[textos.etiqueta, { color }]} numberOfLines={1}>
        {texto}
        {estado === 'revision' && motivo ? ` · ${motivo}` : ''}
      </Text>
    </View>
  );
}

const base = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs + 2,
  },
});
