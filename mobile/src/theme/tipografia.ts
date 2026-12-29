// Solo Plus Jakarta Sans y SIN cursivas: la jerarquía se hace con peso y
// tamaño (certic-agro-prompt-mvp.md). Los nombres son los que registra el
// plugin expo-font desde @expo-google-fonts/plus-jakarta-sans.

export const fuentes = {
  normal: 'PlusJakartaSans_400Regular',
  media: 'PlusJakartaSans_500Medium',
  semi: 'PlusJakartaSans_600SemiBold',
  negrita: 'PlusJakartaSans_700Bold',
  extra: 'PlusJakartaSans_800ExtraBold',
} as const;

// Ningún tamaño baja de 16 px en texto de lectura (RNF-USA-02). Los 13-14 px
// quedan solo para etiquetas cortas sobre un valor que sí es grande.
export const textos = {
  titulo: { fontFamily: fuentes.extra, fontSize: 26, letterSpacing: -0.5 },
  seccion: { fontFamily: fuentes.negrita, fontSize: 20 },
  cuerpo: { fontFamily: fuentes.normal, fontSize: 16 },
  cuerpoFuerte: { fontFamily: fuentes.semi, fontSize: 16 },
  boton: { fontFamily: fuentes.semi, fontSize: 17 },
  botonMenor: { fontFamily: fuentes.semi, fontSize: 15 },
  etiqueta: { fontFamily: fuentes.semi, fontSize: 13 },
  chip: { fontFamily: fuentes.semi, fontSize: 14 },
  cifra: { fontFamily: fuentes.extra, fontSize: 24 },
  tecla: { fontFamily: fuentes.negrita, fontSize: 24 },
} as const;
