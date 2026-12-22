import { Hct, hexFromArgb, argbFromHex } from '@material/material-color-utilities';
import { contrast, minimum, overlay } from '../core/colour.ts';
import { opaque, type Colour, type IconLooks, type Look, type Metrics, type Mode, type Paint, type Part, type PartName, type Parts, type Surfaces } from '../core/design.ts';
import type { Option } from '../core/options.ts';

/** What the styles with grey surfaces and one accent have in common. Each of them changes the parts that make it different. */

export const flatOptions: Option[] = [
  { key: 'seed', type: 'colour', title: 'Colour', default: '#36618E' },
  { key: 'density', type: 'choice', title: 'Buttons and rows', values: [{ value: 'compact', title: 'Normal' }, { value: 'comfortable', title: 'Large, for touch' }], default: 'compact', sizes: true },
  { key: 'contrast', type: 'switch', title: 'High contrast', off: 'standard', on: 'high', default: 'standard' },
];

/** A colour of the hue of the seed. Grey seeds stay grey, others are at least as colourful as `chroma`. */
export function toneOf(seed: string, tone: number, chroma: number): string {
  const source = Hct.fromInt(argbFromHex(seed));
  return hexFromArgb(Hct.from(source.hue, source.chroma < 8 ? source.chroma : Math.max(source.chroma, chroma), tone).toInt()).toUpperCase();
}

/** The colour, moved towards another one until it can be read on every ground. */
export function reach(color: string, grounds: string[], wanted: number, towards: string): string {
  for (let step = 0; step < 1; step += 0.02) {
    const moved = overlay(color, towards, step);
    if (grounds.every((ground) => contrast(moved, ground) >= wanted)) return moved;
  }
  return towards;
}

/** Black or white, whichever is seen better. */
export const onto = (fill: string): string => (contrast(fill, '#FFFFFF') >= contrast(fill, '#000000') ? '#FFFFFF' : '#000000');

/** The strongest mix up to the wanted one that keeps the text readable. */
function fit(bg: string, mix: string, fg: string, wanted: number, minimal: number): number {
  let percent = Math.round(wanted * 100);
  while (percent > 0 && contrast(overlay(bg, mix, percent / 100), fg) < minimal) percent--;
  return percent / 100;
}

/** A filled part. Under the pointer it goes towards its text, or towards `mix`. */
export function solid(bg: string, fg: string, readable: number, [hover, pressed]: [number, number] = [0.08, 0.16], mix = fg): Look {
  const state = (wanted: number): Paint => ({ bg: overlay(bg, mix, fit(bg, mix, fg, wanted, readable)) });
  return { rest: { bg, fg }, hover: state(hover), pressed: state(pressed) };
}

/** A part without a ground of its own: it gets one only under the pointer. */
export function clear(over: string, fg: string, tint: string, readable: number, [hover, pressed]: [number, number]): Look {
  const layer = (alpha: number): Colour => ({ color: tint, alpha, over });
  return { rest: { bg: layer(0), fg }, hover: { bg: layer(fit(over, tint, fg, hover, readable)) }, pressed: { bg: layer(fit(over, tint, fg, pressed, readable)) } };
}

export const bordered = ({ rest, ...states }: Look, border: Paint['border']): Look => ({ rest: { ...rest, border: border! }, ...states });

/** Message colours that keep their hue in every theme and can be read on all grounds and under their own text. */
export function messages(colors: { error: string; success: string; warning: string }, grounds: string[], readable: number, ink: string): Pick<Surfaces, 'error' | 'onError' | 'success' | 'onSuccess' | 'warning' | 'onWarning'> {
  const [error, success, warning] = [colors.error, colors.success, colors.warning].map((color) => reach(color, [...grounds, ink === '#000000' ? '#FFFFFF' : '#000000'], readable, ink)) as [string, string, string];
  return { error, onError: onto(error), success, onSuccess: onto(success), warning, onWarning: onto(warning) };
}

