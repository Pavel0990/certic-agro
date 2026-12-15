import Svg, { Circle, Path } from 'react-native-svg';

import { colores } from '@/theme';

// Los tres primeros trazos vienen tal cual del prototipo. Los demás siguen su
// mismo estilo: lienzo 24x24, trazo de 2, puntas redondeadas.
const TRAZOS = {
  atras: ['M15 6l-6 6 6 6'],
  check: ['M20 6 9 17l-5-5'],
  hoja: ['M5 19c0-8 5-13 14-14-1 9-6 14-14 14z', 'M5 19 13 11'],
  reloj: ['M12 7v5l3 2'],
  aviso: ['M12 8v5', 'M12 16.5v.5'],
  casa: ['M4 11l8-6 8 6v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z'],
  mapa: ['M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z', 'M9 4v14', 'M15 6v14'],
  lista: ['M8 6h12', 'M8 12h12', 'M8 18h12', 'M4 6h.01', 'M4 12h.01', 'M4 18h.01'],
  dinero: [
    'M12 5v14',
    'M15.5 8.5a3 3 0 0 0-3-1.5h-1a2.5 2.5 0 0 0 0 5h1a2.5 2.5 0 0 1 0 5h-1a3 3 0 0 1-3-1.5',
  ],
  persona: ['M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M5 20c0-3.5 3-6 7-6s7 2.5 7 6'],
  compartir: [
    'M8 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
    'M20 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
    'M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
    'M7.8 11 16.2 7',
    'M7.8 13l8.4 4',
  ],
  mas: ['M12 5v14', 'M5 12h14'],
} as const;

export type NombreIcono = keyof typeof TRAZOS;

type Props = {
  nombre: NombreIcono;
  tamano?: number;
  color?: string;
  /** El reloj y el aviso llevan un círculo alrededor del trazo. */
  relleno?: boolean;
};

export function Icono({ nombre, tamano = 22, color = colores.tinta, relleno = false }: Props) {
  const conCirculo = nombre === 'reloj' || nombre === 'aviso' || relleno;

  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 24 24" fill="none">
      {conCirculo ? <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} /> : null}
      {TRAZOS[nombre].map((d) => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
