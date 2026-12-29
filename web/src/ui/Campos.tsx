import type { HTMLInputTypeAttribute } from 'react'
import { hoyRD, sumarDias } from '../lib/fechas'
import { fechaCorta } from '../lib/reglas'

export function Chip({
  children,
  activo = false,
  onClick,
}: {
  children: string
  activo?: boolean
  onClick: () => unknown
}) {
  return (
    <button
      type="button"
      className={activo ? 'chip activo' : 'chip'}
      aria-pressed={activo}
      onClick={() => void onClick()}
    >
      {children}
    </button>
  )
}

export function Campo({
  etiqueta,
  valor,
  onChange,
  marcador,
  numero = false,
  tipo = 'text',
  interpretado,
  multilinea = false,
  requerido = false,
  minimo,
}: {
  etiqueta: string
  valor: string
  onChange: (v: string) => void
  marcador?: string
  /** Teclado de números; el texto se lee con `leerNumero`. */
  numero?: boolean
  tipo?: HTMLInputTypeAttribute
  /** Lo que la app entendió, para confirmar antes de guardar (RF-FZA-09). */
  interpretado?: string
  multilinea?: boolean
  requerido?: boolean
  minimo?: number
}) {
  const comunes = {
    value: valor,
    placeholder: marcador,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  }
  return (
    <label className="campo">
      <span className="etiqueta">{etiqueta}</span>
      {multilinea ? (
        <textarea rows={3} {...comunes} />
      ) : (
        <input
          type={tipo}
          inputMode={numero ? 'decimal' : undefined}
          autoComplete={numero ? 'off' : undefined}
          required={requerido}
          minLength={minimo}
          {...comunes}
        />
      )}
      {interpretado && <span className="interpretado">{interpretado}</span>}
    </label>
  )
}

/** Pregunta con respuestas para tocar: se escribe lo menos posible. */
export function Opciones<T extends string>({
  pregunta,
  opciones,
  valor,
  onElegir,
}: {
  pregunta: string
  opciones: readonly { id: T; nombre: string }[]
  valor: T | null
  onElegir: (id: T) => void
}) {
  return (
    <fieldset className="tarjeta opciones">
      <legend className="etiqueta">{pregunta}</legend>
      <div className="chips">
        {opciones.map((o) => (
          <Chip key={o.id} activo={o.id === valor} onClick={() => onElegir(o.id)}>
            {o.nombre}
          </Chip>
        ))}
      </div>
    </fieldset>
  )
}

export function SelectorFecha({
  valor,
  onCambiar,
  pasado = false,
}: {
  valor: string
  onCambiar: (fecha: string) => void
  /** Lo que ya pasó (gastos, ventas) no admite fechas futuras. */
  pasado?: boolean
}) {
  const hoy = hoyRD()
  const atajos = pasado
    ? [
        { nombre: 'Hoy', fecha: hoy },
        { nombre: 'Ayer', fecha: sumarDias(hoy, -1) },
      ]
    : [
        { nombre: 'Hoy', fecha: hoy },
        { nombre: 'Mañana', fecha: sumarDias(hoy, 1) },
        { nombre: 'En 7 días', fecha: sumarDias(hoy, 7) },
      ]

  const paso = (dias: number, texto: string, etiqueta: string) => {
    const fecha = sumarDias(valor, dias)
    return (
      <button
        type="button"
        className="redondo"
        aria-label={etiqueta}
        disabled={pasado && fecha > hoy}
        onClick={() => onCambiar(fecha)}
      >
        {texto}
      </button>
    )
  }

  return (
    <fieldset className="tarjeta opciones">
      <legend className="etiqueta">¿Cuándo?</legend>
      <div className="chips">
        {atajos.map((a) => (
          <Chip key={a.nombre} activo={a.fecha === valor} onClick={() => onCambiar(a.fecha)}>
            {a.nombre}
          </Chip>
        ))}
      </div>
      <div className="fila pasos">
        {paso(-7, '−7', 'Una semana antes')}
        {paso(-1, '−1', 'Un día antes')}
        <label className="crece fecha">
          {fechaCorta(valor)}
          <input
            type="date"
            aria-label="Elegir la fecha en el calendario"
            value={valor}
            max={pasado ? hoy : undefined}
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => {
              const f = e.target.value
              if (f && !(pasado && f > hoy)) onCambiar(f)
            }}
          />
        </label>
        {paso(1, '+1', 'Un día después')}
        {paso(7, '+7', 'Una semana después')}
      </div>
    </fieldset>
  )
}
