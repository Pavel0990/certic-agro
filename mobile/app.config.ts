import type { ExpoConfig } from 'expo/config';

// Solo los pesos 400–800 y SIN cursivas: el sistema visual del MVP usa
// únicamente Plus Jakarta Sans y hace la jerarquía con peso y tamaño.
// Cada archivo pesa ~96 KB; incrustarlos evita el parpadeo de texto sin
// fuente y ayuda a la meta de arranque en frío < 4 s.
const PESOS = ['400Regular', '500Medium', '600SemiBold', '700Bold', '800ExtraBold'];
const fuentes = PESOS.map(
  (peso) =>
    `./node_modules/@expo-google-fonts/plus-jakarta-sans/${peso}/PlusJakartaSans_${peso}.ttf`
);

const config: ExpoConfig = {
  name: 'CERTIC AGRO',
  slug: 'certic-agro',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'certicagro',

  // La app es solo clara: el sistema visual no define modo oscuro.
  userInterfaceStyle: 'light',
  backgroundColor: '#EEEEEC',

  // Android primero; iOS queda fuera de la Fase 1.
  android: {
    package: 'do.certic.agro',
    adaptiveIcon: {
      backgroundColor: '#EEEEEC',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },

  web: {
    favicon: './assets/favicon.png',
    output: 'single',
  },

  plugins: [
    'expo-router',
    ['expo-font', { fonts: fuentes }],
    // El token de sesión va aquí, nunca en AsyncStorage: el teléfono se
    // comparte con la familia (D2).
    'expo-secure-store',
    'expo-sqlite',
  ],

  // EAS Update: las correcciones de pantalla solo llegan a apps con el
  // mismo runtime nativo (D11).
  runtimeVersion: { policy: 'appVersion' },

  experiments: {
    typedRoutes: true,
  },
};

export default config;
