import { minimum, overlay } from '../../core/colour.ts';
import { opaque, usualForms, type Design, type IconLooks, type Layer, type Look, type Metrics, type Mode, type Paint, type Part, type PartName, type Shadow, type SurfaceName, type Surfaces } from '../../core/design.ts';
import type { Option } from '../../core/options.ts';
import type { Style } from '../style.ts';
import { terminalColours } from '../terminal.ts';
import { createCmfPalette } from './cmf.ts';
import { contrastNames, createPalette, tints, variantNames, type Contrast, type Palette, type Role, type Tint, type Variant } from './palette.ts';
import { checkContrast, type KindName, type Report, type State } from './states.ts';
import { densities, sizes, tokens, type Density } from './tokens.ts';

/**
 * Material 3. Every part is described here with its size, shape, colours in each state and kind of focus mark.
 * The roles of the palette stay inside this folder. To change the look, change it here and in tokens.ts.
 */

export interface Choice {
  seed: string;
  mode: Mode;
  variant: Variant;
  contrast: Contrast;
  tint: Tint;
  density: Density;
}

/** The choice with its colours: what the functions below make the design from. */
export interface Material extends Omit<Choice, 'variant' | 'tint'> {
  /** The scheme of the palette, to say where the theme comes from. */
  scheme: string;
  palette: Palette;
  states: Record<KindName, State>;
}

/** Meaning of the palette roles outside interactive parts. */
const meanings = {
  window: 'low',
  list: 'lowest',
  raised: 'con',
  dialog: 'high',
  base: 'bg',
  track: 'hst',
  text: 'on',
  dim: 'ov',
  line: 'olv',
  outline: 'out',
  accent: 'p',
  onAccent: 'op',
  accentText: 'p',
  visited: 't',
  focus: 'p',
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
} as const satisfies Record<SurfaceName, Role>;

const surfaces = ({ palette }: Pick<Material, 'palette'>): Surfaces =>
  Object.fromEntries(Object.entries(meanings).map(([name, role]) => [name, palette[role]])) as Surfaces;

/** Filled parts: background and text. The same pairs are checked in states.ts. */
const fills = {
  primary: ['p', 'op'],
  tonal: ['sc', 'osc'],
  danger: ['err', 'bg'],
  field: ['hst', 'on'],
} as const satisfies Partial<Record<KindName, readonly [Role, Role]>>;

