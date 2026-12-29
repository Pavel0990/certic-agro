import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Boton, Campo, Pantalla, Tarjeta } from '@/components/ui';
import type { Usuario } from '@/db/tipos';
import { useDatos } from '@/hooks/useDatos';
import { avisar, intentar } from '@/lib/avisos';
import { cuantos, telefonoOculto } from '@/lib/reglas';
import { cerrarSesion, editarPerfil } from '@/lib/sesion';
import { pedirAyuda } from '@/lib/soporte';
import { colores, espacio, radios, textos } from '@/theme';

export default function Perfil() {
  const { usuario, base, fincas } = useDatos();
  const [editando, setEditando] = useState(false);

  if (!usuario) return null;

  const { fincas: f, lotes, tareas, costos, cosechas, ventas } = base;
  const registros = [f, lotes, tareas, costos, cosechas, ventas]
    .flat()
    .filter((x) => !x.deleted_at).length;
  const iniciales = usuario.nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <Pantalla titulo="Perfil">
      <Tarjeta estilo={estilos.persona}>
        <View style={estilos.circulo}>
          <Text style={estilos.iniciales}>{iniciales}</Text>
        </View>
        <View style={estilos.crece}>
          <Text style={textos.seccion}>{usuario.nombre}</Text>
          <Text style={estilos.detalle}>
            {telefonoOculto(usuario.telefono)} · {cuantos(fincas.length, 'finca')}
          </Text>
        </View>
      </Tarjeta>

      <View style={estilos.negra}>
        <Text style={estilos.numero}>{registros}</Text>
        <Text style={estilos.claro}>
          registros guardados en este teléfono. Todavía no hay copia en internet: no borres la app.
        </Text>
      </View>

      {editando ? (
        <Editar usuario={usuario} onListo={() => setEditando(false)} />
      ) : (
        <Boton variante="blanco" onPress={() => setEditando(true)}>
          Cambiar mis datos
        </Boton>
      )}
      <Boton variante="blanco" onPress={pedirAyuda}>
        Ayuda por WhatsApp
      </Boton>
      <Boton
        variante="blanco"
        estilo={estilos.salir}
        onPress={() => {
          if (intentar(cerrarSesion)) avisar('Sesión cerrada. Tus datos te esperan con tu PIN.');
        }}
      >
        Cerrar sesión
      </Boton>
    </Pantalla>
  );
}

function Editar({ usuario, onListo }: { usuario: Usuario; onListo: () => void }) {
  const [nombre, setNombre] = useState(usuario.nombre);
  const [telefono, setTelefono] = useState(usuario.telefono);
  const [provincia, setProvincia] = useState(usuario.provincia);
  const [municipio, setMunicipio] = useState(usuario.municipio);

  return (
    <>
      <Campo etiqueta="Nombre" valor={nombre} onChange={setNombre} />
      <Campo
        etiqueta="Teléfono (con este entras)"
        valor={telefono}
        onChange={setTelefono}
        teclado="phone-pad"
      />
      <Campo etiqueta="Provincia" valor={provincia} onChange={setProvincia} marcador="Valverde" />
      <Campo etiqueta="Municipio" valor={municipio} onChange={setMunicipio} marcador="Mao" />
      <Boton
        onPress={() => {
          if (!intentar(() => editarPerfil({ nombre, telefono, provincia, municipio }))) return;
          avisar('Datos guardados ✓');
          onListo();
        }}
      >
        Guardar mis datos
      </Boton>
    </>
  );
}

const estilos = StyleSheet.create({
  persona: { flexDirection: 'row', alignItems: 'center', gap: espacio.md },
  circulo: {
    width: 54,
    height: 54,
    borderRadius: radios.pildora,
    backgroundColor: colores.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iniciales: { ...textos.seccion, color: colores.lima },
  crece: { flex: 1 },
  detalle: { ...textos.cuerpo, color: colores.textoSecundario },
  negra: {
    backgroundColor: colores.tinta,
    borderRadius: radios.modal,
    padding: espacio.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.md,
  },
  numero: { ...textos.cifra, color: colores.lima },
  claro: { ...textos.cuerpo, color: colores.inactivo, flex: 1 },
  salir: { backgroundColor: colores.atencionFondo },
});
