import { Boton, BotonArchivar, volver } from '@/components/ui';
import { avisar, intentar } from '@/lib/avisos';
import { archivar } from '@/lib/escritura';

type Props = {
  texto: string;
  onGuardar: () => void;
  tabla: 'costos' | 'cosechas' | 'ventas';
  /** null cuando el registro es nuevo. */
  id: string | null;
};

/** Botones del pie, iguales en los tres formularios. */
export function Acciones({ texto, onGuardar, tabla, id }: Props) {
  return (
    <>
      <Boton
        onPress={() => {
          if (!intentar(onGuardar)) return;
          avisar(`Guardado en este teléfono ✓ · ${texto}`);
          volver();
        }}
      >
        {`Guardar · ${texto}`}
      </Boton>
      {id ? (
        <BotonArchivar
          onConfirmar={() => {
            if (intentar(() => archivar(tabla, id))) {
              avisar('Archivado');
              volver();
            }
          }}
        >
          Archivar
        </BotonArchivar>
      ) : null}
    </>
  );
}

/** Lo que la app entendió del número escrito (RF-FZA-09). */
export function interpretar(texto: string, n: number | null, mostrar: (n: number) => string) {
  if (!texto) return undefined;
  return n === null ? 'Revisa el número. Usa punto para los centavos: 1500.50' : mostrar(n);
}
