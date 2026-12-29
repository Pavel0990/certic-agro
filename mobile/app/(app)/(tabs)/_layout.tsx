// Tabs vive en expo-router/js-tabs desde el SDK 58: importarlo del índice
// está deprecado.
import { Tabs } from 'expo-router/js-tabs';

import { BarraPestanas } from '@/components/ui/BarraPestanas';
import { colores } from '@/theme';

/** Las cinco pestañas del MVP: Inicio, Fincas, Agenda, Finanzas y Perfil. */
export default function LayoutPestanas() {
  return (
    <Tabs
      tabBar={(props) => <BarraPestanas {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colores.fondo },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="fincas/index" options={{ title: 'Fincas' }} />
      <Tabs.Screen name="agenda/index" options={{ title: 'Agenda' }} />
      <Tabs.Screen name="finanzas/index" options={{ title: 'Finanzas' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
