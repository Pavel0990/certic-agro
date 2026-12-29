import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SinFinca } from '@/components/SinFinca';
import { BotonFlotante, Chip, Pantalla, SelectorFinca, TarjetaLabor } from '@/components/ui';
import { pendientes, useDatos } from '@/hooks/useDatos';
import { cuantos } from '@/lib/reglas';
import { colores, textos } from '@/theme';

const FILTROS = ['Pendientes', 'Hechas', 'Todas'] as const;

export default function Agenda() {
  const { finca, laboresDe } = useDatos();
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]>('Pendientes');

  if (!finca) return <SinFinca titulo="Agenda" />;

  const todas = laboresDe(finca.id);
  const lista =
    filtro === 'Todas'
      ? todas
      : filtro === 'Pendientes'
        ? pendientes(todas)
        : todas.filter((l) => l.estado === 'hecha').reverse();

  return (
    <Pantalla
      titulo="Agenda"
      subtitulo={`${finca.nombre} · ${cuantos(pendientes(todas).length, 'pendiente')}`}
      flotante={
        <BotonFlotante
          onPress={() => router.push({ pathname: '/labor/[id]', params: { id: 'nueva' } })}
        >
          + Nueva labor
        </BotonFlotante>
      }
    >
      <SelectorFinca />
      <View style={estilos.filtros}>
        {FILTROS.map((f) => (
          <Chip key={f} seleccionado={f === filtro} onPress={() => setFiltro(f)}>
            {f}
          </Chip>
        ))}
      </View>
      {lista.length ? (
        lista.map((l) => <TarjetaLabor key={l.id} labor={l} />)
      ) : (
        <Text style={estilos.vacio}>
          {filtro === 'Hechas' ? 'Todavía no hay labores hechas.' : 'No hay labores pendientes.'}
        </Text>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  filtros: { flexDirection: 'row', gap: 6 },
  vacio: { ...textos.cuerpo, color: colores.textoSecundario },
});
