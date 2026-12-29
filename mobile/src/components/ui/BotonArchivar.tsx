import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { alturas, colores, radios, textos } from '@/theme';

type Props = { children: string; onConfirmar: () => void };

/** Pide un segundo toque antes de archivar, porque no se puede deshacer. */
export function BotonArchivar({ children, onConfirmar }: Props) {
  const [seguro, setSeguro] = useState(false);

  useEffect(() => {
    if (!seguro) return;
    const t = setTimeout(() => setSeguro(false), 4000);
    return () => clearTimeout(t);
  }, [seguro]);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        setSeguro(!seguro);
        if (seguro) onConfirmar();
      }}
      style={[base.boton, seguro && base.seguro]}
    >
      <Text style={base.texto}>{seguro ? 'Toca otra vez para confirmar' : children}</Text>
    </Pressable>
  );
}

const base = StyleSheet.create({
  boton: {
    height: alturas.botonMenor,
    borderRadius: radios.pildora,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seguro: { backgroundColor: colores.alertaFondo },
  texto: { ...textos.botonMenor, color: colores.alerta },
});
