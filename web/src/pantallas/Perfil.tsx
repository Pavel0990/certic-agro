import { useState } from 'react'
import { avisar, intentar } from '../lib/avisos'
import { TELEFONO_CERTIC, enlaceWhatsApp } from '../lib/compartir'
import { useDatos } from '../lib/datos'
import { useInstalar } from '../lib/instalar'
import { guardarPerfil } from '../lib/perfil'
import { cuantos, iniciales, telefonoOculto } from '../lib/reglas'
import { ir } from '../lib/ruta'
import { cerrarSesion } from '../lib/sesion'
import { modoPrototipo, reiniciarPrototipo } from '../lib/supabase'
import { Boton, BotonArchivar } from '../ui/Boton'
import { Campo } from '../ui/Campos'
import { Pantalla } from '../ui/Pantalla'

export function Perfil() {
  const { perfil, admin, fincas, de } = useDatos()
  const [editando, setEditando] = useState(false)
  const instalar = useInstalar()
  const registros =
    fincas.length +
    fincas.reduce((n, f) => n + Object.values(de(f.id)).reduce((m, xs) => m + xs.length, 0), 0)

  return (
    <Pantalla titulo="Perfil" atras="/">
      <section className="tarjeta fila">
        <span className="avatar grande">{iniciales(perfil.nombre)}</span>
        <div className="crece">
          <strong className="cifra">{perfil.nombre || 'Sin nombre'}</strong>
          <p>
            {[
              telefonoOculto(perfil.telefono),
              perfil.municipio,
              perfil.provincia,
              cuantos(fincas.length, 'finca'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </section>

      <section className="negra fila">
        <strong className="cifra lima">{registros}</strong>
        <p className="crece">
          {modoPrototipo
            ? 'registros guardados en este navegador. Todavía no hay copia en internet: no borres sus datos.'
            : 'registros guardados en el servidor.'}
        </p>
      </section>

      {admin && <Boton onClick={() => ir('/envios')}>Envíos por cotizar</Boton>}
      {TELEFONO_CERTIC && (
        <a
          className="boton blanco enlace"
          href={enlaceWhatsApp('Hola, necesito ayuda con CERTIC AGRO.', TELEFONO_CERTIC)}
          target="_blank"
          rel="noreferrer"
        >
          Ayuda por WhatsApp
        </a>
      )}
      {instalar && (
        <Boton variante="lima" onClick={instalar}>
          Instalar la app
        </Boton>
      )}
      {editando ? (
        <Editar onListo={() => setEditando(false)} />
      ) : (
        <Boton variante="blanco" onClick={() => setEditando(true)}>
          Cambiar mis datos
        </Boton>
      )}
      <Boton variante="salir" onClick={cerrarSesion}>
        Cerrar sesión
      </Boton>
      {modoPrototipo && (
        <BotonArchivar
          onConfirmar={() => {
            reiniciarPrototipo()
            window.location.replace(window.location.pathname)
          }}
        >
          Borrar todo y volver a los datos de ejemplo
        </BotonArchivar>
      )}
    </Pantalla>
  )
}

function Editar({ onListo }: { onListo: () => void }) {
  const { perfil, recargar } = useDatos()
  const [nombre, setNombre] = useState(perfil.nombre)
  const [telefono, setTelefono] = useState(perfil.telefono ?? '')
  const [provincia, setProvincia] = useState(perfil.provincia ?? '')
  const [municipio, setMunicipio] = useState(perfil.municipio ?? '')

  return (
    <>
      <Campo etiqueta="Nombre" valor={nombre} onChange={setNombre} />
      <Campo etiqueta="Teléfono" valor={telefono} onChange={setTelefono} tipo="tel" />
      <Campo
        etiqueta="Provincia"
        valor={provincia}
        onChange={setProvincia}
        marcador="Valverde"
      />
      <Campo etiqueta="Municipio" valor={municipio} onChange={setMunicipio} marcador="Mao" />
      <Boton
        onClick={() =>
          intentar(async () => {
            await guardarPerfil(perfil.id, { nombre, telefono, provincia, municipio })
            await recargar()
            avisar('Datos guardados ✓')
            onListo()
          })
        }
      >
        Guardar mis datos
      </Boton>
    </>
  )
}
