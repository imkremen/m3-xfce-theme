import { opaque, plainBorder, sides, type Colour, type Look, type Paint, type Part, type Shadow, type Theme } from '../core/design.ts';

/** Translates the parts of a design into the languages of the toolkits. Knows nothing about particular widgets. */

/** Append a suffix to every selector of a comma-separated list. */
export function each(selector: string, suffix: string): string {
  return selector.split(',').map((s) => s.trim() + suffix).join(', ');
}

/** GTK `min-height` excludes padding and border, so derive it from the outer size. */
export function height(outer: number, padding = 0, border = 0): string {
  return `min-height: ${outer - 2 * (padding + border)}px;`;
}

export const cssColor = (color: Colour): string =>
  typeof color === 'string' ? color : color.alpha === 0 ? 'transparent' : `alpha(${color.color}, ${color.alpha})`;

const px = (value: number): string => (value ? `${value}px` : '0');
const cssShadow = ({ inset, x = 0, y = 0, blur = 0, spread = 0, color }: Shadow): string =>
  `${inset ? 'inset ' : ''}${[x, y, blur, spread].map(px).join(' ')} ${cssColor(color)}`;

export function paint({ bg, fg, border, shadows }: Paint): string {
  return [
    bg && `background-color: ${cssColor(bg)};`,
    fg && `color: ${fg};`,
    border && `border-color: ${typeof border === 'string' ? border : border.join(' ')};`,
    shadows && `box-shadow: ${shadows.map(cssShadow).join(', ') || 'none'};`,
  ].filter(Boolean).join(' ');
}

/** Width of the border: a pixel or nothing. */
export const edge = (part: Part): number => (part.border ? 1 : 0);

/** Size and shape. */
export function box(part: Part): string {
  const [y, right, left] = part.padding;
  const border = edge(part);
  return [
    part.height > 0 && height(part.height, y, border),
    `padding: ${right === left ? (y === right ? `${y}px` : `${y}px ${right}px`) : `${y}px ${right}px ${y}px ${left}px`};`,
    `border: ${part.border ? `1px solid ${sides(part.border)[0]}` : 'none'};${Array.isArray(part.border) ? ` border-color: ${part.border.join(' ')};` : ''}`,
    `border-radius: ${part.radius}px;`,
  ].filter(Boolean).join(' ');
}

/** Line beside or below a selected part. */
export const marker = ({ marker: mark }: Part): string =>
  mark
    ? ` background-image: linear-gradient(${mark.color}, ${mark.color}); background-repeat: no-repeat; ` +
      (mark.side === 'left' ? `background-position: 0 50%; background-size: ${mark.thickness}px ${mark.length}px;` : `background-position: 50% 100%; background-size: ${mark.length}px ${mark.thickness}px;`)
    : '';

/** Square of a button that holds only a picture. */
export const square = (part: Part, size: number): string => `min-width: ${size - 2 * edge(part)}px; ${height(size, 0, edge(part))}`;

/** Buttons of windows, where they have a form of their own. `names` are the selectors of the three that every window has, `above` is the space above and below. */
export function windowButtons({ parts, windowButtons: b, metrics }: Theme, all: string, names: { close: string; minimize: string; maximize: string }, above = 0): string {
  const { windowButton, closeButton, minimizeButton, maximizeButton, barButton } = parts;
  const plain = b.width === metrics.control && b.height === metrics.control && b.radius === barButton.radius;
  if (plain) return look(names.close, closeButton);
  const edges = edge(parts.button);
  const hidden = b.signs === 'hover';
  const one = (selector: string, part: Part): string => {
    const shown = part.rest.fg!;
    return look(selector, hidden ? { rest: { ...part.rest, fg: 'transparent' }, hover: { ...part.hover, fg: part.hover.fg ?? shown }, pressed: { ...part.pressed, fg: part.pressed.fg ?? shown } } : part) +
      (part.inactive ? `${each(selector, ':backdrop:not(:hover)')} { ${paint({ ...part.inactive.rest, fg: hidden ? 'transparent' : part.inactive.rest.fg! })} }\n` : '');
  };
  return `
${all} { min-width: ${b.width - 2 * edges}px; ${height(b.height, 0, edges)} padding: 0; margin: ${px(above)} ${b.gap / 2}px; border-radius: ${b.radius}px; }
${look(all, windowButton)}${one(names.close, closeButton)}${one(names.minimize, minimizeButton)}${one(names.maximize, maximizeButton)}`;
}

/** Colours in every state. */
export function look(selector: string, { rest, hover, pressed }: Look): string {
  const rule = (suffix: string, state: Paint): string => (paint(state) ? `${each(selector, suffix)} { ${paint(state)} }\n` : '');
  return `\n${rule('', rest)}${rule(':hover', hover)}${rule(':active', pressed)}`;
}

