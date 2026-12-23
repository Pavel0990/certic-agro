import { StyleSheet, Text, View } from 'react-native';

import { colores, espacio, textos } from '@/theme';

/**
 * Bloqueo por versión mínima (RF-ACC-07). Importante: esta pantalla NO borra
 * nada. Los cambios pendientes del teléfono siguen guardados y se envían en
 * cuanto la app se actualice (D11).
 */
export default function Actualizar() {
  return (
    <View style={base.raiz}>
      <Text style={base.titulo}>Actualiza para seguir</Text>
      <Text style={base.texto}>
        Hay una versión nueva de la app. Actualízala para poder seguir registrando.
      </Text>
      <Text style={base.calma}>
        Nada de lo que guardaste se ha perdido. Lo que falte por enviar se enviará solo cuando abras
        la versión nueva.
      </Text>
    </View>
  );
}

const base = StyleSheet.create({
  raiz: {
    flex: 1,
    backgroundColor: colores.fondo,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espacio.xl,
    gap: espacio.md,
  },
  titulo: {
    ...textos.titulo,
    textAlign: 'center',
  },
  texto: {
    ...textos.cuerpo,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
  calma: {
    ...textos.cuerpoFuerte,
    color: colores.verde,
    textAlign: 'center',
    lineHeight: 23,
  },
});
