import { Hct, hexFromArgb } from '@material/material-color-utilities';
import { densities, type Density } from './tokens.ts';
import { tints, type Contrast, type Mode, type Tint, type Variant } from './palette.ts';

export interface WheelColour {
  /** Part of the theme name. */
  name: string;
  uk: string;
  hue: number;
  seed: string;
}

/** The colours of the mockup keep their exact seeds; they are within three degrees of their place. */
const fixed: Record<string, string> = { Green: '#3A6A20', Blue: '#36618E', Violet: '#6750A4' };

/** 24 hues, 15 degrees apart: neighbours still look different, and a part of the ring is large enough to click. */
export const wheel: WheelColour[] = ([
  ['Raspberry', 'Малиновий'], ['Crimson', 'Карміновий'], ['Red', 'Червоний'], ['Brick', 'Цегляний'],
  ['Orange', 'Помаранчевий'], ['Amber', 'Бурштиновий'], ['Gold', 'Золотий'], ['Yellow', 'Жовтий'],
  ['Olive', 'Оливковий'], ['Green', 'Зелений'], ['Emerald', 'Смарагдовий'], ['Jade', 'Нефритовий'],
  ['Turquoise', 'Бірюзовий'], ['Lagoon', 'Морський'], ['Cyan', 'Ціановий'], ['Azure', 'Блакитний'],
  ['Sky', 'Небесний'], ['Blue', 'Синій'], ['Cobalt', 'Кобальтовий'], ['Indigo', 'Індиго'],
  ['Violet', 'Фіолетовий'], ['Purple', 'Пурпуровий'], ['Magenta', 'Маджента'], ['Pink', 'Рожевий'],
] as const).map(([name, uk], i) => ({ name, uk, hue: i * 15, seed: fixed[name] ?? hexFromArgb(Hct.from(i * 15, 48, 40).toInt()).toUpperCase() }));

export interface Choice {
  seed: string;
  mode: Mode;
  variant: Variant;
  contrast: Contrast;
  tint: Tint;
  density: Density;
}

/** The name says how to build the theme, so nothing else has to be stored. */
export function themeName({ seed, mode, variant, contrast, tint, density }: Choice): string {
  const colour = wheel.find((one) => one.seed === seed)?.name ?? seed.slice(1);
  return `M3-${colour}-${mode === 'dark' ? 'Dark' : 'Light'}${variant === 'vibrant' ? '-Vibrant' : ''}${contrast === 'high' ? '-Contrast' : ''}${tint === 1 ? '' : `-Tint${tint}`}${density === 'comfortable' ? '-Comfortable' : ''}`;
}

export function parseName(name: string): Choice {
  const [, colour, mode, vibrant, contrast, tint, comfortable] = /^M3-([A-Za-z]+|[0-9A-F]{6})-(Dark|Light)(-Vibrant)?(-Contrast)?(?:-Tint(\d))?(-Comfortable)?$/.exec(name) ?? [];
  const seed = wheel.find((one) => one.name === colour)?.seed ?? (/^[0-9A-F]{6}$/.test(colour ?? '') ? `#${colour}` : undefined);
  const strength = tints.find((one) => one === Number(tint ?? 1));
  if (!seed || strength === undefined) throw new Error(`Невідома тема «${name}»: M3-КОЛІР-Dark|Light[-Vibrant][-Contrast][-Tint0|2|3][-Comfortable], КОЛІР: ${wheel.map((one) => one.name).join(', ')} або RRGGBB`);
  return { seed, mode: mode === 'Dark' ? 'dark' : 'light', variant: vibrant ? 'vibrant' : 'tonal', contrast: contrast ? 'high' : 'standard', tint: strength, density: densities[comfortable ? 1 : 0] };
}
