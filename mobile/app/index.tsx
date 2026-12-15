import { StyleSheet, Text, View } from 'react-native';

// Pantalla provisional: solo comprueba que el andamiaje arranca.
// La etapa 4 la reemplaza por la navegación real.
export default function Inicio() {
  return (
    <View style={estilos.centro}>
      <Text style={estilos.titulo}>CERTIC AGRO</Text>
      <Text style={estilos.nota}>Andamiaje listo</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEEEEC',
    gap: 8,
  },
  titulo: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    color: '#111111',
  },
  nota: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 16,
    color: '#5A5A57',
  },
});
