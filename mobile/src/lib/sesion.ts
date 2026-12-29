// Entrada con teléfono + PIN en MODO LOCAL: las cuentas viven en este teléfono
// porque todavía no hay servidor. Cuando lo haya, este archivo es el único que
// cambia: entrar() pasa a Supabase Auth y crearCuenta() desaparece (D2).
//
// El PIN separa a quienes comparten el teléfono; no cifra los datos.
import * as Crypto from 'expo-crypto';

import { fijarSesion, guardarUsuario, leerUsuarios, usuarioActual } from '@/db/base';
import { TERMINOS_VERSION } from '@/db/catalogos';
import type { Usuario } from '@/db/tipos';

import { leerTelefono } from './reglas';

const MAX_FALLOS = 5;
const ESPERA_MS = 60_000;

const resumir = (sal: string, pin: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${sal}:${pin}`);

function telefonoValido(texto: string) {
  const telefono = leerTelefono(texto);
  if (!telefono) throw new Error('Escribe un teléfono de 10 números (809, 829 o 849)');
  return telefono;
}

export async function crearCuenta(nombre: string, telefonoTexto: string, pin: string) {
  const telefono = telefonoValido(telefonoTexto);
  if (!nombre.trim()) throw new Error('Escribe tu nombre');
  if (!/^\d{6}$/.test(pin)) throw new Error('El PIN lleva 6 números');
  if (leerUsuarios().some((u) => u.telefono === telefono)) {
    throw new Error('Ese teléfono ya tiene cuenta aquí. Entra con tu PIN.');
  }
  const sal = Crypto.randomUUID();
  const usuario: Usuario = {
    id: Crypto.randomUUID(),
    nombre: nombre.trim(),
    telefono,
    provincia: '',
    municipio: '',
    sal,
    pin_hash: await resumir(sal, pin),
    terminos_version: null,
    terminos_at: null,
    fallos: 0,
    bloqueado_hasta: 0,
  };
  guardarUsuario(usuario);
  fijarSesion(usuario.id);
}

export async function entrar(telefonoTexto: string, pin: string) {
  const telefono = telefonoValido(telefonoTexto);
  const u = leerUsuarios().find((x) => x.telefono === telefono);
  if (!u) throw new Error('Ese teléfono no tiene cuenta en este aparato');

  const falta = u.bloqueado_hasta - Date.now();
  if (falta > 0) {
    throw new Error(`Muchos intentos. Espera ${Math.ceil(falta / 1000)} segundos.`);
  }
  if ((await resumir(u.sal, pin)) !== u.pin_hash) {
    const fallos = u.fallos + 1;
    const bloquear = fallos >= MAX_FALLOS;
    guardarUsuario({
      ...u,
      fallos: bloquear ? 0 : fallos,
      bloqueado_hasta: bloquear ? Date.now() + ESPERA_MS : 0,
    });
    throw new Error(
      bloquear ? 'Muchos intentos. Espera un minuto.' : 'Ese PIN no es. Prueba otra vez.'
    );
  }
  guardarUsuario({ ...u, fallos: 0, bloqueado_hasta: 0 });
  fijarSesion(u.id);
}

export function aceptarTerminos() {
  const u = usuarioActual();
  if (!u) return;
  guardarUsuario({
    ...u,
    terminos_version: TERMINOS_VERSION,
    terminos_at: new Date().toISOString(),
  });
}

export const terminosAlDia = (u: Usuario) => u.terminos_version === TERMINOS_VERSION;

export function editarPerfil(c: Pick<Usuario, 'nombre' | 'telefono' | 'provincia' | 'municipio'>) {
  const u = usuarioActual();
  if (!u) return;
  const telefono = telefonoValido(c.telefono);
  if (!c.nombre.trim()) throw new Error('Escribe tu nombre');
  if (leerUsuarios().some((x) => x.id !== u.id && x.telefono === telefono)) {
    throw new Error('Ese teléfono ya lo usa otra cuenta');
  }
  guardarUsuario({
    ...u,
    nombre: c.nombre.trim(),
    telefono,
    provincia: c.provincia.trim(),
    municipio: c.municipio.trim(),
  });
}

/**
 * En modo local NO se borra la copia del teléfono: es la única que existe.
 * Con servidor, aquí va la salida segura de RF-ACC-06 (bloquear si hay
 * pendientes y limpiar el teléfono).
 */
export const cerrarSesion = () => fijarSesion(null);
