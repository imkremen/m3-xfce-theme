import { colors, opaque, parts, type Theme } from './components.ts';
import { sizes } from './tokens.ts';

export type Files = Record<string, string | Uint8Array>;

/** Turns an SVG into a PNG of the given width. Node and gjs (src/gjs.ts) have different libraries for it. */
export type Renderer = (svg: string, width: number) => Uint8Array;
let renderer: Renderer | undefined;
export const useRenderer = (chosen: Renderer): void => {
  renderer = chosen;
};

export function png(width: number, height: number, body: string, scale = 1): Uint8Array {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
  if (!renderer) throw new Error('Спершу викличте useRenderer');
  return renderer(svg, width * scale);
}

/** Outline icon on a 24x24 grid, centred on a square canvas. */
function icon(path: string, size: number, canvas: number, color: string): string {
  const offset = (canvas - size) / 2;
  return `<path transform="translate(${offset} ${offset}) scale(${size / 24})" d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** Marks inside check boxes and radio buttons, on a square of 16. */
export function gtkMarks(theme: Theme): Record<'check' | 'dash' | 'dash-accent' | 'radio', string> {
  const c = colors(theme);
  return {
    check: icon('M5 12l5 5 9-10', 12, 16, c.onAccent),
    dash: icon('M6 12h12', 12, 16, c.onAccent),
    'dash-accent': icon('M6 12h12', 10, 16, c.accent),
    radio: `<circle cx="8" cy="8" r="4" fill="${c.accent}"/>`,
  };
}

export function gtkAssets(theme: Theme): Files {
  const scale = sizes(theme.density).mark / 16;
  const files: Files = {};
  for (const [name, body] of Object.entries(gtkMarks(theme))) {
    files[`${name}.png`] = png(16, 16, body, scale);
    files[`${name}@2.png`] = png(16, 16, body, 2 * scale);
  }
  return files;
}

const buttonIcons: Record<string, [path: string, size: number]> = {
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

/**
 * With `square` the frame has plain corners and no outline: picom rounds the whole window,
 * and an outline would break off at each corner. `scale` 2 is for screens with 2x window scaling.
 */
export function xfwm4Files(theme: Theme, square = false, scale = 1): Files {
  const c = colors(theme);
  const { windowButton, closeButton } = parts(theme);
  const files: Files = {};
  const t = sizes(theme.density);
  const middle = t.control / 2;
  const r = t.windowRadius;
  const h = t.bar;
  const f = t.frameWidth;
  const image = (width: number, height: number, body: string): Uint8Array => png(width, height, body, scale);

  for (const [state, fill] of [['active', c.raised], ['inactive', c.base]] as const) {
    const edge = square ? fill : c.line;
    for (let i = 1; i <= 5; i++) {
      files[`title-${i}-${state}.png`] = image(4, h, `<path d="M0 0h4v${h}H0Z" fill="${fill}"/><path d="M0 0h4v1H0Z" fill="${edge}"/>`);
    }
    // xfwm4 cuts the window with a one-bit mask, so the outer edge must not be anti-aliased.
    const corner = square
      ? `<path d="M0 0h${r}v${h}H0Z" fill="${fill}"/>`
      : `<path d="M0 ${h}V${r}A${r} ${r} 0 0 1 ${r} 0V${h}Z" fill="${c.line}" shape-rendering="crispEdges"/>` +
        `<path d="M1 ${h}V${r}A${r - 1} ${r - 1} 0 0 1 ${r} 1V${h}Z" fill="${fill}"/>`;
    files[`top-left-${state}.png`] = image(r, h, corner);
    files[`top-right-${state}.png`] = image(r, h, `<g transform="translate(${r} 0) scale(-1 1)">${corner}</g>`);
    // Sides continue the window background. The outline, if any, is on the outer pixel.
    const side = `<path d="M0 0h${f}v${r}H0Z" fill="${c.window}"/><path d="M0 0h1v${r}H0Z" fill="${square ? c.window : edge}"/>`;
    const base = `<path d="M0 0h${r}v${f}H0Z" fill="${c.window}"/><path d="M0 ${f - 1}h${r}v1H0Z" fill="${square ? c.window : edge}"/>`;
    const bottomLeft = `${base}<path d="M0 0h1v${f}H0Z" fill="${square ? c.window : edge}"/>`;
    const mirror = (width: number, body: string): string => `<g transform="translate(${width} 0) scale(-1 1)">${body}</g>`;
    files[`left-${state}.png`] = image(f, r, side);
    files[`right-${state}.png`] = image(f, r, mirror(f, side));
    files[`bottom-${state}.png`] = image(r, f, base);
    files[`bottom-left-${state}.png`] = image(r, f, bottomLeft);
    files[`bottom-right-${state}.png`] = image(r, f, mirror(r, bottomLeft));
  }

  for (const [name, [path, size]] of Object.entries(buttonIcons)) {
    const look = name === 'close' ? closeButton : windowButton;
    const text = look.rest.fg!;
    const variants = {
      active: [opaque(look.rest.bg!), text],
      inactive: [c.base, c.dim],
      prelight: [opaque(look.hover.bg!), text],
      pressed: [opaque(look.pressed.bg!), text],
    } as const;
    for (const [state, [fill, color]] of Object.entries(variants)) {
      const under = state === 'inactive' ? c.base : c.raised;
      files[`${name}-${state}.png`] = image(
        t.control,
        t.control,
        // The opaque base covers every anti-aliased edge pixel: xfwm4 masks buttons with one bit too.
        `<circle cx="${middle}" cy="${middle}" r="${middle + 0.75}" fill="${under}" shape-rendering="crispEdges"/>` +
          `<circle cx="${middle}" cy="${middle}" r="${middle}" fill="${fill}"/>${icon(path, size, t.control, color)}`,
      );
    }
  }

  files.themerc = `# ${theme.name}: згенеровано з ${theme.seed}, режим ${theme.mode}, палітра ${theme.variant}.
active_text_color=${c.text}
inactive_text_color=${c.dim}
title_shadow_active=false
title_shadow_inactive=false
title_horizontal_offset=${8 * scale}
title_vertical_offset_active=0
title_vertical_offset_inactive=0
button_offset=${4 * scale}
button_spacing=0
full_width_title=true
maximized_offset=0
`;
  return files;
}