export function parts(theme: Material): Record<PartName, Part> {
  const { palette: c, states } = theme;
  const look = surfaces(theme);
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
  // Material parts a menu from what is below by its shadow alone. In the dark a shadow is hard to see, so a faint line helps;
  // whoever wants more contrast keeps the full one.
  const menuBorder = theme.contrast !== 'standard' ? look.line : theme.mode === 'light' ? 'transparent' : overlay(look.raised, look.line, 0.5);
  const field = filled('field');
  const button = { height: t.control, padding: [3, t.buttonPadding, t.buttonPadding] as Part['padding'], radius: t.buttonRadius, focus: t.focusOffset };
  const inList = { height: t.control, radius: t.buttonRadius, focus: -t.focusWidth };
  const selection = { selected: tonal, inactive: field };
  const ring = (color: string): Shadow => ({ inset: true, spread: t.markOutline, color });
  const glow = (color: string, alpha: number): Shadow => ({ spread: t.halo, color: { color, alpha, over: look.window } });
  const mark = (fill: Paint): Omit<Part, 'radius'> => {
    const halo = (alpha: number): Shadow => glow(look.text, alpha);
    return {
      height: t.mark,
      padding: [0, 0, 0],
      rest: { bg: { color: look.text, alpha: 0, over: look.window }, fg: look.onAccent, shadows: [ring(look.outline)] },
      hover: { shadows: [halo(states.item.hover), ring(look.outline)] },
      pressed: { shadows: [halo(states.item.pressed), ring(look.outline)] },
      selected: {
        rest: fill,
        hover: { shadows: [halo(states.item.hover), ring(look.accent)] },
        pressed: { shadows: [halo(states.item.pressed), ring(look.accent)] },
      },
      focus: t.focusOffset,
    };
  };

  return {
    button: { ...button, ...tonal, selected: filled('primary') },
    primaryButton: { ...button, ...filled('primary') },
    dangerButton: { ...button, ...filled('danger') },
    flatButton: { ...button, ...layered('accent', look.window), selected: tonal },
    barButton: { ...button, ...layered('item', look.window), selected: tonal },
    /** Opens the main menu: only its drawing has the colour of the theme. */
    menuButton: { ...button, ...layered('accent', look.window), selected: tonal },
    /** Its neighbours would cover an outer line, so in a row of joined buttons focus is inside. */
    outlinedButton: { ...button, padding: [2, t.buttonPadding, t.buttonPadding], border: look.outline, ...layered('item', look.window), selected: tonal, focus: -4 },
    dropdown: { ...button, padding: [2, t.itemPadding, t.buttonPadding], border: look.outline, ...layered('item', look.window) },
    windowButton: { ...button, padding: [0, 0, 0], ...layered('item', look.raised) },
    closeButton: { ...button, padding: [0, 0, 0], ...field },
    minimizeButton: { ...button, padding: [0, 0, 0], ...layered('item', look.raised) },
    maximizeButton: { ...button, padding: [0, 0, 0], ...layered('item', look.raised) },

    field: { height: t.control, padding: [2, t.fieldPadding, t.fieldPadding], radius: t.fieldRadius, ...field, focus: 'ring' },
    /** Arrow at the end of a field. */
    fieldButton: { height: t.control, padding: [2, t.itemPadding, t.itemPadding], radius: t.fieldRadius, ...field, rest: { ...field.rest, fg: look.dim }, focus: -t.focusWidth },

    /** Label with its mark. It often takes the whole width of a window, so focus is just inside its row. */
    checkRow: { height: t.control, padding: [0, 4, 4], radius: t.fieldRadius, ...layered('item', look.window), focus: -1 },
    check: { radius: t.checkRadius, ...mark({ bg: look.accent, fg: look.onAccent }) },
    radio: { radius: t.mark / 2, ...mark({ shadows: [ring(look.accent)] }) },
    switch: {
      height: t.control,
      padding: [0, 0, 0],
      radius: t.control / 2,
      ...field,
      rest: { bg: field.rest.bg!, shadows: [ring(look.outline)] },
      selected: { ...filled('primary'), rest: { bg: look.accent } },
      focus: t.focusOffset,
    },
    switchHandle: { height: t.mark, padding: [0, 0, 0], radius: t.mark / 2, rest: { bg: look.outline }, hover: {}, pressed: {}, selected: { rest: { bg: look.onAccent }, hover: {}, pressed: {} }, focus: 1 },
    slider: {
      height: t.mark,
      padding: [0, 0, 0],
      radius: t.mark / 2,
      rest: { bg: look.accent },
      hover: { shadows: [glow(look.accent, t.hover)] },
      pressed: { shadows: [glow(look.accent, t.pressed)] },
      focus: t.focusOffset,
    },
    scrollbar: { height: t.scroll.area, padding: [0, 0, 0], radius: t.scroll.area / 2, rest: { bg: look.outline }, hover: { bg: look.dim }, pressed: { bg: look.dim }, focus: 0 },

    tab: { ...inList, padding: [0, t.buttonPadding, t.buttonPadding], ...layered('item', look.window), selected: tonal },
    row: { ...inList, padding: [0, 0, 0], ...layered('item', look.list), ...selection },
    /** Row of a table or an icon in a view: the toolkit paints it without rounding. */
    cell: { ...inList, padding: [0, 0, 0], radius: t.menuItemRadius, ...layered('item', look.list), ...selection },
    sidebarRow: { ...inList, padding: [0, 0, 0], radius: t.menuItemRadius, ...layered('item', look.list), ...selection },
    columnHeader: { height: t.control, padding: [3, t.itemPadding, t.itemPadding], radius: 0, ...flattened(layered('item', look.window, look.dim)), focus: -t.focusWidth },
    menuItem: { ...inList, padding: [3, t.itemPadding, t.itemPadding], radius: t.menuItemRadius, ...layered('item', look.raised), selected: tonal },
    menubarItem: { ...inList, padding: [3, t.itemPadding, t.itemPadding], ...layered('item', look.window) },
    expander: { height: t.control, padding: [0, 0, 0], radius: t.menuItemRadius, ...layered('item', look.window), focus: t.focusOffset },
    tooltip: { height: 0, padding: [3, t.itemPadding, t.itemPadding], radius: t.tooltipRadius, rest: { bg: look.tooltip, fg: look.onTooltip }, hover: {}, pressed: {}, focus: 0 },
    menu: { height: 0, padding: [t.menuPadding, t.menuPadding, t.menuPadding], radius: t.menuRadius, border: menuBorder, rest: { bg: look.raised, fg: look.text }, hover: {}, pressed: {}, focus: 0 },
  };
}

