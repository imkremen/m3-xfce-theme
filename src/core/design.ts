import { contrast, overlay, visibleFrom } from './colour.ts';

/**
 * The look of a theme as plain data. A style (src/styles/) makes it from the choice of the user, and the targets
 * (src/targets/) turn it into files. Neither of them knows about the other: a target must not ask which style it is.
 */

export type Mode = 'light' | 'dark';

export const surfaceNames = [
  'window', 'list',
  /** Panel, title bar, menu, notification. */
  'raised',
  /** Only for messages. Settings windows are dialogs too, but they hold whole windows of other programs in the window colour. */
  'dialog',
  /** Title bar of a window without focus. */
  'base',
  'track', 'text', 'dim', 'line', 'outline',
  /** Fill of what is switched on, and its text. As text on a window it may need another shade: `accentText`. */
  'accent', 'onAccent', 'accentText', 'visited', 'focus',
  'tooltip', 'onTooltip',
  /** Selected text. */
  'highlight', 'onHighlight',
  'error', 'onError', 'success', 'onSuccess', 'warning', 'onWarning', 'warningBand', 'onWarningBand',
] as const;
export type SurfaceName = (typeof surfaceNames)[number];
export type Surfaces = Record<SurfaceName, string>;

/** See-through colour, and the surface it usually lies on for toolkits without transparency. */
export interface Layer {
  color: string;
  alpha: number;
  over: string;
}
export type Colour = string | Layer;

/** As in CSS: `inset` lies inside the edge. A shadow without blur and offset is a line or a halo of the width `spread`. */
export interface Shadow {
  inset?: boolean;
  x?: number;
  y?: number;
  blur?: number;
  spread?: number;
  color: Colour;
}

/** A colour of the whole border, or of the top, right, bottom and left side. 'transparent' keeps its place. */
export type Border = string | [top: string, right: string, bottom: string, left: string];

/** What a state does not say is as at rest. An empty list of shadows takes those of the rest away. */
export interface Paint {
  bg?: Colour;
  fg?: string;
  border?: Border;
  shadows?: Shadow[];
}

export interface Look {
  rest: Paint;
  hover: Paint;
  pressed: Paint;
}

/** Short line at the side of a selected part. */
export interface Marker {
  side: 'left' | 'bottom';
  color: string;
  thickness: number;
  length: number;
}

export interface Part extends Look {
  height: number;
  /** Top and bottom, right, left. */
  padding: [y: number, right: number, left: number];
  radius: number;
  /** Border of 1 px, counted in the height. */
  border?: Border;
  selected?: Look;
  /** Selected in a window without focus. */
  inactive?: Look;
  marker?: Marker;
  /** The same line under the pointer. */
  hint?: Marker;
  /**
   * Focus line: its distance from the edge, negative inside. `ring` lies on the edge itself, `underline` at the
   * bottom edge, `glow` is a soft ring outside.
   */
  focus: number | 'ring' | 'underline' | 'glow';
}

/** Every part of the interface, with its name for the documentation. */
export const partTitles = {
  button: 'Button',
  primaryButton: 'Primary button',
  dangerButton: 'Danger button',
  flatButton: 'Text button',
  barButton: 'Icon button on the panel',
  menuButton: 'Menu button on the panel',
  outlinedButton: 'Outlined button',
  dropdown: 'Drop-down list',
  windowButton: 'Window button',
  closeButton: 'Close button of a window',
  minimizeButton: 'Minimise button of a window',
  maximizeButton: 'Maximise button of a window',
  field: 'Field',
  fieldButton: 'Button in a field',
  checkRow: 'Check box with a label',
  check: 'Check box',
  radio: 'Radio button',
  switch: 'Switch',
  switchHandle: 'Handle of a switch',
  slider: 'Slider',
  scrollbar: 'Scroll bar',
  tab: 'Tab',
  row: 'List row',
  cell: 'Table cell',
  sidebarRow: 'Sidebar row',
  columnHeader: 'Column header',
  menuItem: 'Menu item',
  menubarItem: 'Menu bar item',
  expander: 'Expander',
  tooltip: 'Tooltip',
  menu: 'Menu',
} as const;
export type PartName = keyof typeof partTitles;
export type Parts = Record<PartName, Part>;

