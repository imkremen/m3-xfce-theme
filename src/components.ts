import { contrast, overlay, type KindName } from './contrast.ts';
import type { Contrast, Mode, Palette, Role, Variant } from './palette.ts';
import type { State } from './contrast.ts';
import { sizes, tokens, type Density } from './tokens.ts';

/**
 * The one description of the interface. Every part is listed here with its size, shape, colours in each
 * state and kind of focus mark. emit.ts turns it into CSS for GTK 3 and GTK 4 and into gtkrc for GTK 2,
 * which Qt programs follow too; images.ts draws window buttons from it; design-system/ documents it.
 * The toolkit files only say which selector is which part. To change a look, change it here.
 */

export interface Theme {
  name: string;
  seed: string;
  mode: Mode;
  variant: Variant;
  contrast: Contrast;
  /** compact when missing. */
  density?: Density;
  palette: Palette;
  states: Record<KindName, State>;
}

/** Meaning of the palette roles outside interactive parts. */
const meanings = {
  window: 'low',
  list: 'lowest',
  /** Panel, title bar, menu, notification. */
  raised: 'con',
  /**
   * Only for messages. Settings windows are dialogs too, but they hold tabs, frames and whole windows of other
   * programs in the window colour, and a different ground would show around those as a second frame.
   */
  dialog: 'high',
  /** Title bar of a window without focus. */
  base: 'bg',
  track: 'hst',
  text: 'on',
  dim: 'ov',
  line: 'olv',
  outline: 'out',
  accent: 'p',
  onAccent: 'op',
  tooltip: 'on',
  onTooltip: 'bg',
  highlight: 'pc',
  onHighlight: 'opc',
  error: 'err',
  onError: 'bg',
  success: 'ok',
  onSuccess: 'bg',
  warning: 'wr',
  onWarning: 'bg',
  warningBand: 'wrc',
  onWarningBand: 'owrc',
} as const satisfies Record<string, Role>;
export type Colors = Record<keyof typeof meanings, string>;

export const colors = ({ palette }: Theme): Colors =>
  Object.fromEntries(Object.entries(meanings).map(([name, role]) => [name, palette[role]])) as Colors;

/** See-through colour, and the surface it usually lies on for toolkits without transparency. */
export interface Layer {
  color: string;
  alpha: number;
  over: string;
}

export interface Paint {
  bg?: string | Layer;
  fg?: string;
  /** Line inside the edge. */
  ring?: string;
  /** Glow around a small mark. */
  halo?: Layer;
}

export interface Look {
  rest: Paint;
  hover: Paint;
  pressed: Paint;
}

export interface Part extends Look {
  title: string;
  height: number;
  /** Top and bottom, right, left. */
  padding: [y: number, right: number, left: number];
  radius: number;
  /** Border of 1 px, counted in the height. */
  border?: string;
  selected?: Look;
  /** Selected in a window without focus. */
  inactive?: Look;
  /** Focus line: distance from the edge, negative inside. `ring` lies on the edge itself. */
  focus: number | 'ring';
}

/** Filled parts: background and text. The same pairs are checked for contrast in contrast.ts. */
const fills = {
  primary: ['p', 'op'],
  tonal: ['sc', 'osc'],
  danger: ['err', 'bg'],
  field: ['hst', 'on'],
} as const satisfies Partial<Record<KindName, readonly [Role, Role]>>;

