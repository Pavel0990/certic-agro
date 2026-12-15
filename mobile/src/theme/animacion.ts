import { Easing } from 'react-native-reanimated';

// Curvas y duraciones medidas del prototipo. Reanimated respeta por su cuenta
// el ajuste de "reducir movimiento" del sistema cuando se usa ReduceMotion.System,
// que es el valor por defecto desde la v3 (RNF-USA-07).

export const curvas = {
  // cubic-bezier(.2,.8,.2,1): entra rápido y frena suave.
  suave: Easing.bezier(0.2, 0.8, 0.2, 1),
  // cubic-bezier(.2,1.6,.4,1): rebota un poco al aparecer.
  rebote: Easing.bezier(0.2, 1.6, 0.4, 1),
} as const;

export const duraciones = {
  entra: 300,
  itemNuevo: 350,
  toast: 320,
  toque: 120,
  pop: 300,
  pulso: 1100,
} as const;

export const desplazamientos = {
  entra: 14,
  toast: 18,
} as const;

// El botón se hunde al tocarlo: scale(.94) en el prototipo.
export const ESCALA_TOQUE = 0.94;