export interface Metrics {
  control: number;
  bar: number;
  /** Sides and bottom of the window frame: the area for resizing with the mouse. */
  frameWidth: number;
  windowRadius: number;
  buttonRadius: number;
  fieldRadius: number;
  menuRadius: number;
  /** Space between the edge of a control and its text. */
  buttonPadding: number;
  fieldPadding: number;
  itemPadding: number;
  menuPadding: number;
  /** Checkbox, radio button and the round handle of a slider. */
  mark: number;
  /** Outline of an empty checkbox, radio button and switch. */
  markOutline: number;
  /** Glow of a mark under the pointer. */
  halo: number;
  /** `margin` is the space at both sides of the handle; `grown` is its width under the pointer. */
  switch: { height: number; handle: number; margin: number; grown?: number };
  /** Thickness of slider, progress and level bars. */
  track: number;
  /** Visible part of the scroll bar, and with the area for the mouse. */
  scroll: { bar: number; area: number; length: number };
  /** Buttons of the panel do not follow the density: the panel has a height of its own. */
  panel: { control: number; radius: number };
  /** The search field of the main menu. */
  searchRadius: number;
  textSize: number;
  captionSize: number;
  /** Weight of the text of buttons and tabs. */
  weight: number;
  /** Text styles of GTK 4 and libadwaita: size in pixels and weight. */
  headings: Record<string, readonly [size: number, weight: number]>;
  /** Duration of colour changes, in milliseconds: buttons and tabs, then switches. */
  motion: { fast: number; normal: number };
  /** Opacity of the text colour over a surface that is not known, such as a coloured message. */
  hover: number;
  pressed: number;
  /** Opacity of disabled parts. */
  disabled: number;
  focusWidth: number;
  focusOffset: number;
  /** Marks under window buttons on the panel. */
  indicator: { active: number; running: number; thickness: number; inset: number };
}

/** Buttons of a window. Their colours are in the parts windowButton, closeButton, minimizeButton and maximizeButton. */
export interface WindowButtons {
  side: 'left' | 'right';
  title: 'left' | 'center';
  width: number;
  height: number;
  radius: number;
  /** Space between them, and between the last one and the edge of the window. */
  gap: number;
  offset: number;
  signs: 'always' | 'hover';
}

/**
 * Forms that are not a matter of size and colour. A style names only those that differ from `usualForms`,
 * and a target draws what its toolkit can.
 */
export interface Forms {
  /** Width of the line of a tick and diameter of the dot of a radio button, on their grids of 24 and 16. */
  tick: number;
  dot: number;
  /** What a check box shows when it is ticked in part. */
  mixed: 'dash' | 'square';
  /** Ticks in a menu: in their boxes, or alone. */
  menuMarks: 'box' | 'plain';
  /** Arrow of a drop-down list: down, or up and down. */
  popupArrow: 'down' | 'both';
  /** Thickness of progress and level bars. */
  progress: number;
  /** Colour of the empty part of a slider, if it is not that of a progress bar. */
  rail?: string;
  /** Length of the handle of a slider, if it is not round. */
  knob?: number;
  /** Width of a scroll bar while the pointer is elsewhere, if it differs. */
  scrollRest?: number;
  /** Ground on which all tabs of a row lie. */
  tray?: string;
  /** Ground of a frame with a heading, which then has no line. */
  group?: string;
  searchRadius?: number;
  /** Buttons at the end of a number field, if they do not look like those of a panel. */
  spinButton?: Look & { height: number; radius: number };
}
export const usualForms: Forms = { tick: 2, dot: 8, mixed: 'dash', menuMarks: 'box', popupArrow: 'down', progress: 4 };

