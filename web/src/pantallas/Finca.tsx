import { useState } from 'react'
import { avisar, intentar } from '../lib/avisos'
import { useDatos } from '../lib/datos'
import { guardarFinca, guardarLote } from '../lib/escritura'
import { quitarRegistro } from '../lib/registros'
import { leerNumero, mayuscula } from '../lib/reglas'
import { volver } from '../lib/ruta'
import type { Finca as FincaDatos } from '../lib/types'
import { Boton, BotonArchivar } from '../ui/Boton'
import { Campo, Opciones } from '../ui/Campos'
import { Pantalla } from '../ui/Pantalla'

export function Finca({ id }: { id: string }) {
  const { fincas, recargar } = useDatos()
  const finca = fincas.find((f) => f.id === id) ?? null
  if (!finca && id !== 'nueva') return <Pantalla titulo="Esa finca ya no está" atras="/fincas" />

  return (
    <Pantalla titulo={finca?.nombre ?? 'Nueva finca'} atras="/fincas">
      <Formulario finca={finca} />
      {finca && <Lotes finca={finca} />}
      {finca && (
        <BotonArchivar
          onConfirmar={() =>
            intentar(async () => {
              await quitarRegistro('fincas', finca)
              volver('/fincas')
              await recargar()
              avisar('Finca archivada')
            })
          }
        >
          Archivar finca
        </BotonArchivar>
      )}
    </Pantalla>
  )
}

function Formulario({ finca }: { finca: FincaDatos | null }) {
  const { cultivos, activar, recargar } = useDatos()
  const [nombre, setNombre] = useState(finca?.nombre ?? '')
  const [cultivo, setCultivo] = useState(
    finca ? finca.cultivo_id : (cultivos.find((c) => c.nombre === 'banano')?.id ?? null),
  )
  const [area, setArea] = useState(finca ? String(finca.area_declarada_tareas ?? '') : '')
  const tareas = leerNumero(area)

  const guardar = () =>
    intentar(async () => {
      const id = await guardarFinca(finca, { nombre, cultivoId: cultivo, areaTareas: tareas })
      await recargar()
      avisar('Finca guardada ✓')
      if (!finca) {
        activar(id)
        volver('/fincas')
      }
    })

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
        opciones={cultivos.map((c) => ({ id: c.id, nombre: mayuscula(c.nombre) }))}
        valor={cultivo}
        onElegir={setCultivo}
      />
      <Campo
        etiqueta="¿Cuántas tareas tiene?"
        valor={area}
        onChange={setArea}
        marcador="42"
        numero
        interpretado={
          area
            ? tareas
              ? `${tareas.toLocaleString('en-US')} tareas`
              : 'Revisa el número'
            : undefined
        }
      />
      <Boton onClick={guardar}>{finca ? 'Guardar cambios' : 'Guardar finca'}</Boton>
    </>
  )
}

function Lotes({ finca }: { finca: FincaDatos }) {
  const { de, recargar } = useDatos()
  const datos = de(finca.id)
  const [nombre, setNombre] = useState('')
  const [area, setArea] = useState('')

  const agregar = () =>
    intentar(async () => {
      const tareas = leerNumero(area)
      if (area && !tareas) throw new Error('Revisa las tareas del lote')
      await guardarLote(finca.id, datos, { nombre, areaTareas: tareas })
      await recargar()
      setNombre('')
      setArea('')
      avisar('Lote guardado ✓')
    })

  return (
    <>
      <h2>Lotes</h2>
      {datos.lotes.map((l) => (
        <article key={l.id} className="tarjeta fila lote">
          <div className="crece">
            <strong>{l.nombre}</strong>
            {l.area_declarada_tareas && (
              <span className="etiqueta">{l.area_declarada_tareas} tareas</span>
            )}
          </div>
          <BotonArchivar
            onConfirmar={() =>
              intentar(async () => {
                await quitarRegistro('lotes', l)
                await recargar()
              })
            }
          >
            Archivar
          </BotonArchivar>
        </article>
      ))}
      <Campo
        etiqueta="Nombre del lote nuevo"
        valor={nombre}
        onChange={setNombre}
        marcador="Lote Norte"
      />
      <Campo etiqueta="Tareas del lote (si las sabes)" valor={area} onChange={setArea} numero />
      <Boton variante="blanco" onClick={agregar}>
        + Agregar lote
      </Boton>
    </>
  )
}
