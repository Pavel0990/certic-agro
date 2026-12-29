import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Boton, BotonFlotante, Chip, EstadoGuardado, Pantalla, Tarjeta } from '@/components/ui';
import { nombreCultivo } from '@/db/catalogos';
import { pendientes, useDatos } from '@/hooks/useDatos';
import { intentar } from '@/lib/avisos';
import { activarFinca } from '@/lib/escritura';
import { cuantos } from '@/lib/reglas';
import { colores, espacio, textos } from '@/theme';

const abrir = (id: string) => router.push({ pathname: '/finca/[id]', params: { id } });

export default function Fincas() {
  const { fincas, finca, lotesDe, laboresDe } = useDatos();

  return (
    <Pantalla
      titulo="Fincas"
      subtitulo="Lo que registres va a la finca activa"
      flotante={<BotonFlotante onPress={() => abrir('nueva')}>+ Nueva finca</BotonFlotante>}
    >
      {fincas.length === 0 ? <Text style={estilos.detalle}>Todavía no tienes fincas.</Text> : null}
      {fincas.map((f) => {
        const activa = f.id === finca?.id;
        return (
          <Tarjeta key={f.id} estilo={estilos.tarjeta}>
            <View style={estilos.fila}>
              <Text style={[textos.seccion, estilos.crece]}>{f.nombre}</Text>
              <Chip
                enTarjeta
                seleccionado={activa}
                onPress={() => intentar(() => activarFinca(f.id))}
              >
                {activa ? 'Activa' : 'Usar esta'}
              </Chip>
            </View>
            <Text style={estilos.detalle}>
              {nombreCultivo(f.cultivo_id)} · {f.area_declarada_tareas.toLocaleString('en-US')}{' '}
              tareas · {cuantos(lotesDe(f.id).length, 'lote')} ·{' '}
              {cuantos(pendientes(laboresDe(f.id)).length, 'pendiente')}
            </Text>
            <EstadoGuardado estado="telefono" />
            <Boton variante="blanco" estilo={estilos.boton} onPress={() => abrir(f.id)}>
              Ver lotes y cambiar datos
            </Boton>
          </Tarjeta>
        );
      })}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { gap: espacio.sm },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  crece: { flex: 1 },
  detalle: { ...textos.cuerpo, color: colores.textoSecundario },
  boton: { backgroundColor: colores.fondo },
});
