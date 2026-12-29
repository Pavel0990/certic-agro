import { router } from 'expo-router';
import { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { alturas, colores, espacio, radios, textos } from '@/theme';

import { Icono } from './Icono';

type Props = {
  titulo: string;
  /** Línea bajo el título: la finca activa en Agenda y Finanzas (D19). */
  subtitulo?: string;
  children?: ReactNode;
  /** Deja sitio abajo para la barra flotante de pestañas. */
  conBarra?: boolean;
  derecha?: ReactNode;
  /** Muestra la flecha de volver. */
  atras?: boolean;
  /** Botón flotante u otra cosa fija encima del contenido. */
  flotante?: ReactNode;
};

/** Vuelve atrás, o al inicio si se entró directo por un enlace. */
export function volver() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function Pantalla({
  titulo,
  subtitulo,
  children,
  conBarra = true,
  derecha,
  atras = false,
  flotante,
}: Props) {
  const inset = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView style={base.raiz} behavior="padding">
      <ScrollView
        contentContainerStyle={[
          base.contenido,
          {
            paddingTop: inset.top + espacio.md,
            paddingBottom: conBarra ? (flotante ? 190 : 120) : inset.bottom + espacio.xl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={base.cabecera}>
          {atras ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver"
              onPress={volver}
              style={base.atras}
            >
              <Icono nombre="atras" />
            </Pressable>
          ) : null}
          <View style={base.textoCabecera}>
            <Text style={base.titulo}>{titulo}</Text>
            {subtitulo ? <Text style={base.subtitulo}>{subtitulo}</Text> : null}
          </View>
          {derecha}
        </View>
        {children}
      </ScrollView>
      {flotante}
    </KeyboardAvoidingView>
  );
}

const base = StyleSheet.create({
  raiz: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  contenido: {
    paddingHorizontal: espacio.lg,
    gap: espacio.md,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.md,
    marginBottom: espacio.xs,
  },
  atras: {
    width: alturas.atras,
    height: alturas.atras,
    borderRadius: radios.pildora,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoCabecera: {
    flex: 1,
    gap: 2,
  },
  titulo: textos.titulo,
  subtitulo: {
    ...textos.etiqueta,
    color: colores.textoSecundario,
  },
});
