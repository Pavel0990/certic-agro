import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { EntradaPin } from '@/components/EntradaPin';
import { Boton, Campo, Pantalla } from '@/components/ui';
import { useEstado } from '@/db/base';
import { avisar } from '@/lib/avisos';
import { entrar } from '@/lib/sesion';
import { pedirAyuda } from '@/lib/soporte';

/** Entrada con teléfono + PIN de 6 dígitos (D2). */
export default function Login() {
  const { usuario } = useEstado();
  const [telefono, setTelefono] = useState('');
  const [pin, setPin] = useState('');

  if (usuario) return <Redirect href="/" />;

  const probar = async (completo: string) => {
    try {
      await entrar(telefono, completo);
    } catch (e) {
      setPin('');
      avisar(e instanceof Error ? e.message : 'No se pudo entrar');
    }
  };

  return (
    <Pantalla titulo="Entra a tu finca" subtitulo="CERTIC AGRO" conBarra={false}>
      <Campo
        etiqueta="Teléfono"
        valor={telefono}
        onChange={setTelefono}
        marcador="809 555 0142"
        teclado="phone-pad"
      />
      <EntradaPin
        instruccion="Escribe tu PIN de 6 números"
        pin={pin}
        onPin={setPin}
        onCompleto={probar}
      />
      <Boton variante="blanco" onPress={() => router.push('/crear')}>
        Es mi primera vez · crear mi cuenta
      </Boton>
      <Boton variante="blanco" onPress={pedirAyuda}>
        Olvidé mi PIN · pedir ayuda
      </Boton>
    </Pantalla>
  );
}