export function flatIcons(c: Surfaces, seed: string, mode: Mode): IconLooks {
  const tile = { bg: toneOf(seed, mode === 'dark' ? 28 : 90, 24), mark: toneOf(seed, mode === 'dark' ? 92 : 20, 24) };
  return {
    outline: c.text,
    badge: c.accentText,
    logo: { text: c.text, detail: c.line, share: [1, 1, 0.8, 0.25] },
    folder: { bg: c.accent, mark: c.onAccent, tab: overlay(c.accent, c.text, 0.35) },
    tile,
    page: { ...tile, corner: c.accent },
    error: { bg: c.error, mark: c.onError, outline: c.error },
    warning: { bg: c.warningBand, mark: c.onWarningBand, outline: c.warning },
  };
}

/** The choices from which most parts follow. */
export interface Kit {
  surfaces: Surfaces;
  metrics: Metrics;
  readable: number;
  /** Opacity of the text colour over a part under the pointer and pressed. */
  touch: [number, number];
  button: Look;
  primary: Look;
  danger: Look;
  field: Look;
  /** Selected row, and the same in a window without focus. */
  chosen: Look;
  unfocused: Look;
  /** Switched on button of a toolbar. */
  toggled: Look;
  /** Item of a menu under the pointer. */
  menuGround: string;
  /** Border of buttons and fields; `clearBorder` goes to parts that have none but look like buttons. */
  border?: Paint['border'];
  focus: Part['focus'];
  fieldFocus: Part['focus'];
}

