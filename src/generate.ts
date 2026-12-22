import { checkContrast, type Report } from './contrast.ts';
import { colors, type Theme } from './components.ts';
import { header } from './css.ts';
import { gtk2Rc } from './gtk2.ts';
import { gtk3Css } from './gtk3.ts';
import { adwaitaColors, gtk4Css } from './gtk4.ts';
import { iconFiles, iconStyles, type IconStyle } from './icons.ts';
import { tokens, type Density } from './tokens.ts';
import { gtkAssets, xfwm4Files, type Files } from './images.ts';
import { createPalette, normalizeSeed, type Contrast, type Mode, type Tint, type Variant } from './palette.ts';
import { themeName } from './wheel.ts';

export interface Options {
  seed: string;
  mode: Mode;
  variant?: Variant;
  contrast?: Contrast;
  tint?: Tint;
  density?: Density;
  name?: string;
}

export function themeOf(options: Options): { theme: Theme; report: Report } {
  const seed = normalizeSeed(options.seed);
  const { mode, variant = 'tonal', contrast = 'standard', tint = 1, density = 'compact' } = options;
  const name = options.name ?? themeName({ seed, mode, variant, contrast, tint, density });
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) {
    throw new Error(`Некоректна назва «${name}»: дозволено латинські літери, цифри, «.», «_», «-»`);
  }
  const palette = createPalette(seed, mode, variant, contrast, tint);
  const report = checkContrast(palette, contrast === 'high' ? tokens.textContrastHigh : tokens.textContrast);
  const theme: Theme = { name, seed, mode, variant, contrast, density, palette, states: report.states };
  return { theme, report };
}

/** Everything but window frames of other shapes and icons. */
function themeFiles(theme: Theme): Files {
  const { name, seed, mode, variant, contrast } = theme;
  const files: Files = {
    'index.theme': `[Desktop Entry]
Type=X-GNOME-Metatheme
Name=${name}
Comment=Material 3, ${seed}, ${mode}, ${variant}, ${contrast}
Encoding=UTF-8

[X-GNOME-Metatheme]
GtkTheme=${name}
MetacityTheme=${name}
IconTheme=${name}-Icons
`,
    'gtk-2.0/gtkrc': gtk2Rc(theme),
    'gtk-3.0/gtk.css': gtk3Css(theme),
    'gtk-4.0/gtk.css': gtk4Css(theme),
    // libadwaita ignores themes; apply.sh copies this file to ~/.config/gtk-4.0/gtk.css.
    'gtk-4.0/libadwaita.css': header(theme) + adwaitaColors(colors(theme)),
  };
  for (const [file, data] of Object.entries(gtkAssets(theme))) {
    files[`gtk-3.0/assets/${file}`] = data;
    files[`gtk-4.0/assets/${file}`] = data;
  }
  for (const [file, data] of Object.entries(xfwm4Files(theme))) files[`xfwm4/${file}`] = data;
  return files;
}

/** Extra window frames, by the suffix apply.sh adds to the theme name. */
const frameShapes: Record<string, [square: boolean, scale: number]> = { '-Picom': [true, 1], '-xhdpi': [false, 2], '-Picom-xhdpi': [true, 2] };
export const frameNames = Object.keys(frameShapes);
function frameFiles(theme: Theme, suffix: string): Files {
  return Object.fromEntries(Object.entries(xfwm4Files(theme, ...frameShapes[suffix]!)).map(([file, data]) => [`xfwm4/${file}`, data]));
}

export function generate(options: Options): { theme: Theme; report: Report; files: Files; icons: Files; frames: Record<string, Files> } {
  const { theme, report } = themeOf(options);
  return { theme, report, files: themeFiles(theme), icons: iconFiles(theme), frames: Object.fromEntries(frameNames.map((suffix) => [suffix, frameFiles(theme, suffix)])) };
}

/** The folders of a built theme: the theme, window frames and icons. */
export function folders(theme: Theme, styles: readonly IconStyle[] = iconStyles, frames: readonly string[] = frameNames): Record<string, Files> {
  return Object.fromEntries([
    [theme.name, themeFiles(theme)],
    ...frames.map((suffix) => [theme.name + suffix, frameFiles(theme, suffix)]),
    ...styles.map((style) => [`${theme.name}-Icons${style === 'sharp' ? '-Sharp' : ''}`, ownFolder(withoutCopies(iconFiles(theme, style)))]),
  ]) as Record<string, Files>;
}

/** Many names share one drawing. It is written once, and tools/fill-icons.py links the other names to it. */
export function withoutCopies(files: Files): Files {
  const first = new Map<string | Uint8Array, string>();
  const links: Record<string, string> = {};
  const kept: Files = {};
  for (const [path, data] of Object.entries(files)) {
    const folder = dirname(path);
    const seen = [...(first.has(data) ? [first.get(data)!] : [])].find((other) => dirname(other) === folder);
    if (seen && folder !== '.') links[path] = seen.slice(folder.length + 1);
    else {
      first.set(data, path);
      kept[path] = data;
    }
  }
  return { ...kept, 'links.json': JSON.stringify(links) };
}

const dirname = (path: string): string => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '.');

/** FNV-1a over all names and contents, in two halves. It only has to differ between builds. */
function fingerprint(files: Files): string {
  const encoder = new TextEncoder();
  let [a, b] = [0x811c9dc5, 0x01000193];
  for (const path of Object.keys(files).sort()) {
    const data = files[path]!;
    for (const bytes of [encoder.encode(path), typeof data === 'string' ? encoder.encode(data) : data]) {
      for (const byte of bytes) {
        a = Math.imul(a ^ byte, 0x01000193);
        b = Math.imul(b ^ byte, 0x85ebca6b) ^ (b >>> 13);
      }
      a = Math.imul(a ^ 0xff, 0x01000193);
      b = Math.imul(b ^ 0xff, 0x85ebca6b);
    }
  }
  return [a, b].map((half) => (half >>> 0).toString(16).padStart(8, '0')).join('').slice(0, 10);
}

/**
 * GTK merges icon themes of one name from the home folder and /usr/share, folder by folder. With fixed folder names
 * an older system copy would show up between new icons, so every build keeps its icons in a folder named after them.
 */
export function ownFolder(files: Files): Files {
  const build = `v${fingerprint(files)}`;
  const index = String(files['index.theme'])
    .replace(/^Directories=(.*)$/m, (_, dirs: string) => `Directories=${dirs.split(',').map((dir) => `${build}/${dir}`).join(',')}`)
    .replace(/^\[((?:small|scalable|symbolic)\/.*)\]$/gm, `[${build}/$1]`);
  const moved = Object.entries(files).map(([path, data]): [string, string | Uint8Array] => [path.includes('/') ? `${build}/${path}` : path, data]);
  return { ...Object.fromEntries(moved), 'index.theme': index };
}
