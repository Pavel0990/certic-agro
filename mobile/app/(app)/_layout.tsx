import { Redirect, Stack } from 'expo-router';

import { useEstado } from '@/db/base';
import { terminosAlDia } from '@/lib/sesion';
import { colores } from '@/theme';

/**
 * Puerta de la app: sin sesión o sin consentimiento no se ve ninguna pantalla,
 * aunque se abra por su dirección (RF-ACC-04).
 */
export default function LayoutApp() {
  const { usuario } = useEstado();
  if (!usuario) return <Redirect href="/login" />;
  if (!terminosAlDia(usuario)) return <Redirect href="/consentimiento" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colores.fondo },
        // Las pantallas entran deslizándose, como en el prototipo.
        animation: 'slide_from_right',
      }}
    />
  );
}
