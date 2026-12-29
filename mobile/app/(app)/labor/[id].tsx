import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { SinFinca } from '@/components/SinFinca';
import {
  Boton,
  BotonArchivar,
  Campo,
  Chip,
  Opciones,
  Pantalla,
  SelectorFecha,
  SelectorFinca,
  Tarjeta,
  volver,
} from '@/components/ui';
import { LABOR_OTRO, laboresDe as catalogoDe } from '@/db/catalogos';
import type { Finca, Labor } from '@/db/tipos';
import { useDatos } from '@/hooks/useDatos';
import { avisar, intentar } from '@/lib/avisos';
import { archivar, guardarLabor } from '@/lib/escritura';
import { hoyRD, textoLabor } from '@/lib/reglas';
import { compartirPorWhatsApp } from '@/lib/soporte';
import { colores, espacio, textos } from '@/theme';

const TODA = 'toda';

export default function PantallaLabor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { base, fincas, finca: activa } = useDatos();
  const labor = base.tareas.find((l) => l.id === id && !l.deleted_at) ?? null;

  if (!labor && id !== 'nueva') {
    return <Pantalla titulo="Esa labor ya no está" atras conBarra={false} />;
  }
  const finca = labor ? fincas.find((f) => f.id === labor.finca_id) : activa;
  if (!finca) return <SinFinca titulo="Nueva labor" conBarra={false} />;
  return <Formulario labor={labor} finca={finca} />;
}

function Formulario({ labor, finca }: { labor: Labor | null; finca: Finca }) {
  const { lotesDe, laboresDe } = useDatos();
  const catalogo = catalogoDe(finca.cultivo_id);

  const [tipo, setTipo] = useState<string | null>(labor?.tipo_labor_id ?? null);
  const [otra, setOtra] = useState(labor?.tipo_labor_id === LABOR_OTRO ? labor.titulo : '');
  const [loteElegido, setLote] = useState(labor?.lote_id ?? TODA);
  const [fecha, setFecha] = useState(labor?.fecha_programada ?? hoyRD());
  const [quien, setQuien] = useState(labor?.asignado_a ?? '');
  const [repite, setRepite] = useState(!!labor?.recurrencia_dias);
  const [dias, setDias] = useState(String(labor?.recurrencia_dias ?? 14));
  const [notas, setNotas] = useState(labor?.descripcion ?? '');

  // Al cambiar de finca, o si el lote se archivó, el elegido deja de valer:
  // queda "Toda la finca".
  const lotes = lotesDe(finca.id);
  const lote = lotes.some((l) => l.id === loteElegido) ? loteElegido : TODA;
  const personas = [
    ...new Set(laboresDe(finca.id).flatMap((l) => (l.asignado_a ? [l.asignado_a] : []))),
  ].slice(-5);

  const guardar = (compartir: boolean) => {
    if (!tipo) return avisar('Elige qué labor es');
    const datos = {
      finca_id: finca.id,
      lote_id: lote === TODA ? null : lote,
      tipo_labor_id: tipo,
      titulo:
        tipo === LABOR_OTRO
          ? otra
          : (catalogo.find((c) => c.id === tipo)?.nombre ?? labor?.titulo ?? ''),
      recurrencia_dias: repite ? Number(dias) : null,
      descripcion: notas.trim() || null,
      fecha_programada: fecha,
      asignado_a: quien.trim() || null,
    };
    if (!intentar(() => guardarLabor(labor?.id ?? null, datos))) return;
    avisar('Labor guardada en este teléfono ✓');
    if (compartir) {
      compartirPorWhatsApp(
        textoLabor(datos as Labor, finca.nombre, lotes.find((l) => l.id === lote)?.nombre ?? null)
      );
    }
    volver();
  };

  return (
    <Pantalla
      titulo={labor ? 'Cambiar labor' : 'Nueva labor'}
      subtitulo={finca.nombre}
      atras
      conBarra={false}
    >
      {labor ? null : <SelectorFinca />}
      <Opciones
        pregunta="¿Qué hay que hacer?"
        opciones={catalogo}
        valor={tipo}
        onElegir={setTipo}
      />
      {tipo === LABOR_OTRO ? (
        <Campo etiqueta="¿Cuál labor?" valor={otra} onChange={setOtra} />
      ) : null}
      <Opciones
        pregunta="¿Dónde?"
        opciones={[{ id: TODA, nombre: 'Toda la finca' }, ...lotes]}
        valor={lote}
        onElegir={setLote}
      />
      <SelectorFecha pregunta="¿Cuándo?" valor={fecha} onCambiar={setFecha} />
      <Campo
        etiqueta="¿Quién la hace?"
        valor={quien}
        onChange={setQuien}
        marcador="Puedes dejarlo vacío"
      />
      {personas.length ? (
        <View style={estilos.personas}>
          {personas.map((p) => (
            <Chip key={p} seleccionado={p === quien} onPress={() => setQuien(p)}>
              {p}
            </Chip>
          ))}
        </View>
      ) : null}
      <Tarjeta estilo={estilos.repetir}>
        <View style={estilos.crece}>
          <Text style={estilos.etiqueta}>Repetir</Text>
          <Text style={textos.cuerpoFuerte}>{repite ? `Cada ${dias} días` : 'Una sola vez'}</Text>
        </View>
        <Switch
          accessibilityLabel="Repetir la labor"
          value={repite}
          onValueChange={setRepite}
          trackColor={{ true: colores.verde, false: colores.inactivoTenue }}
          thumbColor={colores.superficie}
          // Solo web: ahí el botón encendido tiene su propio color.
          {...{ activeThumbColor: colores.superficie }}
        />
      </Tarjeta>
      {repite ? (
        <Campo
          etiqueta="¿Cada cuántos días?"
          valor={dias}
          onChange={setDias}
          teclado="number-pad"
        />
      ) : null}
      <Campo etiqueta="Instrucciones" valor={notas} onChange={setNotas} multilinea />

      <Boton onPress={() => guardar(false)}>{labor ? 'Guardar cambios' : 'Guardar labor'}</Boton>
      <Boton variante="blanco" onPress={() => guardar(true)}>
        Guardar y enviar por WhatsApp
      </Boton>
      {labor ? (
        <BotonArchivar
          onConfirmar={() => {
            if (intentar(() => archivar('tareas', labor.id))) {
              avisar('Labor archivada');
              volver();
            }
          }}
        >
          Archivar labor
        </BotonArchivar>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  personas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  repetir: { flexDirection: 'row', alignItems: 'center', padding: espacio.md },
  crece: { flex: 1 },
  etiqueta: { ...textos.etiqueta, color: colores.textoSecundario },
});