/** A field with an error stays red while it has the focus. */
export const errorFocus = (state: string, { surfaces, metrics }: Theme): string =>
  `${each('entry.error, spinbutton.error', state)} { border-color: ${surfaces.error}; box-shadow: inset 0 0 0 ${metrics.focusWidth + 1}px ${surfaces.error}; }`;

/** Progress in a cell of a table. On a selected row, which can have the colour of the bar, it lies on the ground of the list. */
export const cellProgress = ({ surfaces: c }: Theme): string => {
  const chosen = (name: string): string => `treeview.view.${name}:selected, treeview.view.${name}:selected:hover, treeview.view.${name}:selected:backdrop, treeview.view.${name}:selected:backdrop:hover`;
  return `treeview.view.progressbar { border-radius: 2px; background-color: ${c.accent}; color: ${c.onAccent}; }
treeview.view.trough { border-radius: 2px; background-color: ${c.track}; }
${chosen('trough')} { background-color: ${c.list}; background-image: none; color: ${c.text}; }
${chosen('progressbar')} { background-color: ${c.accent}; background-image: none; color: ${c.onAccent}; box-shadow: inset 0 0 0 1px ${c.list}; }`;
};

/** Fade only the given properties; GTK skips this when animations are turned off in the system. */
export function fade(milliseconds: number, ...properties: string[]): string {
  return `transition: ${properties.map((p) => `${p} ${milliseconds}ms ease-out`).join(', ')};`;
}

/**
 * Focus marks: GTK 3 has them always set and draws them for the keyboard only, GTK 4 has a state for that.
 * GTK 3 needs the radius of the outer side of the line; GTK 4 takes it from the border-radius of the part.
 */
export function focus(toolkit: 3 | 4, selector: string, part: Part, { surfaces, metrics, focusInner }: Theme): string {
  const { focusWidth: width } = metrics;
  const color = typeof part.focus === 'string' && part.focus !== 'ring' ? surfaces.accent : surfaces.focus;
  if (typeof part.focus === 'string') {
    const line = {
      ring: `box-shadow: inset 0 0 0 ${width}px ${color};`,
      // Together with the border at the bottom.
      underline: `border-bottom-color: ${color}; box-shadow: inset 0 -${width - 1}px 0 0 ${color};`,
      glow: `border-color: ${color}; box-shadow: 0 0 0 ${width}px alpha(${color}, 0.5);`,
    }[part.focus];
    return `${each(selector, toolkit === 3 ? ':focus' : ':focus-within')} { ${line} }`;
  }
  return toolkit === 3
    ? `${selector} { outline-offset: ${part.focus}px; -gtk-outline-radius: ${Math.max(part.radius + part.focus + width, 0)}px; }`
    : `${each(selector, ':focus-visible')} { outline: ${width}px solid ${color}; outline-offset: ${part.focus}px;${focusInner && part.focus > 0 ? ` box-shadow: 0 0 0 ${part.focus}px ${focusInner};` : ''} }`;
}

/** Colours of one GTK 2 style. `base` is for parts that GTK 2 paints as text areas. */
export function rcColors(part: Part, disabled: Paint, area: 'bg' | 'base' = 'bg'): string {
  const text = area === 'bg' ? 'fg' : 'text';
  const states: [string, Paint | undefined][] = [
    ['NORMAL', part.rest],
    ['PRELIGHT', { ...part.rest, ...part.hover }],
    ['ACTIVE', { ...part.rest, ...part.pressed }],
    ['SELECTED', part.selected?.rest],
    ['INSENSITIVE', disabled],
  ];
  const lines = states.flatMap(([name, state]) => [
    state?.bg && `  ${area}[${name}] = "${opaque(state.bg)}"`,
    state?.fg && `  ${text}[${name}] = "${state.fg}"`,
  ]);
  return lines.filter(Boolean).join('\n');
}

/** Murrine draws the border itself; it takes one colour for all sides. */
export const rcBorder = ({ border, rest }: Part): string => {
  const color = border && plainBorder(border, opaque(rest.bg!));
  return color ? `\n    border_colors = {"${color}", "${color}"}` : '';
};

/** The same with sizes: GTK 2 adds these margins to its own. */
export function rc(part: Part, disabled: Paint, area: 'bg' | 'base' = 'bg'): string {
  const [y, x] = part.padding;
  return `  xthickness = ${Math.round(x / 2)}\n  ythickness = ${Math.max(y + 1, 4)}\n${rcColors(part, disabled, area)}`;
}

/** Thunar multiplies icons by the background colour, so the visible colour is an image. */
export const flood = (color: Colour | undefined): string => `background-color: #FFFFFF; background-image: linear-gradient(${cssColor(color!)}, ${cssColor(color!)});`;
