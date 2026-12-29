import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Toast } from '@/components/ui/Toast';
import { cerrarAviso, useAviso } from '@/lib/avisos';
import { colores } from '@/theme';

export default function LayoutRaiz() {
  // El plugin expo-font solo incrusta las fuentes en el APK; en Expo Go y en la
  // web hay que cargarlas aquí. Si fallan, la app abre con la del sistema.
  const [listas, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const aviso = useAviso();

  if (!listas && !error) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={base.fondo}>
        <View style={base.telefono}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colores.fondo },
            }}
          />
          {aviso ? <Toast key={aviso.id} mensaje={aviso.mensaje} onCerrar={cerrarAviso} /> : null}
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const base = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.borde, alignItems: 'center' },
  // En una pantalla ancha se ve como un teléfono, no estirada.
  telefono: { flex: 1, width: '100%', maxWidth: 480, backgroundColor: colores.fondo },
});
