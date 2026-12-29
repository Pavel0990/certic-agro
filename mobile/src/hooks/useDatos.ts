import { useEstado } from '@/db/base';
import type { Labor } from '@/db/tipos';

const vivo = (x: { deleted_at: string | null }) => !x.deleted_at;

/** Datos del productor que entró, sin lo archivado. */
export function useDatos() {
  const { usuario, base } = useEstado();
  const fincas = base.fincas.filter(vivo);
  const finca = fincas.find((f) => f.id === base.finca_activa_id) ?? fincas[0] ?? null;

  return {
    usuario,
    base,
    fincas,
    /** Finca activa: donde se registra todo (D19). */
    finca,
    lotesDe: (fincaId: string) => base.lotes.filter((l) => vivo(l) && l.finca_id === fincaId),
    /** También encuentra lotes archivados: el historial conserva su nombre. */
    nombreLote: (id: string | null) => base.lotes.find((l) => l.id === id)?.nombre ?? null,
    laboresDe: (fincaId: string) =>
      base.tareas
        .filter((l) => vivo(l) && l.finca_id === fincaId)
        .sort((a, b) => a.fecha_programada.localeCompare(b.fecha_programada)),
  };
}

export const pendientes = (labores: Labor[]) => labores.filter((l) => l.estado === 'pendiente');