/**
 * Icons. There is one tile for every subject, whether a device, a program or a setting: any two of them
 * can meet in one window. Only folders are darker, and only messages have a colour of their own.
 */
export interface IconLooks {
  outline: string;
  badge: string;
  /**
   * Logos of programs in one colour: how close to the text colour their tones get, from dark to light.
   * The body of a logo is as strong as the outlines next to it, and its white parts look cut out.
   */
  logo: { text: string; detail: string; share: number[] };
  folder: { bg: string; mark: string; tab: string };
  tile: { bg: string; mark: string };
  page: { bg: string; mark: string; corner: string };
  error: { bg: string; mark: string; outline: string };
  warning: { bg: string; mark: string; outline: string };
}

export interface Design {
  /** Title of the style, and what the theme was made from, for the comments in the files. */
  style: string;
  origin: string;
  mode: Mode;
  highContrast: boolean;
  surfaces: Surfaces;
  metrics: Metrics;
  parts: Parts;
  windowButtons: WindowButtons;
  forms: Forms;
  icons: IconLooks;
  /** The 16 colours of a terminal in its own order, on the background of a list. */
  terminal: string[];
  /** Second focus line in another colour, just inside the first one. */
  focusInner?: string;
  /** Lowest contrast of text. */
  readable: number;
}

/** A design under the name of its theme: what a target gets. */
export interface Theme extends Design {
  name: string;
}

/** The colour as it looks on its surface. */
export const opaque = (color: Colour): string => (typeof color === 'string' ? color : overlay(color.over, color.color, color.alpha));

/** The sides of a border, from the top clockwise. */
export const sides = (border: Border): [string, string, string, string] => (typeof border === 'string' ? [border, border, border, border] : border);

/** The one colour of a border for toolkits that cannot paint its sides differently: the one that is seen best. */
export const plainBorder = (border: Border, ground: string): string | undefined =>
  sides(border).filter((side) => side !== 'transparent').sort((a, b) => contrast(b, ground) - contrast(a, ground))[0];

/** The line around a menu for toolkits that always draw one: without a border it has the colour of the menu. */
export const menuLine = ({ border, rest }: Part): string => {
  const ground = opaque(rest.bg!);
  return (border && plainBorder(border, ground)) ?? ground;
};

/** Line inside the edge of a mark, and the halo around it. */
export const ringOf = ({ shadows }: Paint): Shadow | undefined => shadows?.find((one) => one.inset);
export const haloOf = ({ shadows }: Paint): Shadow | undefined => shadows?.find((one) => !one.inset && !one.blur);

/** Colour of a disabled part where the toolkit has no opacity. */
export const faded = ({ metrics }: Design, surface: string, color: string): string => overlay(surface, color, metrics.disabled);

export const disabledText = (design: Design, surface: string): string => faded(design, surface, design.surfaces.text);

/**
 * Selection in Qt programs. They write text in this colour on the window and on cards, and they also put
 * icons and text in the plain text colour on it, so it lies halfway: accent enough for the first and
 * no brighter than that for the second.
 */
export const sharedSelection = ({ surfaces: c, readable }: Design): Required<Pick<Paint, 'bg' | 'fg'>> => ({ bg: visibleFrom(c.raised, c.accentText, readable), fg: c.list });

/** Thunar paints this colour at half opacity over its list, so it is up to twice as far from the list as the grey of selected rows. */
export function unfocusedSelection({ surfaces: c, parts, readable }: Design): string {
  const grey = opaque(parts.cell.inactive!.rest.bg!);
  let distance = 2;
  while (distance > 1 && contrast(c.text, overlay(c.list, grey, distance)) < readable) distance -= 0.1;
  return overlay(c.list, grey, Math.max(distance, 1));
}
