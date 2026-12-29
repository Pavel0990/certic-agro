// Tokens de color copiados del prototipo, no inventados.
// Fuente: "CERTIC AGRO — Prototipo funcional del MVP.html" y la tabla de
// Diseño visual de certic-agro-estructura.md.

export const colores = {
  // Superficies
  fondo: '#EEEEEC',
  superficie: '#FFFFFF',
  superficieTenue: '#F6F6F4',
  borde: '#E2E2DE',

  // Texto
  tinta: '#111111',
  textoSecundario: '#5A5A57',
  textoTenue: '#3F3F3C',
  sobreTinta: '#FFFFFF',

  // Acentos
  verde: '#1E6B3F',
  verdeFondo: '#E3EFE6',
  lima: '#C9F05B',
  atencion: '#9A4A0C',
  atencionFondo: '#FCEBDD',
  alerta: '#A8261B',
  alertaFondo: '#FBE3E1',

  // Inactivos
  inactivo: '#BDBDB8',
  inactivoTenue: '#CFCFCA',
} as const;

// Los cuatro estados de guardado de RF-SYN-02. Los textos son fijos y no se
// cambian en ninguna pantalla: el productor debe leer siempre lo mismo (D16).
export const ESTADOS_GUARDADO = {
  telefono: { texto: 'Guardado en este teléfono', color: colores.textoSecundario },
  pendiente: { texto: 'Pendiente de envío', color: colores.atencion },
  servidor: { texto: 'Guardado en el servidor', color: colores.verde },
  revision: { texto: 'Requiere revisión', color: colores.alerta },

  // Transitorio: lo muestra el prototipo mientras la cola sube. No es un
  // quinto estado del contrato, es "pendiente" en movimiento.
  enviando: { texto: 'Enviando…', color: colores.textoSecundario },
} as const;

export type EstadoGuardado = keyof typeof ESTADOS_GUARDADO;
