// React Navigation viene incrustado dentro de expo-router desde el SDK 58:
// no existe como paquete aparte, y la barra recibe navigateToTab e insets
// en vez del objeto navigation.
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colores, espacio, fuentes, radios } from '@/theme';

import { Icono, type NombreIcono } from './Icono';

// Los íconos van SIEMPRE con su texto debajo, nunca solos (D16).
const ICONOS: Record<string, NombreIcono> = {
  index: 'casa',
  'fincas/index': 'mapa',
  'agenda/index': 'lista',
  'finanzas/index': 'dinero',
  perfil: 'persona',
};

const NOMBRES: Record<string, string> = {
  index: 'Inicio',
  'fincas/index': 'Fincas',
  'agenda/index': 'Agenda',
  'finanzas/index': 'Finanzas',
  perfil: 'Perfil',
};

/** Barra negra flotante del prototipo, con las cinco pestañas del MVP. */
export function BarraPestanas({ state, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[base.contenedor, { paddingBottom: Math.max(insets.bottom, espacio.md) }]}>
      <View style={base.barra}>
        {state.routes.map((ruta, i) => {
          const activa = state.index === i;
          const nombre = NOMBRES[ruta.name] ?? ruta.name;
          const color = activa ? colores.tinta : colores.sobreTinta;

          return (
            <Pressable
              key={ruta.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: activa }}
              accessibilityLabel={nombre}
              onPress={() => navigateToTab(ruta.key)}
              style={[base.pestana, activa && base.pestanaActiva]}
            >
              <Icono nombre={ICONOS[ruta.name] ?? 'casa'} tamano={20} color={color} />
              <Text style={[base.texto, { color }]} numberOfLines={1}>
                {nombre}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const base = StyleSheet.create({
  contenedor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: espacio.md,
  },
  barra: {
    flexDirection: 'row',
    backgroundColor: colores.tinta,
    borderRadius: radios.pildora,
    padding: 6,
    gap: 2,
  },
  pestana: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 8,
    borderRadius: radios.pildora,
  },
  pestanaActiva: {
    backgroundColor: colores.sobreTinta,
  },
  texto: {
    fontFamily: fuentes.semi,
    fontSize: 11,
  },
});
