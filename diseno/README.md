# CERTIC AGRO · Diseño (UI)

**Ver e interactuar:** https://claude.ai/artifact/B2aC9PPKjJ8moGodYzQb8T
(canvas con todas las pantallas; el **Prototipo funcional del MVP** se abre con Play).

Esta carpeta guarda una **copia de referencia** de esas pantallas para Claude Code. No se abren solas en el navegador: usan el formato del canvas. Sirven para copiar **colores, tamaños, textos, estados y comportamiento exactos** al construir la app en React Native.

## Qué usar para el MVP
| Archivo | Para qué |
|---|---|
| `pantallas/PrototipoMVP.dc.html` | **Comportamiento de referencia del MVP**: PIN, agenda con recurrencia, nueva labor, gastos / cosechas / ventas, resumen, modo sin señal, estados de guardado, conflicto, cerrar sesión seguro, animaciones. Su bloque `<script>` describe la lógica de cada botón |
| `pantallas/Login`, `NuevaFinca`, `Agenda`, `NuevaLabor`, `Finanzas`, `Revision`, `Perfil` | Pantallas del MVP con el diseño final |
| `pantallas/Main.dc.html` | Sistema visual: colores, tipografía (solo Plus Jakarta Sans, sin cursiva), componentes |

## Para después del MVP (no construir todavía)
`Onboarding`, `Inicio` (versión con clima), `Fincas` (mapa), `Finca`, `Tarea` (QR), `Mercado` y todas las `PC*` (web).

## Reglas al pasar a React Native
- Los valores salen del diseño: fondo #EEEEEC, tarjetas #FFFFFF con radio 28, botones negros tipo píldora de 56 px, verde #1E6B3F, lima #C9F05B solo para lo seleccionado.
- Las animaciones del prototipo (entrada de pantalla, botón que se hunde al tocar, aviso que sube) se hacen con `react-native-reanimated` o `Animated`, y deben **respetar "reducir movimiento"** del teléfono.
- Los datos del prototipo (Ramón, montos, fincas) son **de ejemplo**: nunca van en el código final.
- Si el canvas cambia, se vuelve a copiar aquí. **El canvas manda.**
