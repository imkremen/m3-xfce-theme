import { Hct, hexFromArgb } from '@material/material-color-utilities';

export interface WheelColour {
  /** Beginning of the theme name; tools/translations.json has it in other languages. */
  name: string;
  hue: number;
  seed: string;
}

/** The colours of the mockup keep their exact seeds; they are within three degrees of their place. */
const fixed: Record<string, string> = { Green: '#3A6A20', Blue: '#36618E', Violet: '#6750A4' };

/** 24 hues, 15 degrees apart: neighbours still look different, and a part of the ring is large enough to click. */
export const wheel: WheelColour[] = ([
  'Raspberry', 'Crimson', 'Red', 'Brick',
  'Orange', 'Amber', 'Gold', 'Yellow',
  'Olive', 'Green', 'Emerald', 'Jade',
  'Turquoise', 'Lagoon', 'Cyan', 'Azure',
  'Sky', 'Blue', 'Cobalt', 'Indigo',
  'Violet', 'Purple', 'Magenta', 'Pink',
] as const).map((name, i) => ({ name, hue: i * 15, seed: fixed[name] ?? hexFromArgb(Hct.from(i * 15, 48, 40).toInt()).toUpperCase() }));

/** The word for a colour in the name of a theme. */
export const colourName = (seed: string): string => wheel.find((one) => one.seed === seed)?.name ?? seed.slice(1);