export function parts(theme: Theme) {
  const { palette: c, states } = theme;
  const look = colors(theme);
  const t = sizes(theme.density);
  const filled = (kind: keyof typeof fills): Look => {
    const [bg, fg] = fills[kind].map((role) => c[role]) as [string, string];
    return { rest: { bg, fg }, hover: { bg: overlay(bg, fg, states[kind].hover) }, pressed: { bg: overlay(bg, fg, states[kind].pressed) } };
  };
  const layered = (kind: 'item' | 'accent', over: string, fg = kind === 'item' ? look.text : look.accent): Look => {
    const layer = (alpha: number): Layer => ({ color: kind === 'item' ? look.text : look.accent, alpha, over });
    return { rest: { bg: layer(0), fg }, hover: { bg: layer(states[kind].hover) }, pressed: { bg: layer(states[kind].pressed) } };
  };
  /** For parts whose surface the toolkit does not paint. */
  const flattened = ({ rest, hover, pressed }: Look): Look => {
    const flat = (state: Paint): Paint => (state.bg ? { ...state, bg: opaque(state.bg) } : state);
    return { rest: flat(rest), hover: flat(hover), pressed: flat(pressed) };
  };
  const tonal = filled('tonal');
  const field = filled('field');
  const button = { height: t.control, padding: [3, t.buttonPadding, t.buttonPadding] as Part['padding'], radius: t.buttonRadius, focus: t.focusOffset };
  const inList = { height: t.control, radius: t.buttonRadius, focus: -t.focusWidth };
  const selection = { selected: tonal, inactive: field };
  const mark = (fill: Paint): Omit<Part, 'title' | 'radius'> => {
    const halo = (alpha: number): Layer => ({ color: look.text, alpha, over: look.window });
    return {
      height: t.mark,
      padding: [0, 0, 0],
      rest: { bg: { color: look.text, alpha: 0, over: look.window }, fg: look.onAccent, ring: look.outline },
      hover: { halo: halo(states.item.hover), ring: look.outline },
      pressed: { halo: halo(states.item.pressed), ring: look.outline },
      selected: {
        rest: fill,
        hover: { halo: halo(states.item.hover), ring: look.accent },
        pressed: { halo: halo(states.item.pressed), ring: look.accent },
      },
      focus: t.focusOffset,
    };
  };

  return {
    button: { title: 'Звичайна кнопка', ...button, ...tonal, selected: filled('primary') },
    primaryButton: { title: 'Головна кнопка', ...button, ...filled('primary') },
    dangerButton: { title: 'Небезпечна кнопка', ...button, ...filled('danger') },
    flatButton: { title: 'Текстова кнопка', ...button, ...layered('accent', look.window), selected: tonal },
    barButton: { title: 'Кнопка-значок на панелі', ...button, ...layered('item', look.window), selected: tonal },
    /** Opens the main menu: only its drawing has the colour of the theme. */
    menuButton: { title: 'Кнопка меню на панелі', ...button, ...layered('accent', look.window), selected: tonal },
    /** Its neighbours would cover an outer line, so in a row of joined buttons focus is inside. */
    outlinedButton: { title: 'Контурна кнопка', ...button, padding: [2, t.buttonPadding, t.buttonPadding], border: look.outline, ...layered('accent', look.window), selected: tonal, focus: -4 },
    dropdown: { title: 'Випадний список', ...button, padding: [2, t.itemPadding, t.buttonPadding], border: look.outline, ...layered('accent', look.window) },
    windowButton: { title: 'Кнопка вікна', ...button, padding: [0, 0, 0], ...layered('item', look.raised) },
    closeButton: { title: 'Кнопка закриття вікна', ...button, padding: [0, 0, 0], ...field },

    field: { title: 'Поле', height: t.control, padding: [2, t.fieldPadding, t.fieldPadding], radius: t.fieldRadius, ...field, focus: 'ring' },
    /** Arrow at the end of a field. */
    fieldButton: { title: 'Кнопка в полі', height: t.control, padding: [2, t.itemPadding, t.itemPadding], radius: t.fieldRadius, ...field, rest: { ...field.rest, fg: look.dim }, focus: -t.focusWidth },

    /** Label with its mark. It often takes the whole width of a window, so focus is just inside its row. */
    checkRow: { title: 'Прапорець із написом', height: t.control, padding: [0, 4, 4], radius: t.fieldRadius, ...layered('item', look.window), focus: -1 },
    check: { title: 'Прапорець', radius: t.checkRadius, ...mark({ bg: look.accent, fg: look.onAccent }) },
    radio: { title: 'Перемикач', radius: t.mark / 2, ...mark({ ring: look.accent }) },
    switch: {
      title: 'Тумблер',
      height: t.control,
      padding: [0, 0, 0],
      radius: t.control / 2,
      ...field,
      rest: { bg: field.rest.bg, ring: look.outline },
      selected: { ...filled('primary'), rest: { bg: look.accent } },
      focus: t.focusOffset,
    },
    switchHandle: { title: 'Кружок тумблера', height: t.mark, padding: [0, 0, 0], radius: t.mark / 2, rest: { bg: look.outline }, hover: {}, pressed: {}, selected: { rest: { bg: look.onAccent }, hover: {}, pressed: {} }, focus: 1 },
    slider: {
      title: 'Повзунок',
      height: t.mark,
      padding: [0, 0, 0],
      radius: t.mark / 2,
      rest: { bg: look.accent },
      hover: { halo: { color: look.accent, alpha: t.hover, over: look.window } },
      pressed: { halo: { color: look.accent, alpha: t.pressed, over: look.window } },
      focus: t.focusOffset,
    },
    scrollbar: { title: 'Смуга прокрутки', height: t.scroll.area, padding: [0, 0, 0], radius: t.scroll.area / 2, rest: { bg: look.outline }, hover: { bg: look.dim }, pressed: { bg: look.dim }, focus: 0 },

    tab: { title: 'Вкладка', ...inList, padding: [0, t.buttonPadding, t.buttonPadding], ...layered('item', look.window), selected: tonal },
    row: { title: 'Рядок списку', ...inList, padding: [0, 0, 0], ...layered('item', look.list), ...selection },
    /** Row of a table or an icon in a view: the toolkit paints it without rounding. */
    cell: { title: 'Клітинка таблиці', ...inList, padding: [0, 0, 0], radius: t.menuItemRadius, ...layered('item', look.list), ...selection },
    columnHeader: { title: 'Заголовок стовпця', height: t.control, padding: [3, t.itemPadding, t.itemPadding], radius: 0, ...flattened(layered('item', look.window, look.dim)), focus: -t.focusWidth },
    menuItem: { title: 'Пункт меню', ...inList, padding: [3, t.itemPadding, t.itemPadding], radius: t.menuItemRadius, ...layered('item', look.raised), selected: tonal },
    menubarItem: { title: 'Пункт рядка меню', ...inList, padding: [3, t.itemPadding, t.itemPadding], ...layered('item', look.window) },
    expander: { title: 'Розгортач', height: t.control, padding: [0, 0, 0], radius: t.menuItemRadius, ...layered('item', look.window), focus: t.focusOffset },
    tooltip: { title: 'Підказка', height: 0, padding: [3, t.itemPadding, t.itemPadding], radius: t.tooltipRadius, rest: { bg: look.tooltip, fg: look.onTooltip }, hover: {}, pressed: {}, focus: 0 },
    menu: { title: 'Меню', height: 0, padding: [t.menuPadding, t.menuPadding, t.menuPadding], radius: t.menuRadius, border: look.line, rest: { bg: look.raised, fg: look.text }, hover: {}, pressed: {}, focus: 0 },
  } satisfies Record<string, Part>;
}
export type Parts = { [name in keyof ReturnType<typeof parts>]: Part };
export type PartName = keyof Parts;

