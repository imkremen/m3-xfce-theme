import type { Theme } from '../core/design.ts';

export type Files = Record<string, string | Uint8Array>;

/** Turns an SVG into a PNG of the given width. Node and gjs (src/hosts/gjs.ts) have different libraries for it. */
export type Renderer = (svg: string, width: number) => Uint8Array;
let renderer: Renderer | undefined;
export const useRenderer = (chosen: Renderer): void => {
  renderer = chosen;
};

export function png(width: number, height: number, body: string, scale = 1): Uint8Array {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
  if (!renderer) throw new Error('call useRenderer first');
  return renderer(svg, width * scale);
}

/** Outline icon on a 24x24 grid, in the middle of a canvas. */
export function icon(path: string, size: number, canvas: number | [width: number, height: number], color: string, width = 2): string {
  const [x, y] = (typeof canvas === 'number' ? [canvas, canvas] : canvas).map((side) => (side - size) / 2) as [number, number];
  return `<path transform="translate(${x} ${y}) scale(${size / 24})" d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** Arrow of a list that opens over its button. */
export const upAndDown = 'M7 9l5-5 5 5M7 15l5 5 5-5';

/** Marks inside check boxes and radio buttons, on a square of 16. */
export function gtkMarks(theme: Theme): Record<'check' | 'dash' | 'dash-accent' | 'radio', string> & { both?: string } {
  // In a filled button the dot has the colour of text on it, in an empty one that of its outline.
  const dot = theme.parts.radio.selected!.rest.fg ?? theme.surfaces.accent;
  const { surfaces: c, forms } = theme;
  return {
    check: icon('M5 12l5 5 9-10', 12, 16, c.onAccent, forms.tick),
    dash: forms.mixed === 'square' ? `<rect x="4" y="4" width="8" height="8" rx="1" fill="${c.accentText}"/>` : icon('M6 12h12', 12, 16, c.onAccent, forms.tick),
    'dash-accent': icon('M6 12h12', 10, 16, dot),
    radio: `<circle cx="8" cy="8" r="${forms.dot / 2}" fill="${dot}"/>`,
    ...(forms.popupArrow === 'both' ? { both: icon(upAndDown, 16, 16, theme.parts.dropdown.rest.fg!) } : {}),
  };
}

export function gtkAssets(theme: Theme): Files {
  const scale = theme.metrics.mark / 16;
  const files: Files = {};
  for (const [name, body] of Object.entries(gtkMarks(theme))) {
    files[`${name}.png`] = png(16, 16, body, scale);
    files[`${name}@2.png`] = png(16, 16, body, 2 * scale);
  }
  return files;
}

export const buttonIcons: Record<string, [path: string, size: number]> = {
  hide: ['M6 12h12', 16],
  maximize: ['M6 6h12v12H6Z', 14],
  'maximize-toggled': ['M4 9h11v11H4ZM9 9V4h11v11h-5', 14],
  close: ['M6 6l12 12M18 6L6 18', 14],
  shade: ['M5 15l7-7 7 7', 14],
  'shade-toggled': ['M5 9l7 7 7-7', 14],
  stick: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', 14],
  'stick-toggled': ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z', 14],
  menu: ['M4 6h16M4 12h16M4 18h16', 14],
};

/** Arrows of drop-down lists, branches and scrolling. */
export const chevrons: Record<string, string> = { up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7' };

/** The buttons of a window inside a Qt program, by their names in Kvantum. */
export const windowSigns: Record<string, string> = Object.fromEntries(
  [['close', 'close'], ['maximize', 'maximize'], ['restore', 'maximize-toggled'], ['minimize', 'hide'], ['shade', 'shade'], ['menu', 'menu']].map(([name, ours]) => [name, buttonIcons[ours!]![0]]),
);
