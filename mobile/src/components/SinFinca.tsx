import { router } from 'expo-router';

import { Boton, Pantalla } from '@/components/ui';

/** Sin finca no hay dónde registrar: lleva directo a crearla. */
export function SinFinca({ titulo, conBarra = true }: { titulo: string; conBarra?: boolean }) {
  return (
    <Pantalla
      titulo={titulo}
      subtitulo="Primero hace falta una finca"
      conBarra={conBarra}
      atras={!conBarra}
    >
      <Boton onPress={() => router.push({ pathname: '/finca/[id]', params: { id: 'nueva' } })}>
        Crear mi primera finca
      </Boton>
    </Pantalla>
  );
}
