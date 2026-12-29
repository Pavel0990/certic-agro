// Copia local de supabase/seed.sql. Cuando exista el servidor, estas listas
// bajan de sus tablas. OJO al conectar: allí cultivos y tipos_labor tienen id
// uuid; hay que traducir estos ids por nombre antes de la primera subida.

export const TERMINOS_VERSION = '2026-12';

export const CULTIVOS = [
  { id: 'banano', nombre: 'Banano' },
  { id: 'platano', nombre: 'Plátano' },
  { id: 'arroz', nombre: 'Arroz' },
  { id: 'cacao', nombre: 'Cacao' },
  { id: 'otro', nombre: 'Otro' },
];

export const LABOR_OTRO = 'otro';

const LABORES_BANANO = [
  { id: 'deshije', nombre: 'Deshije' },
  { id: 'deshoje', nombre: 'Deshoje' },
  { id: 'desflore', nombre: 'Desflore' },
  { id: 'embolse', nombre: 'Embolse' },
  { id: 'apuntalamiento', nombre: 'Apuntalamiento' },
  { id: 'fertilizacion', nombre: 'Fertilización' },
  { id: 'fumigacion', nombre: 'Fumigación' },
  { id: 'malezas', nombre: 'Control de malezas' },
  { id: 'riego', nombre: 'Riego' },
  { id: 'drenaje', nombre: 'Drenaje' },
  { id: 'cosecha', nombre: 'Cosecha' },
  { id: LABOR_OTRO, nombre: 'Otra' },
];

const LABORES_GENERALES = [
  { id: 'siembra', nombre: 'Siembra' },
  ...LABORES_BANANO.filter((l) =>
    ['fertilizacion', 'fumigacion', 'riego', 'malezas', 'cosecha', LABOR_OTRO].includes(l.id)
  ),
];

export function laboresDe(cultivoId: string) {
  return cultivoId === 'banano' ? LABORES_BANANO : LABORES_GENERALES;
}

export const UNIDADES = [
  { id: 'caja', nombre: 'Caja', plural: 'cajas' },
  { id: 'racimo', nombre: 'Racimo', plural: 'racimos' },
  { id: 'quintal', nombre: 'Quintal', plural: 'quintales' },
  { id: 'libra', nombre: 'Libra', plural: 'libras' },
  { id: 'kg', nombre: 'Kilogramo', plural: 'kg' },
];

export const CATEGORIAS = [
  { id: 'insumo', nombre: 'Insumo' },
  { id: 'mano_obra', nombre: 'Mano de obra' },
  { id: 'transporte', nombre: 'Transporte' },
  { id: 'maquinaria', nombre: 'Maquinaria' },
  { id: 'otro', nombre: 'Otro' },
] as const;

export const nombreCultivo = (id: string) => CULTIVOS.find((c) => c.id === id)?.nombre ?? id;

export const nombreCategoria = (id: string) => CATEGORIAS.find((c) => c.id === id)?.nombre ?? id;

/** "1 caja", "60 cajas". */
export function conUnidad(cantidad: number, unidadId: string) {
  const u = UNIDADES.find((x) => x.id === unidadId);
  const n = cantidad.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (!u) return `${n} ${unidadId}`;
  return `${n} ${cantidad === 1 && u.id !== 'kg' ? u.nombre.toLowerCase() : u.plural}`;
}
