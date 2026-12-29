// Cliente del modo prototipo: responde a la parte de supabase-js que usa esta
// app, pero guarda en el navegador. Así las pantallas y `src/lib/*` funcionan
// igual con o sin servidor. NO es seguro ni compartido: solo sirve para probar.
import { baseInicial, type BaseLocal, type Fila, type Tabla } from './datos'
import {
  ErrorLocal,
  aceptarTerminosLocal,
  actualizarFila,
  cotizar,
  esAdminLocal,
  insertarFila,
  puedeVer,
} from './reglas'

export type Almacen = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type Respuesta = { data: unknown; error: { message: string; code?: string } | null }
type Filtro = (f: Fila) => boolean

export const CLAVE_LOCAL = 'certic-agro:prototipo:v1'

/** Relación embebida de cada tabla: columna local → tabla enlazada. */
const RELACIONES: Partial<Record<Tabla, [columna: string, tabla: Tabla]>> = {
  tareas: ['tipo_labor_id', 'tipos_labor'],
  ventas: ['cosecha_id', 'cosechas'],
  mercado_pedidos: ['publicacion_id', 'mercado_publicaciones'],
  mercado_logistica: ['pedido_id', 'mercado_pedidos'],
}

export function almacenEnMemoria(): Almacen {
  const m = new Map<string, string>()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  }
}

function leerBase(almacen: Almacen): BaseLocal {
  const crudo = almacen.getItem(CLAVE_LOCAL)
  if (crudo) {
    try {
      return JSON.parse(crudo) as BaseLocal
    } catch {
      // No se pisa lo dañado: queda una copia por si se puede recuperar.
      almacen.setItem(`${CLAVE_LOCAL}:danado`, crudo)
    }
  }
  const nueva = baseInicial()
  guardarBase(almacen, nueva)
  return nueva
}

function guardarBase(almacen: Almacen, db: BaseLocal) {
  try {
    almacen.setItem(CLAVE_LOCAL, JSON.stringify(db))
  } catch {
    throw new ErrorLocal('No se pudo guardar: el navegador no tiene espacio o no lo permite')
  }
}

/** Ejecuta sobre una copia recién leída y solo guarda si nada falló. */
async function operar(
  almacen: Almacen,
  accion: (db: BaseLocal, uid: string | null) => unknown,
  escribe: boolean,
): Promise<Respuesta> {
  try {
    const db = leerBase(almacen)
    const data = accion(db, db.sesion) ?? null
    if (escribe) guardarBase(almacen, db)
    return { data, error: null }
  } catch (e) {
    if (e instanceof ErrorLocal) return { data: null, error: { message: e.message, code: e.code } }
    throw e
  }
}

function conRelacion(db: BaseLocal, tabla: Tabla, f: Fila, uid: string | null): Fila {
  const rel = RELACIONES[tabla]
  if (!rel) return f
  const [columna, otra] = rel
  const enlazada = db.tablas[otra].find((x) => x.id === f[columna] && puedeVer(db, otra, x, uid))
  return { ...f, [otra]: enlazada ? conRelacion(db, otra, enlazada, uid) : null }
}

/** Una condición de PostgREST: `columna.eq.valor` o `columna.ilike.%texto%`. */
function condicion(texto: string): Filtro {
  const [, columna, op, valor] = /^(\w+)\.(eq|ilike)\.(.*)$/s.exec(texto) ?? []
  if (!columna) throw new Error(`Filtro no soportado en modo prototipo: ${texto}`)
  if (op === 'eq') return (f) => String(f[columna]) === valor
  const buscado = valor.replace(/%/g, '').toLowerCase()
  return (f) =>
    String(f[columna] ?? '')
      .toLowerCase()
      .includes(buscado)
}

class Consulta implements PromiseLike<Respuesta> {
  private filtros: Filtro[] = []
  private orden: { columna: string; asc: boolean } | null = null
  private escritura: { tipo: 'insert' | 'update'; datos: Record<string, unknown> } | null = null
  private devuelve = false
  private unica = false

  constructor(
    private almacen: Almacen,
    private tabla: Tabla,
  ) {}

  // Siempre devuelve la fila completa con su relación; las columnas no se recortan.
  select() {
    this.devuelve = true
    return this
  }
  insert(datos: Record<string, unknown>) {
    this.escritura = { tipo: 'insert', datos }
    return this
  }
  update(datos: Record<string, unknown>) {
    this.escritura = { tipo: 'update', datos }
    return this
  }
  eq(columna: string, valor: unknown) {
    this.filtros.push((f) => f[columna] === valor)
    return this
  }
  is(columna: string, valor: null) {
    this.filtros.push((f) => (f[columna] ?? null) === valor)
    return this
  }
  or(texto: string) {
    const condiciones = texto.split(',').map(condicion)
    this.filtros.push((f) => condiciones.some((c) => c(f)))
    return this
  }
  order(columna: string, opciones?: { ascending?: boolean }) {
    this.orden = { columna, asc: opciones?.ascending ?? true }
    return this
  }
  single() {
    this.unica = true
    return this
  }

