// Guardado en el teléfono (SQLite). La versión web está en almacen.web.ts.
// Es síncrono a propósito: cuando la pantalla dice "guardado", ya está en disco.
import Storage from 'expo-sqlite/kv-store';

export const leer = (clave: string) => Storage.getItemSync(clave);
export const guardar = (clave: string, valor: string) => Storage.setItemSync(clave, valor);
export const quitar = (clave: string) => void Storage.removeItemSync(clave);

/** En el teléfono solo hay una copia de la app abierta: nada que escuchar. */
export const alCambiarFuera = (_fn: () => void) => {};