function icons(c: Surfaces): IconLooks {
  return {
    outline: c.text,
    badge: c.accent,
    logo: { text: c.text, detail: c.track, share: [1, 1, 0.8, 0.25] },
    folder: { bg: c.accent, mark: c.onAccent, tab: c.dim },
    tile: { bg: c.highlight, mark: c.onHighlight },
    page: { bg: c.highlight, mark: c.onHighlight, corner: c.accent },
    error: { bg: c.error, mark: c.onError, outline: c.error },
    warning: { bg: c.warningBand, mark: c.onWarningBand, outline: c.warning },
  };
}

/** Colours for a choice, and how readable they are. Throws when some text is not. */
export function colouring(choice: Choice): { material: Material; report: Report } {
  const { tint, variant, ...rest } = choice;
  return checked({ ...rest, scheme: variant, palette: createPalette(choice.seed, choice.mode, variant, choice.contrast, tint) });
}

function checked(coloured: Omit<Material, 'states'>): { material: Material; report: Report } {
  const report = checkContrast(coloured.palette, coloured.contrast === 'high' ? minimum.textHigh : minimum.text);
  return { material: { ...coloured, states: report.states }, report };
}

export function describe(theme: Material): Design {
  const { seed, mode, scheme, contrast } = theme;
  const c = surfaces(theme);
  const t = sizes(theme.density);
  const highContrast = contrast === 'high';
  const metrics: Metrics = {
    ...t,
    switch: { height: t.control, handle: t.mark, margin: 3 },
    panel: { control: tokens.control, radius: tokens.buttonRadius },
    searchRadius: t.bar / 2,
    hover: theme.states.item.hover,
    pressed: theme.states.item.pressed,
    disabled: highContrast ? tokens.disabledHigh : tokens.disabled,
  };
  return {
    style: 'Material 3',
    origin: `${seed}, ${mode}, ${scheme}${contrast === 'standard' ? '' : `, ${contrast} contrast`}`,
    mode,
    highContrast,
    surfaces: c,
    metrics,
    parts: parts(theme),
    windowButtons: { side: 'right', title: 'left', width: t.control, height: t.control, radius: t.control / 2, gap: 0, offset: 4, signs: 'always' },
    forms: usualForms,
    icons: icons(c),
    terminal: terminalColours(c, mode, highContrast ? minimum.textHigh : minimum.text),
    readable: highContrast ? minimum.textHigh : minimum.text,
  };
}

const titled = (values: readonly (string | number)[], titles: string[]): { value: string; title: string }[] => values.map((value, i) => ({ value: String(value), title: titles[i]! }));

const seed: Option = { key: 'seed', type: 'colour', title: 'Colour', default: '#6750A4' };
const sizeAndContrast: Option[] = [
  { key: 'density', type: 'choice', title: 'Buttons and rows', values: titled(densities, ['Normal', 'Large, for touch']), default: 'compact', sizes: true },
  { key: 'contrast', type: 'choice', title: 'Contrast', values: titled(contrastNames, ['Usual', 'Higher', 'Highest']), default: 'standard' },
];

export const material: Style = {
  id: 'material',
  title: 'Material 2025',
  options: [
    seed,
    { key: 'variant', type: 'choice', title: 'Colours', values: titled(variantNames, ['Calm', 'Vibrant', 'Muted']), default: 'tonal' },
    { key: 'tint', type: 'choice', title: 'Background tint', values: titled(tints, ['None', 'Subtle', 'Medium', 'Strong']), default: '1' },
    ...sizeAndContrast,
  ],
  design(values, mode) {
    const { tint, ...rest } = values as unknown as Omit<Choice, 'mode'>;
    return describe(colouring({ ...rest, mode, tint: Number(tint) as Tint }).material);
  },
};

/** The same shapes with the colours of 2026: those rules define one scheme, which leaves neither the kind of colours nor the tint to choose. */
export const material2026: Style = {
  id: 'material-2026',
  title: 'Material 2026',
  options: [seed, ...sizeAndContrast],
  design(values, mode) {
    const choice = values as unknown as Pick<Choice, 'seed' | 'density' | 'contrast'>;
    return describe(checked({ ...choice, mode, scheme: 'cmf', palette: createCmfPalette(choice.seed, mode, choice.contrast) }).material);
  },
};
