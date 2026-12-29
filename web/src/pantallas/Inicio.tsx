import { pendientes, useDatos } from '../lib/datos'
import { hoyRD, sumarDias } from '../lib/fechas'
import { dinero, fechaCorta, lunesDe, resumenSemana, type DatosFinca } from '../lib/reglas'
import { ir } from '../lib/ruta'
import { Boton } from '../ui/Boton'
import { Pantalla, SelectorFinca } from '../ui/Pantalla'
import { TarjetaLabor } from '../ui/TarjetaLabor'

export function Inicio() {
  const { perfil, admin, finca, de } = useDatos()
  const hoy = hoyRD()
  const saludo = `Hola, ${perfil.nombre.split(' ')[0] || 'bienvenido a tu finca'}`

  if (!finca) {
    return (
      <Pantalla titulo={saludo} subtitulo={fechaCorta(hoy)}>
        <p>Empieza por tu finca. Después podrás anotar labores, gastos, cosechas y ventas.</p>
        <Boton onClick={() => ir('/finca/nueva')}>Crear mi primera finca</Boton>
        <Boton variante="blanco" onClick={() => ir('/mercado')}>
          Ver el Mercado
        </Boton>
        {admin && (
          <Boton variante="blanco" onClick={() => ir('/envios')}>
            Ver envíos por cotizar
          </Boton>
        )}
      </Pantalla>
    )
  }

  const datos = de(finca.id)
  const r = resumenSemana(datos, lunesDe(hoy))
  const proximas = pendientes(datos.tareas).slice(0, 3)
  const deben = r.porCobrar + r.porCobrarOtras

  return (
    <Pantalla titulo={saludo} subtitulo={fechaCorta(hoy)}>
      <SelectorFinca />
      <section className="negra solo-movil">
        <div className="fila">
          <div className="crece">
            <span className="etiqueta">Finca activa</span>
            <strong className="cifra">{finca.nombre}</strong>
          </div>
          <span className="insignia">
            {Number(finca.area_declarada_tareas ?? 0).toLocaleString('en-US')} tareas
          </span>
        </div>
        <div className="fila">
          <div className="crece">
            <span className="etiqueta">Vendido esta semana</span>
            <strong className="cifra">{dinero(r.vendido)}</strong>
          </div>
          <div className="crece">
            <span className="etiqueta">Por cobrar en total</span>
            <strong className="cifra lima">{dinero(deben)}</strong>
          </div>
        </div>
      </section>

      <section className="cuadros solo-pc" aria-label="Cifras de la semana">
        <div className="negra">
          <span className="etiqueta">Vendido esta semana</span>
          <strong>{dinero(r.vendido)}</strong>
        </div>
        <div className="tarjeta">
          <span className="etiqueta">Cobrado</span>
          <strong className="verde">{dinero(r.cobrado)}</strong>
        </div>
        <div className="tarjeta">
          <span className="etiqueta">Por cobrar en total</span>
          <strong>{dinero(deben)}</strong>
        </div>
        <div className="tarjeta">
          <span className="etiqueta">Gastos</span>
          <strong>{dinero(r.gastos)}</strong>
        </div>
      </section>

      <div className="dos">
        <Boton variante="lima" onClick={() => ir('/labor/nueva')}>
          + Labor
        </Boton>
        <Boton variante="blanco" onClick={() => ir('/movimiento/gasto/nuevo')}>
          + Gasto o venta
        </Boton>
      </div>

      <div className="columnas">
        <section className="pila">
          <div className="fila entre">
            <h2>Próximas labores</h2>
            <button type="button" className="texto" onClick={() => ir('/agenda')}>
              Ver agenda
            </button>
          </div>
          {proximas.length ? (
            proximas.map((t) => <TarjetaLabor key={t.id} labor={t} compacta />)
          ) : (
            <p className="tarjeta bien">Todo al día. Nada pendiente.</p>
          )}
        </section>
        <VentasGastos datos={datos} hoy={hoy} />
      </div>
    </Pantalla>
  )
}

/** Las últimas seis semanas; solo en computadora, como en PCResumen. */
function VentasGastos({ datos, hoy }: { datos: DatosFinca; hoy: string }) {
  const lunes = lunesDe(hoy)
  const semanas = [5, 4, 3, 2, 1, 0].map((n) => {
    const inicio = sumarDias(lunes, -7 * n)
    const { vendido, gastos } = resumenSemana(datos, inicio)
    return { inicio, vendido, gastos }
  })
  const mayor = Math.max(1, ...semanas.flatMap((s) => [s.vendido, s.gastos]))
  const alto = (n: number) => ({ height: `${Math.round((n / mayor) * 120)}px` })

  return (
    <section className="tarjeta grafico solo-pc">
      <h2>Ventas y gastos</h2>
      <ul>
        {semanas.map((s) => {
          const texto = `Semana del ${fechaCorta(s.inicio)}: ventas ${dinero(s.vendido)}, gastos ${dinero(s.gastos)}`
          return (
            <li key={s.inicio} title={texto} aria-label={texto}>
              <div>
                <i className="venta" style={alto(s.vendido)} />
                <i style={alto(s.gastos)} />
              </div>
              <span aria-hidden="true">{fechaCorta(s.inicio).slice(4)}</span>
            </li>
          )
        })}
      </ul>
      <p className="leyenda">
        <i className="venta" /> Ventas <i /> Gastos
      </p>
    </section>
  )
}
