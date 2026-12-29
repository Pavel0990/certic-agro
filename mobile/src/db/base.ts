// Estado de la app: quién entró y sus datos. Cada productor tiene su propia
// clave, así que en un teléfono compartido nadie ve lo del otro.
import { useSyncExternalStore } from 'react';

import { alCambiarFuera, guardar, leer, quitar } from './almacen';
import type { Base, Usuario } from './tipos';

const CLAVE_USUARIOS = 'certic.usuarios';
const CLAVE_SESION = 'certic.sesion';
const claveBase = (usuarioId: string) => `certic.base.${usuarioId}`;

const VACIA: Base = {
  version: 1,
  finca_activa_id: null,
  fincas: [],
  lotes: [],
  tareas: [],
  costos: [],
  cosechas: [],
  ventas: [],
};

type Estado = { usuario: Usuario | null; base: Base };

export function leerUsuarios(): Usuario[] {
  return JSON.parse(leer(CLAVE_USUARIOS) ?? '[]');
}

function leerBase(usuarioId: string): Base {
  // Si el contenido estuviera dañado, JSON.parse lanza y NO se escribe encima.
  const texto = leer(claveBase(usuarioId));
  return texto ? JSON.parse(texto) : VACIA;
}

function cargar(): Estado {
  const id = leer(CLAVE_SESION);
  const usuario = leerUsuarios().find((u) => u.id === id) ?? null;
  return { usuario, base: usuario ? leerBase(usuario.id) : VACIA };
}

let estado = cargar();
const oyentes = new Set<() => void>();

function refrescar() {
  estado = cargar();
  oyentes.forEach((f) => f());
}
alCambiarFuera(refrescar);

const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => void oyentes.delete(f);
};

export function useEstado() {
  return useSyncExternalStore(
    suscribir,
    () => estado,
    () => estado
  );
}

export const usuarioActual = () => estado.usuario;

/**
 * Aplica un cambio completo o nada: todo va en una sola escritura, así que una
 * labor hecha y su siguiente nunca quedan a medias. Relee antes de cambiar para
 * no pisar lo que guardó otra pestaña.
 */
export function transaccion(cambio: (b: Base, usuarioId: string) => Base) {
  const id = leer(CLAVE_SESION);
  if (!id || id !== estado.usuario?.id) {
    refrescar();
    throw new Error('Tu sesión se cerró. Entra otra vez.');
  }
  guardar(claveBase(id), JSON.stringify(cambio(leerBase(id), id)));
  refrescar();
}

export function guardarUsuario(u: Usuario) {
  const otros = leerUsuarios().filter((x) => x.id !== u.id);
  guardar(CLAVE_USUARIOS, JSON.stringify([...otros, u]));
  refrescar();
}

export function fijarSesion(usuarioId: string | null) {
  if (usuarioId) guardar(CLAVE_SESION, usuarioId);
  else quitar(CLAVE_SESION);
  refrescar();
}
