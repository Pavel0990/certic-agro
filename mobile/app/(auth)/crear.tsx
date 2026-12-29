import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { EntradaPin } from '@/components/EntradaPin';
import { Boton, Campo, Pantalla, Tarjeta } from '@/components/ui';
import { useEstado } from '@/db/base';
import { avisar } from '@/lib/avisos';
import { leerTelefono } from '@/lib/reglas';
import { crearCuenta } from '@/lib/sesion';
import { colores, textos } from '@/theme';

/**
 * Solo para el modo local. Con servidor, las cuentas las crea el admin (D2) y
 * esta pantalla se quita.
 */
export default function Crear() {
  const { usuario } = useEstado();
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [paso, setPaso] = useState<'datos' | 'pin' | 'repetir'>('datos');
  const [primero, setPrimero] = useState('');
  const [pin, setPin] = useState('');

  if (usuario) return <Redirect href="/" />;

  const seguir = () => {
    if (!nombre.trim()) return avisar('Escribe tu nombre');
    if (!leerTelefono(telefono)) {
      return avisar('Escribe un teléfono de 10 números (809, 829 o 849)');
    }
    setPaso('pin');
  };

  const completo = async (nuevo: string) => {
    if (paso === 'pin') {
      setPrimero(nuevo);
      setPin('');
      return setPaso('repetir');
    }
    try {
      if (nuevo !== primero) throw new Error('Los dos PIN no son iguales. Empieza otra vez.');
      await crearCuenta(nombre, telefono, nuevo);
    } catch (e) {
      setPin('');
      setPaso('pin');
      avisar(e instanceof Error ? e.message : 'No se pudo crear la cuenta');
    }
  };

  return (
    <Pantalla titulo="Crear mi cuenta" atras conBarra={false}>
      {paso === 'datos' ? (
        <>
          <Campo
            etiqueta="Tu nombre"
            valor={nombre}
            onChange={setNombre}
            marcador="Ramón Almonte"
          />
          <Campo
            etiqueta="Tu teléfono"
            valor={telefono}
            onChange={setTelefono}
            marcador="809 555 0142"
            teclado="phone-pad"
          />
          <Boton onPress={seguir}>Seguir</Boton>
        </>
      ) : (
        <>
          <EntradaPin
            instruccion={paso === 'pin' ? 'Elige un PIN de 6 números' : 'Escríbelo otra vez'}
            pin={pin}
            onPin={setPin}
            onCompleto={completo}
          />
          <Tarjeta>
            <Text style={base.nota}>
              Apunta tu PIN. En esta versión tus datos viven solo en este teléfono y sin el PIN no
              se pueden abrir.
            </Text>
          </Tarjeta>
        </>
      )}
    </Pantalla>
  );
}

const base = StyleSheet.create({
  nota: { ...textos.cuerpo, color: colores.textoSecundario },
});
