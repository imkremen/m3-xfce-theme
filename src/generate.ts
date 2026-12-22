import { unreadable } from './core/contrast.ts';
import type { Mode, Theme } from './core/design.ts';
import { complete, normalizeSeed } from './core/options.ts';
import { override, readThemeFile, type ThemeFile } from './core/theme-file.ts';
import { tweakValues } from './core/tweaks.ts';
import { styles } from './styles/index.ts';
import { colourName } from './styles/wheel.ts';
import type { Files } from './targets/images.ts';
import { everything, targetNames, targets, type Context, type Place, type TargetName } from './targets/index.ts';
import { preview } from './targets/preview.ts';
import { version } from './version.ts';

/** FNV-1a. It only has to differ between choices. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) h = Math.imul(h ^ byte, 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 6);
}

export interface Made {
  theme: Theme;
  /** The choice as it was understood, for theme.json. */
  file: ThemeFile;
  warnings: string[];
}

/**
 * From a choice to a design. Every choice, and every version of the program, gives another name: GTK and Plasma
 * read a theme again only when its name changes.
 */
export function make(choice: Omit<ThemeFile, 'format'>, mode: Mode, name?: string): Made {
  const warnings: string[] = [];
  const warn = (text: string): void => void warnings.push(text);
  const style = styles.find((one) => one.id === choice.style);
  if (!style) throw new Error(`unknown style "${choice.style}": use ${styles.map((one) => one.id).join(', ')}`);
  const options = complete(style.options, choice.options, warn);
  const design = style.design(options, mode);
  const failed = unreadable(design);
  if (failed.length) throw new Error(`text is hard to read\n  ${failed.join('\n  ')}`);
  const overrides = choice.overrides ?? {};
  const changed = override(design, overrides, warn);
  if (changed !== design) for (const line of unreadable(changed)) warn(line);
  const word = choice.name ?? (options.seed ? colourName(options.seed) : style.title);
  const file: ThemeFile = { format: 1, ...(choice.name ? { name: choice.name } : {}), style: style.id, options, overrides };
  const own = name ?? `${word}-${mode === 'dark' ? 'Dark' : 'Light'}-${hash(JSON.stringify([file, version]))}`;
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(own)) throw new Error(`bad theme name "${own}": use Latin letters, digits, ".", "_" and "-"`);
  return { theme: { ...changed, name: own }, file, warnings };
}

/**
 * The folders of a theme: the theme itself, window frames of other shapes and icons. Its theme.json says how it can be
 * made again, what else the desktop has to do for it, and where every folder goes.
 */
export function folders({ theme, file }: Made, only: readonly TargetName[] = targetNames, context: Partial<Context> = {}): Record<string, Files> {
  const { name, mode, metrics, parts, windowButtons: { side, title } } = theme;
  const made: Record<string, Files> = {
    '': {
      'index.theme': `[Desktop Entry]
Type=X-GNOME-Metatheme
Name=${name}
Comment=${theme.style}, ${theme.origin}
Encoding=UTF-8

[X-GNOME-Metatheme]
GtkTheme=${name}
MetacityTheme=${name}
IconTheme=${name}-Icons
`,
    },
  };
  const places: Record<string, Place> = { '': 'themes' };
  for (const target of only) {
    for (const [suffix, files] of Object.entries(targets[target].folders(theme, { ...everything, ...context }))) {
      made[suffix] = { ...made[suffix], ...files };
      places[suffix] = targets[target].place;
    }
  }
  const window = { side, title, corners: [metrics.windowRadius, metrics.menuRadius, parts.tooltip.radius] };
  made['']!['theme.json'] = `${JSON.stringify({ ...file, mode, version, window, targets: only, folders: places }, null, 1)}\n`;
  return Object.fromEntries(Object.entries(made).map(([suffix, files]) => [name + suffix, files]));
}

/** For tests and tools: a theme from single values. */
export interface Options {
  mode: Mode;
  style?: string;
  name?: string;
  [option: string]: string | number | undefined;
}
export function themeOf({ mode, style = 'material', name, ...given }: Options): Made {
  if (given.seed !== undefined) normalizeSeed(String(given.seed));
  const options = Object.fromEntries(Object.entries(given).filter(([, value]) => value !== undefined));
  const made = make({ style, options }, mode, name);
  if (made.warnings.length) throw new Error(made.warnings.join('\n'));
  return made;
}

/**
 * One answer of the running generator to the window: the preview of a choice, exactly as its theme will look, with
 * its overrides and a colour of one's own. A question is a line of JSON, `{"choice": THEME FILE, "mode": "dark"}`;
 * the answer is one line too, with `error` instead when the choice cannot be made.
 */
export function answer(line: string): string {
  try {
    const { choice, mode } = JSON.parse(line) as { choice: unknown; mode: unknown };
    if (mode !== 'dark' && mode !== 'light') throw new Error('mode must be dark or light');
    const made = make(readThemeFile(JSON.stringify(choice)), mode);
    return JSON.stringify({ ...preview(made.theme), tweaks: tweakValues(made.theme), warnings: made.warnings });
  } catch (error) {
    return JSON.stringify({ error: error instanceof Error ? error.message : String(error) });
  }
}
