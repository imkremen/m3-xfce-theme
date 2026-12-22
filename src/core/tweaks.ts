import type { Design } from './design.ts';

/**
 * Single places of the design that the window lets the user change, whatever the style: the third level of its
 * settings, hidden at first. A tweak is one number for several places that belong together, so that buttons do not
 * get two shapes. In the theme file it is only a list of overrides, which a style or a target never sees.
 */
export interface Tweak {
  key: string;
  /** English, as translations.json has it. */
  title: string;
  paths: readonly string[];
  min: number;
  max: number;
}

const radius = (...parts: string[]): string[] => parts.map((part) => `parts.${part}.radius`);

/** Corners: up to half the height of a small control is enough, more looks the same. */
export const tweaks: readonly Tweak[] = [
  { key: 'buttons', title: 'Buttons', paths: ['metrics.buttonRadius', ...radius('button', 'primaryButton', 'dangerButton', 'flatButton', 'outlinedButton', 'dropdown')], min: 0, max: 16 },
  { key: 'fields', title: 'Fields', paths: ['metrics.fieldRadius', ...radius('field', 'fieldButton')], min: 0, max: 16 },
  { key: 'menus', title: 'Menus', paths: ['metrics.menuRadius', ...radius('menu')], min: 0, max: 16 },
  { key: 'windows', title: 'Windows', paths: ['metrics.windowRadius'], min: 0, max: 24 },
];

/** The value of each tweak in a design: that of its first place. */
export function tweakValues(design: Design): Record<string, number> {
  const at = (path: string): unknown => path.split('.').reduce<unknown>((place, key) => (place as Record<string, unknown> | undefined)?.[key], design);
  return Object.fromEntries(tweaks.map(({ key, paths }) => [key, Number(at(paths[0]!))]));
}

/** The overrides that set a tweak to a value. */
export const tweakOverrides = ({ paths }: Tweak, value: number): Record<string, number> => Object.fromEntries(paths.map((path) => [path, value]));
