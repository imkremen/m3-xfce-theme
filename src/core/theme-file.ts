import type { Design } from './design.ts';

/** The choice of the user, as it is stored and shared. It is only data, so a file from someone else is safe to open. */
export interface ThemeFile {
  format: 1;
  /** Beginning of the name of the theme. Without it the colour gives the name. */
  name?: string;
  style: string;
  options: Record<string, unknown>;
  /** Single places of the design by their path, such as "metrics.menuRadius" or "surfaces.accent". */
  overrides?: Record<string, unknown>;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

export function readThemeFile(text: string): ThemeFile {
  const data: unknown = JSON.parse(text);
  if (!isObject(data) || data.format !== 1) throw new Error('not a theme file of format 1');
  const { name, style = 'material', options = {}, overrides = {} } = data;
  if (typeof style !== 'string' || !isObject(options) || !isObject(overrides)) throw new Error('the theme file has a wrong style, options or overrides');
  if (name !== undefined && (typeof name !== 'string' || !/^[A-Za-z0-9]{1,40}$/.test(name))) throw new Error('the name in the theme file can have only Latin letters and digits');
  return { format: 1, ...(name === undefined ? {} : { name }), style, options, overrides };
}

/** The design with some places changed. Only numbers and colours that are there can be changed, so nothing else gets into the files. */
export function override(design: Design, overrides: Record<string, unknown> = {}, warn: (text: string) => void = () => {}): Design {
  if (Object.keys(overrides).length === 0) return design;
  const changed = structuredCopy(design);
  for (const [path, value] of Object.entries(overrides)) {
    const keys = path.split('.');
    const last = keys.pop()!;
    let place: unknown = changed;
    for (const key of keys) place = (isObject(place) || Array.isArray(place)) && Object.hasOwn(place, key) ? (place as Record<string, unknown>)[key] : undefined;
    const old = (isObject(place) || Array.isArray(place)) && Object.hasOwn(place, last) ? (place as Record<string, unknown>)[last] : undefined;
    const number = typeof old === 'number' && typeof value === 'number' && value >= (last === 'focus' ? -20 : 0) && value <= 1000;
    const colour = typeof old === 'string' && /^#[0-9A-Fa-f]{6}$/.test(old) && typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);
    if (number || colour) (place as Record<string, unknown>)[last] = value;
    else warn(`cannot change "${path}" to ${JSON.stringify(value)}`);
  }
  return changed;
}

/** Parts share objects with each other; the copy does not. gjs has no structuredClone. */
const structuredCopy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
