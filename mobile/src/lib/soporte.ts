// Número de soporte de CERTIC. El botón de Ayuda está fijo en Perfil y en el
// login (RF-ADM-01, D2). Cambiar el número aquí lo cambia en toda la app.
//
// PENDIENTE: poner el número real de CERTIC antes del piloto.
const TELEFONO_CERTIC = '18090000000';

export const AYUDA_WHATSAPP = `https://wa.me/${TELEFONO_CERTIC}`;

/** Abre WhatsApp con un texto ya escrito, para compartir una labor. */
export function enlaceWhatsApp(texto: string) {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}
