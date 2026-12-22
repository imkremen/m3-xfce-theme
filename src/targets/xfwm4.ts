import { opaque, type Part, type Theme } from '../core/design.ts';
import { buttonIcons, icon, png, type Files } from './images.ts';

/**
 * With `square` the frame has plain corners and no outline: picom rounds the whole window,
 * and an outline would break off at each corner. `scale` 2 is for screens with 2x window scaling.
 */
export function xfwm4Files(theme: Theme, square = false, scale = 1): Files {
  const c = theme.surfaces;
  const { windowButton, closeButton, minimizeButton, maximizeButton } = theme.parts;
  const files: Files = {};
  const t = theme.metrics;
  const r = t.windowRadius;
  const h = t.bar;
  const f = t.frameWidth;
  const image = (wide: number, high: number, body: string): Uint8Array => png(wide, high, body, scale);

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

  const { width, height, radius, gap, offset, signs } = theme.windowButtons;
  const shapes: Partial<Record<string, Part>> = { close: closeButton, hide: minimizeButton, maximize: maximizeButton, 'maximize-toggled': maximizeButton };
  // The space between buttons is a part of their pictures, so the whole height of the title bar can be clicked.
  const [w, tall] = [width + gap, gap ? h - 2 : height];
  const [x, y] = [gap / 2, (tall - height) / 2];
  for (const [name, [path, size]] of Object.entries(buttonIcons)) {
    const look = shapes[name] ?? windowButton;
    const text = look.rest.fg!;
    const quiet = look.inactive?.rest;
    const variants = {
      active: [look.rest.bg!, text],
      inactive: [quiet?.bg ?? c.base, quiet?.fg ?? c.dim],
      prelight: [look.hover.bg!, look.hover.fg ?? text],
      pressed: [look.pressed.bg!, look.pressed.fg ?? text],
    } as const;
    for (const [state, [fill, color]] of Object.entries(variants)) {
      const under = state === 'inactive' ? c.base : c.raised;
      const sign = signs === 'always' || !shapes[name] || state === 'prelight' || state === 'pressed';
      // The opaque base covers every anti-aliased edge pixel: xfwm4 masks buttons with one bit too.
      const base = gap || radius * 2 < width
        ? `<path d="M0 0h${w}v${tall}H0Z" fill="${under}"/>`
        : `<circle cx="${radius}" cy="${radius}" r="${radius + 0.75}" fill="${under}" shape-rendering="crispEdges"/>`;
      files[`${name}-${state}.png`] = image(w, tall,
        `${base}<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${opaque(fill)}"/>${sign ? icon(path, signs === 'hover' ? size - 4 : size, [w, tall], color) : ''}`);
    }
  }

  // A button without space around it would lie on the rounded corner of a frame that nobody else rounds.
  const edgeOffset = square || radius ? offset : Math.max(offset, r / 2);
  files.themerc = `# ${theme.name}: generated from ${theme.origin}.
active_text_color=${c.text}
inactive_text_color=${c.dim}
title_shadow_active=false
title_shadow_inactive=false
title_horizontal_offset=${8 * scale}
title_vertical_offset_active=0
title_vertical_offset_inactive=0
button_offset=${edgeOffset * scale}
button_spacing=0
full_width_title=true
maximized_offset=0
`;
  return files;
}
