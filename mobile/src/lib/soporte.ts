import { Linking } from 'react-native';

import { avisar } from './avisos';

// Número de soporte de CERTIC, con el 1 delante y sin espacios. El botón de
// Ayuda está en Perfil y en el login (RF-ADM-01, D2).
//
// PENDIENTE: poner el número real de CERTIC antes del piloto. Mientras sea
// null, el botón lo dice en vez de abrir un chat con un desconocido.
const TELEFONO_CERTIC: string | null = null;

async function abrir(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    avisar('No se pudo abrir WhatsApp en este teléfono');
  }
}

export function pedirAyuda() {
  if (!TELEFONO_CERTIC) return avisar('El WhatsApp de CERTIC todavía no está configurado');
  void abrir(`https://wa.me/${TELEFONO_CERTIC}`);
}

/** Abre WhatsApp con un texto ya escrito, para compartir una labor. */
export function compartirPorWhatsApp(texto: string) {
  void abrir(`https://wa.me/?text=${encodeURIComponent(texto)}`);
}