/**
 * Icons. There is one tile for every subject, whether a device, a program or a setting: any two of them
 * can meet in one window. Only folders are darker, and only messages have a colour of their own.
 */
export function iconLooks(theme: Theme) {
  const c = colors(theme);
  return {
    outline: c.text,
    badge: c.accent,
    /**
     * Logos of programs in one colour: how close to the text colour their tones get, from dark to light.
     * The body of a logo is as strong as the outlines next to it, and its white parts look cut out.
     */
    logo: { text: c.text, detail: c.track, share: [1, 1, 0.8, 0.25] },
    folder: { bg: c.accent, mark: c.onAccent, tab: c.dim },
    tile: { bg: c.highlight, mark: c.onHighlight },
    page: { bg: c.highlight, mark: c.onHighlight, corner: c.accent },
    error: { bg: c.error, mark: c.onError, outline: c.error },
    warning: { bg: c.warningBand, mark: c.onWarningBand, outline: c.warning },
  };
}

export const disabledOpacity = (theme: Theme): number => (theme.contrast === 'high' ? tokens.disabledHigh : tokens.disabled);

/** Text of a disabled part where the toolkit has no opacity. */
export const disabledText = (theme: Theme, surface: string): string => overlay(surface, theme.palette.on, disabledOpacity(theme));

/** The colour as it looks on its surface. */
export const opaque = (color: string | Layer): string => (typeof color === 'string' ? color : overlay(color.over, color.color, color.alpha));

/** The weakest step from `from` towards `to` that still stands out from `from` by the given contrast. */
export function visibleFrom(from: string, to: string, minimum: number): string {
  for (let step = 0.05; step < 1; step += 0.05) {
    const color = overlay(from, to, step);
    if (contrast(from, color) >= minimum) return color;
  }
  return to;
}

/**
 * Selection in Qt programs. They write text in this colour on the window and on cards, and they also put
 * icons and text in the plain text colour on it, so it lies halfway: accent enough for the first and
 * no brighter than that for the second.
 */
export function sharedSelection(theme: Theme): Required<Pick<Paint, 'bg' | 'fg'>> {
  const c = colors(theme);
  return { bg: visibleFrom(c.raised, c.accent, theme.contrast === 'high' ? tokens.textContrastHigh : tokens.textContrast), fg: c.list };
}

/** Thunar paints this colour at half opacity over its list, so it is up to twice as far from the list as the grey of selected rows. */
export function unfocusedSelection(c: Palette, contrastLevel: Contrast): string {
  const minimum = contrastLevel === 'high' ? tokens.textContrastHigh : tokens.textContrast;
  let distance = 2;
  while (distance > 1 && contrast(c.on, overlay(c.lowest, c.hst, distance)) < minimum) distance -= 0.1;
  return overlay(c.lowest, c.hst, Math.max(distance, 1));
}
