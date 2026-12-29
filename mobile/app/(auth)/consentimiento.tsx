import { Redirect } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '@/components/ui';
import { useEstado } from '@/db/base';
import { intentar } from '@/lib/avisos';
import { aceptarTerminos, cerrarSesion, terminosAlDia } from '@/lib/sesion';
import { colores, espacio, radios, textos } from '@/theme';

// Qué se guarda, para qué y quién lo ve. En español sencillo, sin jerga
// (D12, RF-ACC-04). El texto definitivo lo revisa un abogado antes del piloto.
const PUNTOS = [
  {
    titulo: 'Qué guardamos',
    texto:
      'Tu nombre y teléfono, tus fincas y lotes, y las labores, gastos, cosechas y ventas que registres.',
  },
  {
    titulo: 'Dónde se guarda',
    texto:
      'En esta versión, solo en este teléfono. Todavía no hay copia en internet: si pierdes el teléfono o borras la app, se pierden los datos.',
  },
  {
    titulo: 'Para qué',
    texto: 'Para que puedas ver tu agenda y tus números, aunque estés sin señal.',
  },
  {
    titulo: 'Quién lo ve',
    texto:
      'Solo tú. El equipo de CERTIC entra únicamente si pides soporte. Nadie más: ni suplidores, ni compradores, ni bancos.',
  },
  {
    titulo: 'Dónde está tu finca',
    texto:
      'La ubicación de tu finca es privada. No se comparte con nadie sin que tú lo autorices aparte.',
  },
  {
    titulo: 'Tus derechos',
    texto: 'Puedes pedir una copia de tus datos o que los borremos, escribiendo por WhatsApp.',
  },
];

export default function Consentimiento() {
  const inset = useSafeAreaInsets();

  const { usuario } = useEstado();

  if (!usuario) return <Redirect href="/login" />;
  if (terminosAlDia(usuario)) return <Redirect href="/" />;

  return (
    <View style={base.raiz}>
      <ScrollView contentContainerStyle={[base.contenido, { paddingTop: inset.top + espacio.xl }]}>
        <Text style={base.titulo}>Antes de empezar</Text>
        <Text style={base.entrada}>
          Esto es tuyo. Queremos que sepas exactamente qué pasa con tu información.
        </Text>

        {PUNTOS.map((p) => (
          <View key={p.titulo} style={base.punto}>
            <Text style={base.puntoTitulo}>{p.titulo}</Text>
            <Text style={base.puntoTexto}>{p.texto}</Text>
          </View>
        ))}

        <Text style={base.nota}>
          El lindero que dibujes es para organizar tu trabajo. No es una mensura ni un título de
          propiedad.
        </Text>
      </ScrollView>

      <View style={[base.pie, { paddingBottom: inset.bottom + espacio.lg }]}>
        <Boton onPress={() => intentar(aceptarTerminos)}>Entiendo y acepto</Boton>
        <Boton variante="blanco" onPress={() => intentar(cerrarSesion)}>
          Ahora no · salir
        </Boton>
      </View>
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
    paddingBottom: espacio.xl,
    gap: espacio.md,
  },
  titulo: textos.titulo,
  entrada: {
    ...textos.cuerpo,
    color: colores.textoSecundario,
  },
  punto: {
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    padding: espacio.lg,
    gap: 4,
  },
  puntoTitulo: {
    ...textos.cuerpoFuerte,
    color: colores.tinta,
  },
  puntoTexto: {
    ...textos.cuerpo,
    color: colores.textoSecundario,
    lineHeight: 23,
  },
  nota: {
    ...textos.etiqueta,
    color: colores.textoSecundario,
    lineHeight: 19,
  },
  pie: {
    paddingHorizontal: espacio.lg,
    paddingTop: espacio.md,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    backgroundColor: colores.fondo,
  },
});
