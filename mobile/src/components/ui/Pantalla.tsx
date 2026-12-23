import { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores, espacio, textos } from '@/theme';

type Props = {
  titulo: string;
  /** Línea bajo el título: la finca activa en Agenda y Finanzas (D19). */
  subtitulo?: string;
  children?: ReactNode;
  /** Deja sitio abajo para la barra flotante de pestañas. */
  conBarra?: boolean;
  derecha?: ReactNode;
};

export function Pantalla({ titulo, subtitulo, children, conBarra = true, derecha }: Props) {
  const inset = useSafeAreaInsets();

  return (
    <View style={base.raiz}>
      <ScrollView
        contentContainerStyle={[
          base.contenido,
          {
            paddingTop: inset.top + espacio.md,
            paddingBottom: conBarra ? 120 : inset.bottom + espacio.xl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={base.cabecera}>
          <View style={base.textoCabecera}>
            <Text style={base.titulo}>{titulo}</Text>
            {subtitulo ? <Text style={base.subtitulo}>{subtitulo}</Text> : null}
          </View>
          {derecha}
        </View>
        {children}
      </ScrollView>
    </View>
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: espacio.md,
    marginBottom: espacio.xs,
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
