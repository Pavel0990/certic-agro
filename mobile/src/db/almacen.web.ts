export const leer = (clave: string) => localStorage.getItem(clave);
export const guardar = (clave: string, valor: string) => localStorage.setItem(clave, valor);
export const quitar = (clave: string) => localStorage.removeItem(clave);

/** Avisa cuando OTRA pestaña del navegador guardó algo. */
export const alCambiarFuera = (fn: () => void) => window.addEventListener('storage', fn);
