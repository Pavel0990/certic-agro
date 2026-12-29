import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Boton, Pantalla, SelectorFinca, Tarjeta, TarjetaLabor } from '@/components/ui';
import { pendientes, useDatos } from '@/hooks/useDatos';
import { dinero, fechaCorta, hoyRD, lunesDe, resumenSemana } from '@/lib/reglas';
import { colores, espacio, radios, textos } from '@/theme';

const nuevaLabor = () => router.push({ pathname: '/labor/[id]', params: { id: 'nueva' } });

export default function Inicio() {
  const { usuario, base, finca, laboresDe } = useDatos();
  const hoy = hoyRD();
  const saludo = `Hola, ${usuario?.nombre.split(' ')[0] ?? ''}`;

  if (!finca) {
    return (
      <Pantalla titulo={saludo} subtitulo={fechaCorta(hoy)}>
        <Text style={estilos.texto}>
          Empieza por tu finca. Después podrás anotar labores, gastos, cosechas y ventas.
        </Text>
        <Boton onPress={() => router.push({ pathname: '/finca/[id]', params: { id: 'nueva' } })}>
          Crear mi primera finca
        </Boton>
      </Pantalla>
    );
  }

  const r = resumenSemana(base, finca.id, lunesDe(hoy));
  const proximas = pendientes(laboresDe(finca.id)).slice(0, 3);

  return (
    <Pantalla titulo={saludo} subtitulo={fechaCorta(hoy)}>
      <SelectorFinca />
      <View style={estilos.negra}>
        <View style={estilos.fila}>
          <View style={estilos.crece}>
            <Text style={estilos.etiqueta}>Finca activa</Text>
            <Text style={estilos.finca}>{finca.nombre}</Text>
          </View>
          <Text style={estilos.area}>
            {finca.area_declarada_tareas.toLocaleString('en-US')} tareas
          </Text>
        </View>
        <View style={estilos.fila}>
          <View style={estilos.crece}>
            <Text style={estilos.etiqueta}>Vendido esta semana</Text>
            <Text style={estilos.cifra}>{dinero(r.vendido)}</Text>
          </View>
          <View style={estilos.crece}>
            <Text style={estilos.etiqueta}>Por cobrar en total</Text>
            <Text style={[estilos.cifra, estilos.lima]}>
              {dinero(r.porCobrar + r.porCobrarOtras)}
            </Text>
          </View>
        </View>
      </View>

      <View style={estilos.fila}>
        <View style={estilos.crece}>
          <Boton variante="lima" onPress={nuevaLabor}>
            + Labor
          </Boton>
        </View>
        <View style={estilos.crece}>
          <Boton
            variante="blanco"
            estilo={estilos.alto}
            onPress={() => router.push({ pathname: '/movimiento/[id]', params: { id: 'nuevo' } })}
          >
            + Gasto o venta
          </Boton>
        </View>
      </View>

      <View style={estilos.fila}>
        <Text style={[textos.seccion, estilos.crece]}>Próximas labores</Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => router.navigate('/agenda')}
        >
          <Text style={textos.botonMenor}>Ver agenda</Text>
        </Pressable>
      </View>
      {proximas.length ? (
        proximas.map((l) => <TarjetaLabor key={l.id} labor={l} compacta />)
      ) : (
        <Tarjeta estilo={estilos.alDia}>
          <Text style={estilos.textoAlDia}>Todo al día. Nada pendiente.</Text>
        </Tarjeta>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  texto: { ...textos.cuerpo, color: colores.textoSecundario, lineHeight: 23 },
  negra: {
    backgroundColor: colores.tinta,
    borderRadius: radios.modal,
    padding: espacio.lg,
    gap: espacio.md,
  },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  crece: { flex: 1 },
  etiqueta: { ...textos.etiqueta, color: colores.inactivo },
  finca: { ...textos.seccion, color: colores.sobreTinta },
  area: {
    ...textos.etiqueta,
    color: colores.tinta,
    backgroundColor: colores.lima,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radios.pildora,
    overflow: 'hidden',
  },
  cifra: { ...textos.seccion, color: colores.sobreTinta },
  lima: { color: colores.lima },
  alto: { height: 56 },
  alDia: { backgroundColor: colores.verdeFondo },
  textoAlDia: { ...textos.cuerpoFuerte, color: colores.verde },
});
