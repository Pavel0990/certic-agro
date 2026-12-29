// Avisos que suben desde abajo. Uno a la vez; los pinta app/_layout.tsx.
import { useSyncExternalStore } from 'react';

let actual: { id: number; mensaje: string } | null = null;
const oyentes = new Set<() => void>();

function poner(v: typeof actual) {
  actual = v;
  oyentes.forEach((f) => f());
}

export const avisar = (mensaje: string) => poner({ id: (actual?.id ?? 0) + 1, mensaje });
export const cerrarAviso = () => poner(null);

export function useAviso() {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => void oyentes.delete(f);
    },
    () => actual,
    () => actual
  );
}

/** Corre una acción; si falla, avisa el motivo. Devuelve si salió bien. */
export function intentar(accion: () => void) {
  try {
    accion();
    return true;
  } catch (e) {
    avisar(e instanceof Error ? e.message : 'No se pudo guardar. Prueba otra vez.');
    return false;
  }
}
