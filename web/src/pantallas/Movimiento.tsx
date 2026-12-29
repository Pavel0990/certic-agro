import { useState } from 'react'
import { useDatos } from '../lib/datos'
import { Opciones } from '../ui/Campos'
import { Pantalla, SelectorFinca, SinFinca } from '../ui/Pantalla'
import { FormularioCosecha } from './FormularioCosecha'
import { FormularioGasto } from './FormularioGasto'
import { FormularioVenta } from './FormularioVenta'

const TIPOS = [
  { id: 'gasto', nombre: 'Gasto' },
  { id: 'cosecha', nombre: 'Cosecha' },
  { id: 'venta', nombre: 'Venta' },
] as const
type Tipo = (typeof TIPOS)[number]['id']

export function Movimiento({ tipo: inicial, id }: { tipo: string; id: string }) {
  const { fincas, finca: activa, de } = useDatos()
  const [tipo, setTipo] = useState<Tipo>(TIPOS.find((t) => t.id === inicial)?.id ?? 'gasto')
  const buscar = <T extends { id: string }>(filas: (fincaId: string) => T[]) =>
    fincas.flatMap((f) => filas(f.id)).find((x) => x.id === id) ?? null

  const costo = tipo === 'gasto' ? buscar((f) => de(f).costos) : null
  const cosecha = tipo === 'cosecha' ? buscar((f) => de(f).cosechas) : null
  const venta = tipo === 'venta' ? buscar((f) => de(f).ventas) : null
  const fila = costo ?? cosecha ?? venta
  const esNuevo = id === 'nuevo'

  if (!esNuevo && !fila) return <Pantalla titulo="Ese registro ya no está" atras="/finanzas" />
  const finca = fila ? fincas.find((f) => f.id === fila.finca_id) : activa
  if (!finca) return <SinFinca titulo="Registrar" atras="/finanzas" />

  return (
    <Pantalla
      titulo={esNuevo ? 'Registrar' : `Cambiar ${tipo}`}
      subtitulo={finca.nombre}
      atras="/finanzas"
    >
      {esNuevo && (
        <>
          <SelectorFinca />
          <Opciones
            pregunta="¿Qué vas a anotar?"
            opciones={TIPOS}
            valor={tipo}
            onElegir={setTipo}
          />
        </>
      )}
      {/* Lotes y cosechas son de cada finca: al cambiarla, el formulario empieza limpio. */}
      {tipo === 'gasto' && <FormularioGasto key={finca.id} finca={finca} costo={costo} />}
      {tipo === 'cosecha' && <FormularioCosecha key={finca.id} finca={finca} cosecha={cosecha} />}
      {tipo === 'venta' && <FormularioVenta key={finca.id} finca={finca} venta={venta} />}
    </Pantalla>
  )
}
