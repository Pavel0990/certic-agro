import { Redirect } from 'expo-router';

/**
 * Puerta de entrada. Cuando exista la sesión real de Supabase, aquí se decide
 * entre login, consentimiento, "Actualiza para seguir" y la app.
 */
export default function Entrada() {
  return <Redirect href="/(auth)/login" />;
}
