import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Boton, BotonArchivar, Campo, Opciones, Pantalla, Tarjeta, volver } from '@/components/ui';
import { CULTIVOS } from '@/db/catalogos';
import type { Finca, Lote } from '@/db/tipos';
import { useDatos } from '@/hooks/useDatos';
import { avisar, intentar } from '@/lib/avisos';
import { archivar, archivarFinca, guardarFinca, guardarLote } from '@/lib/escritura';
import { leerNumero } from '@/lib/reglas';
import { colores, espacio, textos } from '@/theme';

export default function PantallaFinca() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { fincas, lotesDe } = useDatos();
  const finca = fincas.find((f) => f.id === id) ?? null;

  if (!finca && id !== 'nueva') {
    return <Pantalla titulo="Esa finca ya no está" atras conBarra={false} />;
  }
  return (
    <Pantalla titulo={finca ? finca.nombre : 'Nueva finca'} atras conBarra={false}>
      <FormularioFinca key={id} finca={finca} />
      {finca ? <Lotes fincaId={finca.id} lotes={lotesDe(finca.id)} /> : null}
      {finca ? (
        <BotonArchivar
          onConfirmar={() => {
            if (intentar(() => archivarFinca(finca.id))) {
              avisar('Finca archivada');
              volver();
            }
          }}
        >
          Archivar finca
        </BotonArchivar>
      ) : null}
    </Pantalla>
  );
}

function FormularioFinca({ finca }: { finca: Finca | null }) {
  const [nombre, setNombre] = useState(finca?.nombre ?? '');
  const [cultivo, setCultivo] = useState(finca?.cultivo_id ?? 'banano');
  const [area, setArea] = useState(finca ? String(finca.area_declarada_tareas) : '');
  const tareas = leerNumero(area);

  const guardar = () => {
    const bien = intentar(() =>
      guardarFinca(finca?.id ?? null, {
        nombre,
        cultivo_id: cultivo,
        area_declarada_tareas: tareas ?? 0,
      })
    );
    if (!bien) return;
    avisar('Finca guardada en este teléfono ✓');
    if (!finca) volver();
  };

  return (
    <>
      <Campo
        etiqueta="¿Cómo se llama la finca?"
        valor={nombre}
        onChange={setNombre}
        marcador="La Esperanza"
      />
      <Opciones
        pregunta="¿Qué siembras?"
        opciones={CULTIVOS}
        valor={cultivo}
        onElegir={setCultivo}
      />
      <Campo
        etiqueta="¿Cuántas tareas tiene?"
        valor={area}
        onChange={setArea}
        marcador="42"
        teclado="decimal-pad"
        interpretado={
          area
            ? tareas
              ? `${tareas.toLocaleString('en-US')} tareas`
              : 'Revisa el número'
            : undefined
        }
      />
      <Boton onPress={guardar}>{finca ? 'Guardar cambios' : 'Guardar finca'}</Boton>
    </>
  );
}

function Lotes({ fincaId, lotes }: { fincaId: string; lotes: Lote[] }) {
  const [nombre, setNombre] = useState('');
  const [area, setArea] = useState('');
  const tareas = leerNumero(area);

  const agregar = () => {
    if (area && !tareas) return avisar('Revisa las tareas del lote');
    const bien = intentar(() =>
      guardarLote(null, { finca_id: fincaId, nombre, area_declarada_tareas: tareas })
    );
    if (!bien) return;
    setNombre('');
    setArea('');
    avisar('Lote guardado en este teléfono ✓');
  };

  return (
    <>
      <Text style={textos.seccion}>Lotes</Text>
      {lotes.map((l) => (
        <Tarjeta key={l.id} estilo={estilos.lote}>
          <View style={estilos.crece}>
            <Text style={textos.cuerpoFuerte}>{l.nombre}</Text>
            {l.area_declarada_tareas ? (
              <Text style={estilos.detalle}>{l.area_declarada_tareas} tareas</Text>
            ) : null}
          </View>
          <BotonArchivar onConfirmar={() => intentar(() => archivar('lotes', l.id))}>
            Archivar
          </BotonArchivar>
        </Tarjeta>
      ))}
      <Campo
        etiqueta="Nombre del lote nuevo"
        valor={nombre}
        onChange={setNombre}
        marcador="Lote Norte"
      />
      <Campo
        etiqueta="Tareas del lote (si las sabes)"
        valor={area}
        onChange={setArea}
        teclado="decimal-pad"
      />
      <Boton variante="blanco" onPress={agregar}>
        + Agregar lote
      </Boton>
    </>
  );
}

const estilos = StyleSheet.create({
  lote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
    paddingVertical: espacio.sm,
  },
  crece: { flex: 1 },
  detalle: { ...textos.etiqueta, color: colores.textoSecundario },
});
