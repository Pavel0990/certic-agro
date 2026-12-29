import { avisar, intentar } from '../lib/avisos'
import { abrirWhatsApp } from '../lib/compartir'
import { useDatos } from '../lib/datos'
import { hoyRD } from '../lib/fechas'
import { fechaCorta } from '../lib/reglas'
import { ir } from '../lib/ruta'
import { completarTarea, reabrirTarea, type Tarea } from '../lib/tareas'
import { textoLabor } from '../lib/textoLabor'
import { Icono } from './Icono'
import { EstadoGuardado } from './Pantalla'

export function TarjetaLabor({ labor: t, compacta = false }: { labor: Tarea; compacta?: boolean }) {
  const { fincas, de, recargar } = useDatos()
  const datos = de(t.finca_id)
  const hecha = t.estado === 'hecha'
  const atrasada = !hecha && t.fecha_programada < hoyRD()
  const lote = datos.lotes.find((l) => l.id === t.lote_id)?.nombre ?? null

  const alternar = () =>
    intentar(async () => {
      if (hecha) {
        await reabrirTarea(t, datos.tareas)
        avisar('Marcada como pendiente')
      } else {
        const siguiente = await completarTarea(t)
        avisar(
          siguiente
            ? `Hecha ✓ · la próxima queda para el ${fechaCorta(siguiente)}`
            : 'Labor hecha ✓',
        )
      }
      await recargar()
    })

  return (
    <article className={hecha ? 'tarjeta labor hecha' : 'tarjeta labor'}>
      <div className="fila">
        <button
          type="button"
          role="checkbox"
          aria-checked={hecha}
          aria-label={`${hecha ? 'Marcar pendiente' : 'Marcar hecha'}: ${t.titulo}`}
          className="circulo"
          onClick={() => void alternar()}
        >
          {hecha && <Icono nombre="check" tamano={18} />}
        </button>
        <button type="button" className="abrir" onClick={() => ir(`/labor/${t.id}`)}>
          <strong>
            {t.titulo} · {lote ?? 'Toda la finca'}
          </strong>
          <span className={atrasada ? 'etiqueta atencion' : 'etiqueta'}>
            {atrasada && 'Atrasada · '}
            {fechaCorta(t.fecha_programada)} · {t.asignado_a ?? 'Sin asignar'}
            {t.recurrencia_dias ? ` · cada ${t.recurrencia_dias} días` : ''}
          </span>
        </button>
      </div>
      {!compacta && (
        <div className="fila entre">
          <EstadoGuardado />
          <button
            type="button"
            className="chip verde"
            onClick={() =>
              void abrirWhatsApp(() =>
                textoLabor(t, fincas.find((f) => f.id === t.finca_id)?.nombre, lote),
              )
            }
          >
            WhatsApp
          </button>
        </div>
      )}
    </article>
  )
}
