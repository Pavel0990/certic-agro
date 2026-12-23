import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Teclado } from '@/components/ui/Teclado';
import { AYUDA_WHATSAPP } from '@/lib/soporte';
import { colores, espacio, fuentes, radios, textos } from '@/theme';

const LARGO_PIN = 6;

/**
 * Entrada con teléfono + PIN de 6 dígitos (D2). Las cuentas las crea el admin;
 * aquí no hay registro público ni OTP.
 *
 * Nota de seguridad: un PIN de 6 dígitos son un millón de combinaciones. Lo
 * que lo sostiene es que Supabase limita los intentos, que el PIN solo lo
 * resetea el admin y que la sesión queda abierta, así que casi nunca se
 * reescribe. El bloqueo local con huella está previsto para después del
 * piloto (D25).
 */
export default function Login() {
  const [pin, setPin] = useState('');
  const inset = useSafeAreaInsets();

  const tocar = (t: string) => {
    if (t === '⌫') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (pin.length >= LARGO_PIN) return;

    const nuevo = pin + t;
    setPin(nuevo);

    if (nuevo.length === LARGO_PIN) {
      // La etapa de login real valida contra Supabase. Por ahora el prototipo
      // acepta cualquier PIN y sigue al consentimiento.
      setTimeout(() => router.replace('/(auth)/consentimiento'), 350);
    }
  };

  return (
    <View style={[base.raiz, { paddingTop: inset.top + espacio.xxl }]}>
      <View style={base.arriba}>
        <Text style={base.marca}>CERTIC AGRO</Text>
        <Text style={base.lema}>Tu finca, en tu bolsillo</Text>
      </View>

      <View style={base.centro}>
        <Text style={base.instruccion}>Escribe tu PIN de {LARGO_PIN} números</Text>
        <View style={base.puntos} accessibilityLabel={`${pin.length} de ${LARGO_PIN} números`}>
          {Array.from({ length: LARGO_PIN }).map((_, i) => (
            <View key={i} style={[base.punto, i < pin.length && base.puntoLleno]} />
          ))}
        </View>
      </View>

      <View style={base.abajo}>
        <Teclado onTecla={tocar} />
        <Pressable
          accessibilityRole="button"
          onPress={() => Linking.openURL(AYUDA_WHATSAPP)}
          style={base.ayuda}
        >
          <Text style={base.textoAyuda}>Olvidé mi PIN · Pedir ayuda</Text>
        </Pressable>
      </View>
    </View>
  );
}

const base = StyleSheet.create({
  raiz: {
    flex: 1,
    backgroundColor: colores.fondo,
    paddingHorizontal: espacio.lg,
    paddingBottom: espacio.xl,
    justifyContent: 'space-between',
  },
  arriba: {
    gap: 4,
  },
  marca: {
    ...textos.titulo,
    color: colores.tinta,
  },
  lema: {
    ...textos.cuerpo,
    color: colores.textoSecundario,
  },
  centro: {
    alignItems: 'center',
    gap: espacio.lg,
  },
  instruccion: {
    ...textos.cuerpo,
    color: colores.textoSecundario,
  },
  puntos: {
    flexDirection: 'row',
    gap: espacio.md,
  },
  punto: {
    width: 16,
    height: 16,
    borderRadius: radios.pildora,
    backgroundColor: colores.borde,
  },
  puntoLleno: {
    backgroundColor: colores.tinta,
  },
  abajo: {
    gap: espacio.lg,
  },
  ayuda: {
    alignSelf: 'center',
    paddingVertical: espacio.sm,
  },
  textoAyuda: {
    fontFamily: fuentes.semi,
    fontSize: 16,
    color: colores.verde,
  },
});
