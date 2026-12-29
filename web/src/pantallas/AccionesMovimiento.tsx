import { avisar, intentar } from '../lib/avisos'
import { useDatos } from '../lib/datos'
import { volver } from '../lib/ruta'
import { Boton, BotonArchivar } from '../ui/Boton'

/** Botones del pie, iguales en los tres formularios. */
export function AccionesMovimiento({
  texto,
  onGuardar,
  onArchivar,
}: {
  texto: string
  onGuardar: () => Promise<void>
  /** Solo cuando el registro ya existe. */
  onArchivar?: () => Promise<void>
}) {
  const { recargar } = useDatos()
  const hacer = (accion: () => Promise<void>, mensaje: string) =>
    intentar(async () => {
      await accion()
      volver('/finanzas')
      await recargar()
      avisar(mensaje)
    })

  return (
    <>
      <Boton onClick={() => hacer(onGuardar, `Guardado ✓ · ${texto}`)}>Guardar · {texto}</Boton>
      {onArchivar && (
        <BotonArchivar onConfirmar={() => hacer(onArchivar, 'Archivado')}>Archivar</BotonArchivar>
      )}
    </>
  )
}
