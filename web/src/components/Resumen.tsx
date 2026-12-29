import { useEffect, useState } from 'react'
import { listarTareas } from '../lib/tareas'
import { listarCostos } from '../lib/costos'
import { listarVentas } from '../lib/ventas'
import { calcularResumen, type Resumen as ResumenData } from '../lib/resumen'
import { mensajeError } from '../lib/errores'

function rd(n: number) {
  return 'RD$ ' + Number(n).toLocaleString('es-DO')
}

export function Resumen({ fincaId }: { fincaId: string }) {
  const [datos, setDatos] = useState<ResumenData | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    async function cargar() {
      setError(null)
      setCargando(true)
      try {
        const [tareas, costos, ventas] = await Promise.all([
          listarTareas(fincaId),
          listarCostos(fincaId),
          listarVentas(fincaId),
        ])
        if (vivo) setDatos(calcularResumen({ tareas, costos, ventas }))
      } catch (err) {
        if (vivo) setError(mensajeError(err))
      } finally {
        if (vivo) setCargando(false)
      }
    }
    void cargar()
    return () => {
      vivo = false
    }
  }, [fincaId])

  if (cargando) return <section className="panel"><p>Cargando…</p></section>
  if (error) return <section className="panel"><p className="error">{error}</p></section>
  if (!datos) return null

  return (
    <section className="panel">
      <h2>Resumen de la finca</h2>
      <div className="kpis">
        <div className="kpi">
          <span className="num">{datos.tareasPendientes}</span>
          <span className="lbl">Labores pendientes</span>
        </div>
        <div className="kpi">
          <span className="num">{rd(datos.gastos)}</span>
          <span className="lbl">Gastos</span>
        </div>
        <div className="kpi">
          <span className="num">{rd(datos.vendido)}</span>
          <span className="lbl">Vendido</span>
        </div>
        <div className="kpi">
          <span className="num">{rd(datos.porCobrar)}</span>
          <span className="lbl">Por cobrar</span>
        </div>
        <div className="kpi">
          <span className={datos.balance >= 0 ? 'num pos' : 'num neg'}>{rd(datos.balance)}</span>
          <span className="lbl">Balance (cobrado − gastos)</span>
        </div>
      </div>
      <p className="nota">
        El balance usa solo lo efectivamente cobrado. «Por cobrar» es dinero aún pendiente.
      </p>
    </section>
  )
}
