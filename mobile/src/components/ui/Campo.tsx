import { StyleSheet, Text, TextInput, View } from 'react-native';

import { colores, espacio, radios, textos } from '@/theme';

type Props = {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  marcador?: string;
  teclado?: 'default' | 'number-pad' | 'decimal-pad' | 'phone-pad';
  /**
   * Valor ya interpretado por la app ("RD$ 1,500.00 · 60 cajas"). Se muestra
   * debajo para que el productor confirme antes de guardar y no se equivoque
   * con puntos y comas (RF-FZA-09, D16).
   */
  interpretado?: string;
  multilinea?: boolean;
};

export function Campo({
  etiqueta,
  valor,
  onChange,
  marcador,
  teclado = 'default',
  interpretado,
  multilinea = false,
}: Props) {
  return (
    <View style={base.grupo}>
      <Text style={base.etiqueta}>{etiqueta}</Text>
      <TextInput
        accessibilityLabel={etiqueta}
        value={valor}
        onChangeText={onChange}
        placeholder={marcador}
        placeholderTextColor={colores.inactivo}
        keyboardType={teclado}
        multiline={multilinea}
        style={base.entrada}
      />
      {interpretado ? <Text style={base.interpretado}>{interpretado}</Text> : null}
    </View>
  );
}

const base = StyleSheet.create({
  grupo: {
    gap: 6,
  },
  etiqueta: {
    ...textos.etiqueta,
    color: colores.textoSecundario,
  },
  entrada: {
    ...textos.cuerpo,
    color: colores.tinta,
    backgroundColor: colores.superficie,
    borderRadius: radios.interno,
    paddingHorizontal: espacio.md,
    paddingVertical: espacio.md,
    minHeight: 56,
  },
  interpretado: {
    ...textos.etiqueta,
    color: colores.verde,
  },
});
