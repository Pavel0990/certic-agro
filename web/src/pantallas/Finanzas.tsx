import { useState } from 'react'
import { useDatos } from '../lib/datos'
import { hoyRD, sumarDias } from '../lib/fechas'
import { conUnidad, dinero, fechaCorta, lunesDe, resumenSemana } from '../lib/reglas'
import { ir } from '../lib/ruta'
import { porCobrar } from '../lib/ventas'
import { Boton } from '../ui/Boton'
import { Chip } from '../ui/Campos'
import { Icono } from '../ui/Icono'
import { EstadoGuardado, Pantalla, SelectorFinca, SinFinca } from '../ui/Pantalla'
import { CATEGORIAS } from './movimientos'

const FILTROS = [
  { id: 'todos', nombre: 'Todos' },
  { id: 'gasto', nombre: 'Gastos' },
  { id: 'cosecha', nombre: 'Cosechas' },
  { id: 'venta', nombre: 'Ventas' },
  { id: 'cobrar', nombre: 'Por cobrar' },
] as const

type Linea = {
  id: string
  tipo: 'gasto' | 'cosecha' | 'venta'
  fecha: string
  creado: string
  titulo: string
  valor: string
  debe: number
}

const unidades = (xs: { unidad_id: string; cantidad: number }[]) =>
  xs.length ? xs.map((x) => conUnidad(x.cantidad, x.unidad_id)).join('\n') : 'Nada'

const con = (...partes: (string | null | undefined | false)[]) => partes.filter(Boolean).join(' · ')

export function Finanzas() {
  const { finca, de } = useDatos()
  const estaSemana = lunesDe(hoyRD())
  const [lunes, setLunes] = useState(estaSemana)
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]['id']>('todos')
  if (!finca) return <SinFinca titulo="Finanzas" />

  const datos = de(finca.id)
  const r = resumenSemana(datos, lunes)
  const domingo = sumarDias(lunes, 6)
  const nombreLote = (id: string | null) => datos.lotes.find((l) => l.id === id)?.nombre

  const todas: Linea[] = [
    ...datos.costos.map((c) => ({
      id: c.id,
      tipo: 'gasto' as const,
      fecha: c.fecha,
      creado: c.created_at,
      titulo: con(
        CATEGORIAS.find((x) => x.id === c.categoria)?.nombre,
        c.descripcion ?? nombreLote(c.lote_id),
      ),
      valor: `−${dinero(c.monto)}`,
      debe: 0,
    })),
    ...datos.cosechas.map((c) => ({
      id: c.id,
      tipo: 'cosecha' as const,
      fecha: c.fecha,
      creado: c.created_at,
      titulo: con('Cosecha', nombreLote(c.lote_id), c.cinta && `cinta ${c.cinta}`),
      valor: conUnidad(c.cantidad, c.unidad_id),
      debe: 0,
    })),
    ...datos.ventas.map((v) => ({
      id: v.id,
      tipo: 'venta' as const,
      fecha: v.fecha,
      creado: v.created_at,
      titulo: `Venta · ${v.comprador}`,
      valor: `+${dinero(v.total)}`,
      debe: porCobrar(v),
    })),
  ]
  const lineas = todas
    // «Por cobrar» busca en todas las semanas: una deuda vieja no se esconde.
    .filter((x) =>
      filtro === 'cobrar'
        ? x.debe > 0
        : x.fecha >= lunes && x.fecha <= domingo && (filtro === 'todos' || x.tipo === filtro),
    )
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))

  const pct = r.vendido ? Math.round((r.cobrado / r.vendido) * 100) : 0

  return (
    <Pantalla
      titulo="Finanzas"
      subtitulo={finca.nombre}
      flotante={
        <Boton variante="lima" flotante onClick={() => ir('/movimiento/gasto/nuevo')}>
          + Registrar
        </Boton>
      }
    >
      <SelectorFinca />
      <div className="fila">
        <button
          type="button"
          className="redondo"
          aria-label="Semana anterior"
          onClick={() => setLunes(sumarDias(lunes, -7))}
        >
          <Icono nombre="atras" />
        </button>
        <strong className="crece semana">
          {lunes === estaSemana && <span>Esta semana</span>}
          {fechaCorta(lunes)} – {fechaCorta(domingo)}
        </strong>
        <button
          type="button"
          className="redondo derecha"
          aria-label="Semana siguiente"
          disabled={lunes >= estaSemana}
          onClick={() => setLunes(sumarDias(lunes, 7))}
        >
          <Icono nombre="atras" />
        </button>
      </div>

      <div className="columnas parejas">
        <section className="negra">
          <div>
            <span className="etiqueta">Vendido</span>
            <strong className="cifra grande">{dinero(r.vendido)}</strong>
          </div>
          <div className="riel">
            <i style={{ width: `${pct}%` }} />
          </div>
          <div className="fila">
            <div className="crece">
              <span className="etiqueta">Cobrado</span>
              <strong className="cifra lima">{dinero(r.cobrado)}</strong>
            </div>
            <div className="crece">
              <span className="etiqueta">Por cobrar</span>
              <strong className="cifra">{dinero(r.porCobrar)}</strong>
            </div>
          </div>
          {r.porCobrarOtras > 0 && (
            <span className="etiqueta">
              Y {dinero(r.porCobrarOtras)} por cobrar de otras semanas
            </span>
          )}
        </section>

        <section className="pila">
          <div className="tarjeta fila entre">
            <span className="etiqueta">Gastos</span>
            <strong className="cifra">{dinero(r.gastos)}</strong>
          </div>
          <div className="dos">
            <div className="tarjeta">
              <span className="etiqueta">Producción</span>
              <strong className="cifra">{unidades(r.produccion)}</strong>
            </div>
            <div className="tarjeta">
              <span className="etiqueta">Sin valorar</span>
              <strong className="cifra">{unidades(r.sinValorar)}</strong>
            </div>
          </div>
          <div className={r.resultado >= 0 ? 'tarjeta bien' : 'tarjeta mal'}>
            <strong>Cobrado − gastos = {dinero(r.resultado)}</strong>
            {r.porCobrar > 0 && (
              <span className="etiqueta">Si cobras todo: {dinero(r.siCobrasTodo)}</span>
            )}
          </div>
        </section>
      </div>

      <h2>Movimientos</h2>
      <div className="chips">
        {FILTROS.map((f) => (
          <Chip key={f.id} activo={f.id === filtro} onClick={() => setFiltro(f.id)}>
            {f.nombre}
          </Chip>
        ))}
      </div>
      {lineas.length === 0 && (
        <p>
          {filtro === 'cobrar' ? 'Nadie te debe. Todo cobrado.' : 'Nada anotado en esta semana.'}
        </p>
      )}
      <div className="rejilla">
        {lineas.map((x) => (
          <button
            key={x.id}
            type="button"
            className="tarjeta fila movimiento"
            onClick={() => ir(`/movimiento/${x.tipo}/${x.id}`)}
          >
            <span className="crece">
              <strong>{x.titulo}</strong>
              <span className={x.debe > 0 ? 'etiqueta atencion' : 'etiqueta'}>
                {fechaCorta(x.fecha)}
                {x.tipo === 'venta' &&
                  (x.debe > 0 ? ` · por cobrar ${dinero(x.debe)}` : ' · cobrada')}
              </span>
              <EstadoGuardado />
            </span>
            <strong className={x.tipo === 'venta' ? 'valor verde' : 'valor'}>{x.valor}</strong>
          </button>
        ))}
      </div>
    </Pantalla>
  )
}
