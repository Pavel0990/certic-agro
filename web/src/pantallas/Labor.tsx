import { useState } from 'react'
import { avisar, intentar } from '../lib/avisos'
import { abrirWhatsApp } from '../lib/compartir'
import { laboresPara, useDatos } from '../lib/datos'
import { guardarLabor } from '../lib/escritura'
import { hoyRD } from '../lib/fechas'
import { quitarRegistro } from '../lib/registros'
import { mayuscula } from '../lib/reglas'
import { volver } from '../lib/ruta'
import { listarTareas, type Tarea } from '../lib/tareas'
import { textoLabor } from '../lib/textoLabor'
import type { Finca } from '../lib/types'
import { Boton, BotonArchivar } from '../ui/Boton'
import { Campo, Chip, Opciones, SelectorFecha } from '../ui/Campos'
import { Pantalla, SelectorFinca, SinFinca } from '../ui/Pantalla'

const TODA = 'toda'

export function Labor({ id }: { id: string }) {
  const { fincas, finca: activa, de } = useDatos()
  const labor = fincas.flatMap((f) => de(f.id).tareas).find((t) => t.id === id) ?? null
  if (!labor && id !== 'nueva') return <Pantalla titulo="Esa labor ya no está" atras="/agenda" />
  const finca = labor ? fincas.find((f) => f.id === labor.finca_id) : activa
  if (!finca) return <SinFinca titulo="Nueva labor" atras="/agenda" />
  return <Formulario labor={labor} finca={finca} />
}

function Formulario({ labor, finca }: { labor: Tarea | null; finca: Finca }) {
  const { de, tipos, recargar } = useDatos()
  const datos = de(finca.id)
  const catalogo = laboresPara(tipos, finca)
  // Una labor vieja puede usar un tipo que ya no está en la lista de este cultivo.
  const suyo = tipos.find((t) => t.id === labor?.tipo_labor_id)
  const opciones = suyo && !catalogo.includes(suyo) ? [suyo, ...catalogo] : catalogo

  const [tipoElegido, setTipo] = useState(labor?.tipo_labor_id ?? null)
  const [otra, setOtra] = useState(labor?.titulo ?? '')
  const [loteElegido, setLote] = useState(labor?.lote_id ?? TODA)
  const [fecha, setFecha] = useState(labor?.fecha_programada ?? hoyRD())
  const [quien, setQuien] = useState(labor?.asignado_a ?? '')
  const [repite, setRepite] = useState(!!labor?.recurrencia_dias)
  const [dias, setDias] = useState(String(labor?.recurrencia_dias ?? 14))
  const [notas, setNotas] = useState(labor?.descripcion ?? '')

  // Al cambiar de finca, lo elegido que no sea de ella deja de valer.
  const tipo = opciones.find((t) => t.id === tipoElegido)
  const lote = datos.lotes.find((l) => l.id === loteElegido)
  const personas = [...new Set(datos.tareas.flatMap((t) => t.asignado_a ?? []))].slice(-5)

  async function guardar(): Promise<string | null> {
    let id: string | null = null
    await intentar(async () => {
      id = await guardarLabor(labor, finca.id, datos, {
        tipoLaborId: tipo?.id ?? null,
        titulo:
          tipo?.nombre === 'otro'
            ? otra
            : // Se respeta un título propio mientras no cambie el tipo.
              labor && labor.tipo_labor_id === tipo?.id
              ? labor.titulo
              : mayuscula(tipo?.nombre ?? ''),
        loteId: lote?.id ?? null,
        fecha,
        asignadoA: quien,
        recurrenciaDias: repite ? Number(dias) : null,
        descripcion: notas,
      })
      await recargar()
      avisar('Labor guardada ✓')
      volver('/agenda')
    })
    return id
  }

  const guardarYEnviar = () =>
    abrirWhatsApp(async () => {
      const id = await guardar()
      if (!id) return null
      const guardada = (await listarTareas(finca.id)).find((t) => t.id === id)
      return guardada ? textoLabor(guardada, finca.nombre, lote?.nombre) : null
    })

  return (
    <Pantalla
      titulo={labor ? 'Cambiar labor' : 'Nueva labor'}
      subtitulo={finca.nombre}
      atras="/agenda"
    >
      {!labor && <SelectorFinca />}
      <Opciones
        pregunta="¿Qué hay que hacer?"
        opciones={opciones.map((t) => ({
          id: t.id,
          nombre: t.nombre === 'otro' ? 'Otra' : mayuscula(t.nombre),
        }))}
        valor={tipo?.id ?? null}
        onElegir={setTipo}
      />
      {tipo?.nombre === 'otro' && (
        <Campo etiqueta="¿Cuál labor?" valor={otra} onChange={setOtra} />
      )}
      <Opciones
        pregunta="¿Dónde?"
        opciones={[{ id: TODA, nombre: 'Toda la finca' }, ...datos.lotes]}
        valor={lote?.id ?? TODA}
        onElegir={setLote}
      />
      <SelectorFecha valor={fecha} onCambiar={setFecha} />
      <Campo
        etiqueta="¿Quién la hace?"
        valor={quien}
        onChange={setQuien}
        marcador="Puedes dejarlo vacío"
      />
      {personas.length > 0 && (
        <div className="chips">
          {personas.map((p) => (
            <Chip key={p} activo={p === quien} onClick={() => setQuien(p)}>
              {p}
            </Chip>
          ))}
        </div>
      )}
      <label className="tarjeta fila repetir">
        <span className="crece">
          <span className="etiqueta">Repetir</span>
          <strong>{repite ? `Cada ${dias || '…'} días` : 'Una sola vez'}</strong>
        </span>
        <input
          type="checkbox"
          role="switch"
          className="interruptor"
          aria-label="Repetir la labor"
          checked={repite}
          onChange={(e) => setRepite(e.target.checked)}
        />
      </label>
      {repite && (
        <Campo etiqueta="¿Cada cuántos días?" valor={dias} onChange={setDias} numero />
      )}
      <Campo etiqueta="Instrucciones" valor={notas} onChange={setNotas} multilinea />

      <Boton onClick={guardar}>{labor ? 'Guardar cambios' : 'Guardar labor'}</Boton>
      <Boton variante="blanco" onClick={guardarYEnviar}>
        Guardar y enviar por WhatsApp
      </Boton>
      {labor && (
        <BotonArchivar
          onConfirmar={() =>
            intentar(async () => {
              await quitarRegistro('tareas', { id: labor.id })
              volver('/agenda')
              await recargar()
              avisar('Labor archivada')
            })
          }
        >
          Archivar labor
        </BotonArchivar>
      )}
    </Pantalla>
  )
}
