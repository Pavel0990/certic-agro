import { useState } from 'react'
import { avisar, intentar } from '../lib/avisos'
import { useDatos } from '../lib/datos'
import {
  CATEGORIAS,
  TIPOS,
  UNIDADES,
  crearPublicacion,
  type OperacionMercado,
  type TipoMercado,
} from '../lib/mercado'
import { dinero, leerNumero, mayuscula } from '../lib/reglas'
import { ir } from '../lib/ruta'
import { Boton } from '../ui/Boton'
import { Campo, Opciones } from '../ui/Campos'
import { Pantalla } from '../ui/Pantalla'
import { interpretar } from './movimientos'

const OPERACIONES = [
  { id: 'venta', nombre: 'Venta' },
  { id: 'alquiler', nombre: 'Alquiler' },
] as const
const comoOpciones = (xs: string[]) => xs.map((x) => ({ id: x, nombre: mayuscula(x) }))

export function Publicar() {
  const { perfil } = useDatos()
  const [tipo, setTipo] = useState<TipoMercado>('producto')
  const [operacion, setOperacion] = useState<OperacionMercado>('venta')
  const [titulo, setTitulo] = useState('')
  const [categoria, setCategoria] = useState<string | null>(null)
  const [precio, setPrecio] = useState('')
  const [unidad, setUnidad] = useState<string | null>(null)
  const [cantidad, setCantidad] = useState('')
  const [provincia, setProvincia] = useState(perfil.provincia ?? '')
  const [municipio, setMunicipio] = useState(perfil.municipio ?? '')
  const [whatsapp, setWhatsapp] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const esFinca = tipo === 'finca'
  const p = leerNumero(precio)
  const n = leerNumero(cantidad)

  const publicar = () =>
    intentar(async () => {
      if (precio && p === null) throw new Error('Revisa el precio')
      if (!esFinca && cantidad && n === null) throw new Error('Revisa la cantidad')
      await crearPublicacion({
        tipo,
        operacion: esFinca ? operacion : 'venta',
        titulo,
        categoria: categoria ?? undefined,
        precio: p,
        unidad: esFinca ? undefined : (unidad ?? undefined),
        cantidadDisponible: esFinca ? null : n,
        provincia,
        municipio,
        contactoNombre: perfil.nombre,
        contactoWhatsapp: whatsapp,
        descripcion,
      })
      ir('/mis-cosas')
      avisar('Publicado ✓ Ya se ve en el Mercado')
    })

  return (
    <Pantalla titulo="Publicar" subtitulo="Lo verán los demás usuarios" atras="/mercado">
      <Opciones
        pregunta="¿Qué ofreces?"
        opciones={TIPOS.map((t) => ({ id: t.id, nombre: t.etiqueta }))}
        valor={tipo}
        onElegir={(t) => {
          setTipo(t)
          setCategoria(null)
        }}
      />
      {esFinca && (
        <Opciones
          pregunta="¿Venta o alquiler?"
          opciones={OPERACIONES}
          valor={operacion}
          onElegir={setOperacion}
        />
      )}
      <Campo
        etiqueta="Título"
        valor={titulo}
        onChange={setTitulo}
        marcador={esFinca ? 'Finca bananera de 50 tareas' : 'Abono orgánico, saco de 100 lb'}
      />
      <Opciones
        pregunta="Categoría"
        opciones={comoOpciones(CATEGORIAS[tipo])}
        valor={categoria}
        onElegir={setCategoria}
      />
      <Campo
        etiqueta="Precio (vacío = a convenir)"
        valor={precio}
        onChange={setPrecio}
        marcador="1,200"
        numero
        interpretado={interpretar(precio, p, dinero)}
      />
      {!esFinca && (
        <>
          <Opciones
            pregunta="Se vende por"
            opciones={comoOpciones(UNIDADES)}
            valor={unidad}
            onElegir={setUnidad}
          />
          <Campo
            etiqueta="¿Cuánto tienes disponible?"
            valor={cantidad}
            onChange={setCantidad}
            marcador="Puedes dejarlo vacío"
            numero
            interpretado={interpretar(cantidad, n, (x) => x.toLocaleString('en-US'))}
          />
        </>
      )}
      <Campo
        etiqueta="Provincia"
        valor={provincia}
        onChange={setProvincia}
        marcador="Valverde"
      />
      <Campo etiqueta="Municipio" valor={municipio} onChange={setMunicipio} marcador="Mao" />
      <Campo
        etiqueta="WhatsApp de contacto (será público)"
        valor={whatsapp}
        onChange={setWhatsapp}
        marcador="Puedes dejarlo vacío"
        tipo="tel"
      />
      <Campo etiqueta="Descripción" valor={descripcion} onChange={setDescripcion} multilinea />
      <Boton onClick={publicar}>Publicar</Boton>
    </Pantalla>
  )
}
