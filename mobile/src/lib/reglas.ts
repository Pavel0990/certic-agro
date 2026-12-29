// Reglas de negocio puras: sin pantalla ni almacenamiento, para poder
// probarlas con `npm run pruebas`. Solo importa tipos a propósito.
import type { Base, Cosecha, Labor, Venta } from '@/db/tipos';

// ---------- Fechas (RN-13) ----------
// Las fechas de campo son 'AAAA-MM-DD' en hora de RD, que es UTC−4 todo el
// año. No se usa la zona del teléfono, que puede estar mal puesta.
const DIA_MS = 86_400_000;
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function hoyRD(ahora = Date.now()) {
  return new Date(ahora - 4 * 3_600_000).toISOString().slice(0, 10);
}

export function sumarDias(fecha: string, dias: number) {
  return new Date(Date.parse(fecha) + dias * DIA_MS).toISOString().slice(0, 10);
}

/** "lun 7 dic" */
export function fechaCorta(fecha: string) {
  const d = new Date(Date.parse(fecha));
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`;
}

/** Lunes de la semana de esa fecha. */
export function lunesDe(fecha: string) {
  return sumarDias(fecha, -((new Date(Date.parse(fecha)).getUTCDay() + 6) % 7));
}

// ---------- Números ----------
const centavos = (n: number) => Math.round(n * 100 + 1e-6);

/** Coma para miles y punto para decimales, como se escribe en RD. */
export function leerNumero(texto: string): number | null {
  const t = texto.replace(/RD\$|\s/gi, '');
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t.replace(/,/g, ''));
  return n < 1e9 ? n : null;
}

export function dinero(n: number) {
  const signo = n < 0 ? '−' : '';
  const abs = Math.abs(n);
  return `${signo}RD$ ${abs.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function totalVenta(v: Pick<Venta, 'cantidad' | 'precio_unitario'>) {
  return centavos(v.cantidad * v.precio_unitario) / 100;
}

export function porCobrar(v: Venta) {
  return (centavos(totalVenta(v)) - centavos(v.monto_cobrado)) / 100;
}

const sumar = (ns: number[]) => ns.reduce((a, n) => a + centavos(n), 0) / 100;

/** cuantos(1, 'lote') → "1 lote"; cuantos(2, 'lote') → "2 lotes" */
export const cuantos = (n: number, cosa: string) => `${n} ${cosa}${n === 1 ? '' : 's'}`;

// ---------- Teléfono ----------
/** Deja los 10 dígitos de un número dominicano, o null si no lo es. */
export function leerTelefono(texto: string) {
  const d = texto.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  return /^(809|829|849)\d{7}$/.test(d) ? d : null;
}

export const telefonoOculto = (t: string) => `${t.slice(0, 3)} ••• ${t.slice(6)}`;

// ---------- Labores ----------
/**
 * Marca una labor hecha o la devuelve a pendiente. Si se repite, al hacerla
 * nace la siguiente desde la fecha REAL en que se hizo (RN-10).
 *
 * Deshacer un toque por error archiva esa siguiente, siempre que nadie la haya
 * editado. Y si la serie ya tiene otra pendiente, no se crea una segunda.
 */
export function alternarLabor(
  labores: Labor[],
  id: string,
  ctx: { ahora: string; hoy: string; nuevoId: string }
): { labores: Labor[]; siguiente: Labor | null } {
  const labor = labores.find((l) => l.id === id);
  if (!labor || labor.deleted_at) throw new Error('Esa labor ya no está');

  if (labor.estado === 'hecha') {
    return {
      siguiente: null,
      labores: labores.map((l) => {
        if (l.id === id) {
          return { ...l, estado: 'pendiente', completada_at: null, updated_at: ctx.ahora };
        }
        const nacioDeEsta =
          labor.serie_id !== null &&
          l.serie_id === labor.serie_id &&
          l.estado === 'pendiente' &&
          !l.deleted_at &&
          l.created_at === labor.completada_at &&
          l.updated_at === l.created_at;
        return nacioDeEsta ? { ...l, deleted_at: ctx.ahora, updated_at: ctx.ahora } : l;
      }),
    };
  }

  const hechas = labores.map((l): Labor =>
    l.id === id ? { ...l, estado: 'hecha', completada_at: ctx.ahora, updated_at: ctx.ahora } : l
  );
  const yaHaySiguiente = labores.some(
    (l) =>
      l.id !== id &&
      l.serie_id !== null &&
      l.serie_id === labor.serie_id &&
      l.estado === 'pendiente' &&
      !l.deleted_at
  );
  if (!labor.recurrencia_dias || yaHaySiguiente) return { labores: hechas, siguiente: null };

  const siguiente: Labor = {
    ...labor,
    id: ctx.nuevoId,
    fecha_programada: sumarDias(ctx.hoy, labor.recurrencia_dias),
    created_at: ctx.ahora,
    updated_at: ctx.ahora,
  };
  return { labores: [...hechas, siguiente], siguiente };
}

/** Texto para WhatsApp. Nunca lleva nombre ni teléfono del productor (RNF-PRI-07). */
export function textoLabor(l: Labor, finca: string, lote: string | null) {
  return [
    `🍌 Labor: ${l.titulo}`,
    `Finca ${finca}`,
    lote ?? 'Toda la finca',
    fechaCorta(l.fecha_programada),
    l.descripcion ? `Instrucciones: ${l.descripcion}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

// ---------- Finanzas ----------
const vivos = <T extends { deleted_at: string | null; finca_id: string }>(xs: T[], finca: string) =>
  xs.filter((x) => !x.deleted_at && x.finca_id === finca);

/** Lo que queda de una cosecha sin vender. */
export function restoCosecha(c: Cosecha, ventas: Venta[], salvoVenta?: string) {
  const vendido = sumar(
    ventas
      .filter((v) => v.cosecha_id === c.id && !v.deleted_at && v.id !== salvoVenta)
      .map((v) => v.cantidad)
  );
  return (centavos(c.cantidad) - centavos(vendido)) / 100;
}

function porUnidad(filas: { unidad_id: string; cantidad: number }[]) {
  const mapa = new Map<string, number>();
  for (const f of filas) mapa.set(f.unidad_id, sumar([mapa.get(f.unidad_id) ?? 0, f.cantidad]));
  // RN-04: una línea por unidad; cajas y quintales nunca se suman.
  return [...mapa].map(([unidad_id, cantidad]) => ({ unidad_id, cantidad }));
}

export function resumenSemana(base: Base, fincaId: string, lunes: string) {
  const domingo = sumarDias(lunes, 6);
  const enSemana = (x: { fecha: string }) => x.fecha >= lunes && x.fecha <= domingo;

  const todasVentas = vivos(base.ventas, fincaId);
  const ventas = todasVentas.filter(enSemana);
  const cosechas = vivos(base.cosechas, fincaId).filter(enSemana);

  const vendido = sumar(ventas.map(totalVenta));
  const cobrado = sumar(ventas.map((v) => v.monto_cobrado));
  const gastos = sumar(
    vivos(base.costos, fincaId)
      .filter(enSemana)
      .map((c) => c.monto)
  );

  return {
    vendido,
    cobrado,
    gastos,
    porCobrar: sumar(ventas.map(porCobrar)),
    /** Lo que deben de ventas de otras semanas; si no, se perdería de vista. */
    porCobrarOtras: sumar(todasVentas.filter((v) => !enSemana(v)).map(porCobrar)),
    resultado: sumar([cobrado, -gastos]),
    siCobrasTodo: sumar([vendido, -gastos]),
    produccion: porUnidad(cosechas),
    sinValorar: porUnidad(
      cosechas
        .map((c) => ({ unidad_id: c.unidad_id, cantidad: restoCosecha(c, todasVentas) }))
        .filter((x) => x.cantidad > 0)
    ),
  };
}