export function flatParts(kit: Kit): Parts {
  const { surfaces: c, metrics: t, readable, touch, border } = kit;
  // A border that only changes its colour keeps the size of the button.
  const bare = (look: Look): Look => (border ? bordered(look, 'transparent') : look);
  const subtle = (over: string, fg = c.text): Look => bare(clear(over, fg, c.text, readable, touch));
  const edges = border ? { border } : {};
  const y = border ? 2 : 3;
  const control = { height: t.control, padding: [y, t.buttonPadding, t.buttonPadding] as Part['padding'], radius: t.buttonRadius, focus: kit.focus, ...edges };
  const inside = -t.focusWidth;
  const list = { height: t.control, padding: [0, 0, 0] as Part['padding'], focus: inside };
  const round = { height: t.mark, padding: [0, 0, 0] as Part['padding'], focus: t.focusOffset };
  const still: Look = { rest: {}, hover: {}, pressed: {} };
  const titleButton = { ...control, padding: [0, 0, 0] as Part['padding'], ...subtle(c.raised) };
  const line = { inset: true, spread: t.markOutline, color: c.outline };
  const empty: Look = {
    rest: { bg: c.list, fg: c.onAccent, shadows: [line] },
    hover: { bg: overlay(c.list, c.text, touch[0]) },
    pressed: { bg: overlay(c.list, c.text, touch[1]) },
  };
  const ground = solid(opaque(kit.field.rest.bg!), c.dim, readable, [0.03, 0.03], c.text);
  const arrow = kit.field.rest.border ? bordered(ground, kit.field.rest.border) : ground;
  const on: Look = { rest: { bg: c.accent, fg: c.onAccent, shadows: [] }, hover: { bg: kit.primary.hover.bg! }, pressed: { bg: kit.primary.pressed.bg! } };

  return {
    button: { ...control, ...kit.button, selected: kit.primary },
    primaryButton: { ...control, ...kit.primary },
    dangerButton: { ...control, ...kit.danger },
    flatButton: { ...control, ...subtle(c.window, c.accentText), selected: kit.toggled },
    barButton: { ...control, ...subtle(c.window), selected: kit.toggled },
    menuButton: { ...control, ...subtle(c.window, c.accentText), selected: kit.toggled },
    outlinedButton: { ...control, ...edges, border: border ?? c.line, padding: [2, t.buttonPadding, t.buttonPadding], ...kit.button, selected: kit.toggled, focus: -4 },
    dropdown: { ...control, border: border ?? c.line, padding: [2, t.itemPadding, t.buttonPadding], ...kit.button },
    windowButton: titleButton,
    closeButton: titleButton,
    minimizeButton: titleButton,
    maximizeButton: titleButton,
    field: { ...control, padding: [2, t.fieldPadding, t.fieldPadding], radius: t.fieldRadius, ...kit.field, focus: kit.fieldFocus },
    fieldButton: { ...control, padding: [2, t.itemPadding, t.itemPadding], radius: t.fieldRadius, ...arrow, focus: inside },
    checkRow: { height: t.control, padding: [0, 4, 4], radius: t.fieldRadius, ...subtle(c.window), focus: -1 },
    check: { ...round, radius: 4, ...empty, selected: on },
    radio: { ...round, radius: t.mark / 2, ...empty, selected: on },
    switch: { height: t.switch.height, padding: [0, 0, 0], radius: t.switch.height / 2, ...empty, selected: { ...on, rest: { bg: c.accent } }, focus: t.focusOffset },
    switchHandle: { height: t.switch.handle, padding: [0, 0, 0], radius: t.switch.handle / 2, ...still, rest: { bg: c.outline }, selected: { ...still, rest: { bg: c.onAccent } }, focus: 1 },
    slider: { ...round, radius: t.mark / 2, ...still, rest: { bg: c.accent } },
    scrollbar: { height: t.scroll.area, padding: [0, 0, 0], radius: t.scroll.area / 2, rest: { bg: c.outline }, hover: { bg: c.dim }, pressed: { bg: c.dim }, focus: 0 },
    tab: { ...list, padding: [0, t.buttonPadding, t.buttonPadding], radius: t.buttonRadius, ...clear(c.window, c.text, c.text, readable, touch), selected: kit.toggled },
    row: { ...list, radius: t.fieldRadius, ...clear(c.list, c.text, c.text, readable, touch), selected: kit.chosen, inactive: kit.unfocused },
    cell: { ...list, radius: t.fieldRadius, ...clear(c.list, c.text, c.text, readable, touch), selected: kit.chosen, inactive: kit.unfocused },
    sidebarRow: { ...list, radius: t.fieldRadius, ...clear(c.window, c.text, c.text, readable, touch), selected: kit.toggled, inactive: kit.unfocused },
    columnHeader: { ...control, padding: [y, t.itemPadding, t.itemPadding], radius: 0, ...bare(solid(c.window, c.dim, readable, [touch[0] / 2, touch[0]], c.text)), focus: inside },
    menuItem: { ...list, padding: [3, t.itemPadding, t.itemPadding], radius: t.fieldRadius, ...clear(kit.menuGround, c.text, c.text, readable, touch), selected: kit.toggled },
    menubarItem: { ...list, padding: [3, t.itemPadding, t.itemPadding], radius: t.fieldRadius, ...clear(c.window, c.text, c.text, readable, touch) },
    expander: { ...list, radius: t.fieldRadius, ...clear(c.window, c.text, c.text, readable, touch), focus: t.focusOffset },
    tooltip: { height: 0, padding: [3, t.itemPadding, t.itemPadding], radius: t.fieldRadius, border: c.line, ...still, rest: { bg: c.tooltip, fg: c.onTooltip }, focus: 0 },
    menu: { height: 0, padding: [t.menuPadding, t.menuPadding, t.menuPadding], radius: t.menuRadius, border: c.line, ...still, rest: { bg: kit.menuGround, fg: c.text }, focus: 0 },
  } satisfies Record<PartName, Part>;
}

/** Sizes that do not differ between these styles. */
export function flatMetrics(density: string, highContrast: boolean, touch: [number, number]): Omit<Metrics, 'windowRadius' | 'buttonRadius' | 'fieldRadius' | 'menuRadius' | 'menuPadding' | 'switch' | 'panel' | 'searchRadius' | 'headings' | 'motion' | 'focusWidth' | 'focusOffset' | 'indicator'> {
  const large = density === 'comfortable';
  return {
    control: large ? 32 : 24,
    bar: large ? 40 : 32,
    frameWidth: 4,
    buttonPadding: large ? 16 : 12,
    fieldPadding: large ? 12 : 10,
    itemPadding: large ? 12 : 8,
    mark: large ? 20 : 16,
    markOutline: 1,
    halo: 0,
    track: 4,
    scroll: large ? { bar: 8, area: 16, length: 40 } : { bar: 6, area: 12, length: 32 },
    textSize: 13,
    captionSize: 12,
    weight: 400,
    hover: touch[0],
    pressed: touch[1],
    disabled: highContrast ? 0.6 : 0.38,
  };
}
export const readableAt = (highContrast: boolean): number => (highContrast ? minimum.textHigh : minimum.text);