  then<A = Respuesta, B = never>(
    ok?: ((v: Respuesta) => A | PromiseLike<A>) | null,
    mal?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): Promise<A | B> {
    return operar(this.almacen, (db, uid) => this.ejecutar(db, uid), this.escritura !== null).then(
      ok,
      mal,
    )
  }

  private ejecutar(db: BaseLocal, uid: string | null): unknown {
    let filas: Fila[]
    if (this.escritura?.tipo === 'insert') {
      filas = [insertarFila(db, this.tabla, this.escritura.datos, uid)]
    } else {
      filas = db.tablas[this.tabla].filter(
        (f) => puedeVer(db, this.tabla, f, uid) && this.filtros.every((c) => c(f)),
      )
      if (this.escritura) {
        for (const f of filas) actualizarFila(db, this.tabla, f, this.escritura.datos, uid)
      }
    }
    if (!this.devuelve) return null

    if (this.orden) {
      const { columna, asc } = this.orden
      const clave = (f: Fila) => f[columna] as string | number
      filas.sort((a, b) =>
        clave(a) === clave(b) ? 0 : clave(a) < clave(b) === asc ? -1 : 1,
      )
    }
    const salida = filas.map((f) => conRelacion(db, this.tabla, f, uid))
    if (!this.unica) return salida
    if (salida.length !== 1) throw new ErrorLocal('Se esperaba un solo registro', 'PGRST116')
    return salida[0]
  }
}

type SesionLocal = { user: { id: string; email: string } }
type Oyente = (evento: string, sesion: SesionLocal | null) => void

export function crearClienteLocal(almacen: Almacen) {
  const oyentes = new Set<Oyente>()

  function sesionDe(db: BaseLocal): SesionLocal | null {
    const u = db.usuarios.find((x) => x.id === db.sesion)
    return u ? { user: { id: u.id, email: u.email } } : null
  }

  async function cambiarSesion(accion: (db: BaseLocal) => void) {
    const r = await operar(
      almacen,
      (db) => {
        accion(db)
        return sesionDe(db)
      },
      true,
    )
    const session = r.data as SesionLocal | null
    if (!r.error) oyentes.forEach((o) => o(session ? 'SIGNED_IN' : 'SIGNED_OUT', session))
    return { data: { session, user: session?.user ?? null }, error: r.error }
  }

  const normalizar = (email: string) => email.trim().toLowerCase()

  return {
    // La contraseña se ignora a propósito: el prototipo no la pide ni la guarda.
    auth: {
      async getSession() {
        const r = await operar(almacen, sesionDe, false)
        return { data: { session: r.data as SesionLocal | null }, error: r.error }
      },
      async getUser() {
        const r = await operar(almacen, sesionDe, false)
        return { data: { user: (r.data as SesionLocal | null)?.user ?? null }, error: r.error }
      },
      onAuthStateChange(oyente: Oyente) {
        oyentes.add(oyente)
        return { data: { subscription: { unsubscribe: () => void oyentes.delete(oyente) } } }
      },
      signUp({ email, options }: { email: string; options?: { data?: { nombre?: string } } }) {
        return cambiarSesion((db) => {
          const correo = normalizar(email)
          if (db.usuarios.some((u) => u.email === correo))
            throw new ErrorLocal('User already registered')
          const id = crypto.randomUUID()
          db.usuarios.push({ id, email: correo })
          db.tablas.perfiles.push({ id, nombre: options?.data?.nombre ?? '', rol: 'productor' })
          db.sesion = id
        })
      },
      signInWithPassword({ email }: { email: string }) {
        return cambiarSesion((db) => {
          const u = db.usuarios.find((x) => x.email === normalizar(email))
          if (!u) throw new ErrorLocal('Ese correo no tiene cuenta en este dispositivo')
          db.sesion = u.id
        })
      },
      signOut() {
        return cambiarSesion((db) => {
          db.sesion = null
        })
      },
    },
    from: (tabla: Tabla) => new Consulta(almacen, tabla),
    rpc(nombre: string, args?: unknown) {
      return operar(
        almacen,
        (db, uid) => {
          if (nombre === 'es_admin') return esAdminLocal(db, uid)
          if (nombre === 'cotizar_logistica')
            return cotizar(db, args as Parameters<typeof cotizar>[1], uid)
          if (nombre === 'aceptar_terminos')
            return aceptarTerminosLocal(db, (args as { p_version: string }).p_version, uid)
          // Los enlaces públicos necesitan servidor: desde otro teléfono no abrirían.
          throw new ErrorLocal('Esta función necesita el servidor')
        },
        nombre !== 'es_admin',
      )
    },
  }
}

/** Vuelve a los datos de ejemplo. Borra todo lo escrito en el prototipo. */
export function reiniciarLocal(almacen: Almacen) {
  almacen.removeItem(CLAVE_LOCAL)
}
