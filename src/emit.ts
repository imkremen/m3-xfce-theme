import { opaque, type Layer, type Look, type Paint, type Part } from './components.ts';
import { tokens as t } from './tokens.ts';

/** Translates parts from components.ts into the languages of the toolkits. Knows nothing about particular widgets. */

/** Append a suffix to every selector of a comma-separated list. */
export function each(selector: string, suffix: string): string {
  return selector.split(',').map((s) => s.trim() + suffix).join(', ');
}

/** GTK `min-height` excludes padding and border, so derive it from the outer size. */
export function height(outer: number, padding = 0, border = 0): string {
  return `min-height: ${outer - 2 * (padding + border)}px;`;
}

const cssColor = (color: string | Layer): string =>
  typeof color === 'string' ? color : color.alpha === 0 ? 'transparent' : `alpha(${color.color}, ${color.alpha})`;

export function paint({ bg, fg, ring, halo }: Paint): string {
  const shadows = [halo && `0 0 0 ${t.halo}px ${cssColor(halo)}`, ring && `inset 0 0 0 ${t.markOutline}px ${ring}`].filter(Boolean);
  return [
    bg && `background-color: ${cssColor(bg)};`,
    fg && `color: ${fg};`,
    shadows.length > 0 && `box-shadow: ${shadows.join(', ')};`,
  ].filter(Boolean).join(' ');
}

/** Size and shape. */
export function box(part: Part): string {
  const [y, right, left] = part.padding;
  const border = part.border ? 1 : 0;
  return [
    part.height > 0 && height(part.height, y, border),
    `padding: ${right === left ? (y === right ? `${y}px` : `${y}px ${right}px`) : `${y}px ${right}px ${y}px ${left}px`};`,
    `border: ${part.border ? `1px solid ${part.border}` : 'none'};`,
    `border-radius: ${part.radius}px;`,
  ].filter(Boolean).join(' ');
}

/** Colours in every state. */
export function look(selector: string, { rest, hover, pressed }: Look): string {
  const rule = (suffix: string, state: Paint): string => (paint(state) ? `${each(selector, suffix)} { ${paint(state)} }\n` : '');
  return `\n${rule('', rest)}${rule(':hover', hover)}${rule(':active', pressed)}`;
}

/** Fade only the given properties; GTK skips this when animations are turned off in the system. */
export function fade(milliseconds: number, ...properties: string[]): string {
  return `transition: ${properties.map((p) => `${p} ${milliseconds}ms ease-out`).join(', ')};`;
}

/**
 * Focus marks: GTK 3 has them always set and draws them for the keyboard only, GTK 4 has a state for that.
 * GTK 3 needs the radius of the outer side of the line; GTK 4 takes it from the border-radius of the part.
 */
export function focus(toolkit: 3 | 4, selector: string, part: Part, color: string): string {
  if (part.focus === 'ring') return `${each(selector, toolkit === 3 ? ':focus' : ':focus-within')} { box-shadow: inset 0 0 0 ${t.focusWidth}px ${color}; }`;
  return toolkit === 3
    ? `${selector} { outline-offset: ${part.focus}px; -gtk-outline-radius: ${Math.max(part.radius + part.focus + t.focusWidth, 0)}px; }`
    : `${each(selector, ':focus-visible')} { outline: ${t.focusWidth}px solid ${color}; outline-offset: ${part.focus}px; }`;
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

/** The same with sizes: GTK 2 adds these margins to its own. */
export function rc(part: Part, disabled: Paint, area: 'bg' | 'base' = 'bg'): string {
  const [y, x] = part.padding;
  return `  xthickness = ${Math.round(x / 2)}\n  ythickness = ${Math.max(y + 1, 4)}\n${rcColors(part, disabled, area)}`;
}
