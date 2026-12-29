import { ScrollView, StyleSheet } from 'react-native';

import { useDatos } from '@/hooks/useDatos';
import { intentar } from '@/lib/avisos';
import { activarFinca } from '@/lib/escritura';

import { Chip } from './Chip';

/** Cambia la finca activa. Con una sola finca no hay nada que elegir (D19). */
export function SelectorFinca() {
  const { fincas, finca } = useDatos();
  if (fincas.length < 2) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={base.tira}
      contentContainerStyle={base.fila}
    >
      {fincas.map((f) => (
        <Chip
          key={f.id}
          seleccionado={f.id === finca?.id}
          onPress={() => intentar(() => activarFinca(f.id))}
        >
          {f.nombre}
        </Chip>
      ))}
    </ScrollView>
  );
}

const base = StyleSheet.create({
  tira: { flexGrow: 0 },
  fila: { gap: 6 },
});
