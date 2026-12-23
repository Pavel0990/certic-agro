import { Stack } from 'expo-router';

import { colores } from '@/theme';

export default function LayoutEntrada() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colores.fondo },
      }}
    />
  );
}
