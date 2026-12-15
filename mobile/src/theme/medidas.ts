// Radios, alturas y espacios, medidos del prototipo.

export const radios = {
  tarjeta: 22,
  modal: 28,
  interno: 20,
  nav: 14,
  pildora: 999,
} as const;

// Ningún objetivo táctil principal baja de 56 px (RNF-USA-02).
export const alturas = {
  boton: 58,
  botonMenor: 50,
  fab: 56,
  chip: 38,
  atras: 46,
  tecla: 58,
  nav: 46,
} as const;

export const espacio = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 36,
} as const;

export const sombras = {
  fab: {
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
} as const;
