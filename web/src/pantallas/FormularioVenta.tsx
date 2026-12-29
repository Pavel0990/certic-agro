import { useState } from 'react'
import { useDatos } from '../lib/datos'
import { guardarVenta } from '../lib/escritura'
import { hoyRD } from '../lib/fechas'
import { quitarRegistro } from '../lib/registros'
import { conUnidad, dinero, fechaCorta, leerNumero, restoCosecha } from '../lib/reglas'
import type { Finca } from '../lib/types'
import { redondearDinero } from '../lib/validacion'
import { porCobrar, type Venta } from '../lib/ventas'
import { Campo, Chip, Opciones, SelectorFecha } from '../ui/Campos'
import { AccionesMovimiento } from './AccionesMovimiento'
import { interpretar } from './movimientos'

const SIN_INDICAR = 'sin'
const COBROS = [
  { id: 'todo', nombre: 'Sí, todo' },
  { id: 'parte', nombre: 'Una parte' },
  { id: 'nada', nombre: 'Todavía no' },
] as const
type Cobro = (typeof COBROS)[number]['id']

function cobroDe(v: Venta | null): Cobro {
  if (!v || porCobrar(v) === 0) return 'todo'
  return v.monto_cobrado > 0 ? 'parte' : 'nada'
}

export function FormularioVenta({ finca, venta }: { finca: Finca; venta: Venta | null }) {
  const { fincas, de, unidades } = useDatos()
  const datos = de(finca.id)
  const [comprador, setComprador] = useState(venta?.comprador ?? '')
  const [unidad, setUnidad] = useState(venta?.unidad_id ?? 'caja')
  const [cantidad, setCantidad] = useState(venta ? String(venta.cantidad) : '')
  const [precio, setPrecio] = useState(venta ? String(venta.precio_unitario) : '')
  const [cobro, setCobro] = useState<Cobro>(cobroDe(venta))
  const [parte, setParte] = useState(
    venta && cobroDe(venta) === 'parte' ? String(venta.monto_cobrado) : '',
  )
  const [fecha, setFecha] = useState(venta?.fecha ?? hoyRD())
  // null = no ha elegido: la app propone la cosecha más reciente que alcance.
  const [elegida, setElegida] = useState<string | null>(
    venta ? (venta.cosecha_id ?? SIN_INDICAR) : null,
  )

  const n = leerNumero(cantidad)
  const p = leerNumero(precio)
  const pagado = leerNumero(parte)
  const total = redondearDinero((n ?? 0) * (p ?? 0))

  const cosechas = datos.cosechas
    .filter((c) => c.unidad_id === unidad)
    .map((c) => ({ ...c, queda: restoCosecha(c, datos.ventas, venta?.id) }))
    .filter((c) => c.queda > 0)
  const propuesta = cosechas.find((c) => c.queda >= (n ?? 0))?.id ?? SIN_INDICAR
  const cosecha =
    elegida && (elegida === SIN_INDICAR || cosechas.some((c) => c.id === elegida))
      ? elegida
      : propuesta

  const compradores = [
    ...new Set(fincas.flatMap((f) => de(f.id).ventas).map((v) => v.comprador)),
  ].slice(0, 5)

  return (
    <>
      <Campo
        etiqueta="¿A quién le vendiste?"
        valor={comprador}
        onChange={setComprador}
        marcador="Exportadora"
      />
      {compradores.length > 0 && (
        <div className="chips">
          {compradores.map((c) => (
            <Chip key={c} activo={c === comprador} onClick={() => setComprador(c)}>
              {c}
            </Chip>
          ))}
        </div>
      )}
      <Opciones
        pregunta="¿En qué lo mides?"
        opciones={unidades}
        valor={unidad}
        onElegir={setUnidad}
      />
      <Campo
        etiqueta="¿Cuánto vendiste?"
        valor={cantidad}
        onChange={setCantidad}
        marcador="60"
        numero
        interpretado={interpretar(cantidad, n, (x) => conUnidad(x, unidad))}
      />
      <Campo
        etiqueta={`¿A cómo cada ${conUnidad(1, unidad).slice(2)}?`}
        valor={precio}
        onChange={setPrecio}
        marcador="500"
        numero
        interpretado={interpretar(precio, p, (x) =>
          n ? `${conUnidad(n, unidad)} × ${dinero(x)} = ${dinero(total)}` : dinero(x),
        )}
      />
      <Opciones pregunta="¿Ya te pagaron?" opciones={COBROS} valor={cobro} onElegir={setCobro} />
      {cobro === 'parte' && (
        <Campo
          etiqueta="¿Cuánto te han pagado en total?"
          valor={parte}
          onChange={setParte}
          marcador="20,000"
          numero
          interpretado={interpretar(parte, pagado, (x) =>
            x > total
              ? `Eso pasa del total, que es ${dinero(total)}`
              : `${dinero(x)} · te deben ${dinero(redondearDinero(total - x))}`,
          )}
        />
      )}
      {cosechas.length > 0 && (
        <Opciones
          pregunta="¿De cuál cosecha?"
          opciones={[
            ...cosechas
              .filter((c, i) => i < 5 || c.id === cosecha)
              .map((c) => ({
                id: c.id,
                nombre: `${fechaCorta(c.fecha)} · ${datos.lotes.find((l) => l.id === c.lote_id)?.nombre ?? 'Toda la finca'} · quedan ${conUnidad(c.queda, unidad)}`,
              })),
            { id: SIN_INDICAR, nombre: 'Sin indicar' },
          ]}
          valor={cosecha}
          onElegir={setElegida}
        />
      )}
      <SelectorFecha valor={fecha} onCambiar={setFecha} pasado />
      <AccionesMovimiento
        texto={dinero(total)}
        onGuardar={() =>
          guardarVenta(venta, finca.id, datos, hoyRD(), {
            comprador,
            cantidad: n,
            unidadId: unidad,
            precio: p,
            cobrado: cobro === 'todo' ? total : cobro === 'parte' ? pagado : 0,
            fecha,
            cosechaId: cosecha === SIN_INDICAR ? null : cosecha,
          })
        }
        onArchivar={venta ? () => quitarRegistro('ventas', venta) : undefined}
      />
    </>
  )
}
