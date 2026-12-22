/** Design decisions from docs/DECISIONS.md and prototype/Widgets.dc.html, in CSS pixels. */
export const tokens = {
  control: 24,
  bar: 32,
  /** Sides and bottom of the window frame: the area for resizing with the mouse. */
  frameWidth: 4,
  windowRadius: 16,
  buttonRadius: 12,
  fieldRadius: 8,
  menuRadius: 12,
  /** Menu radius minus its 6 px padding, so that the corners run parallel. */
  menuItemRadius: 6,
  tooltipRadius: 6,
  /** Space between the edge of a control and its text. */
  buttonPadding: 12,
  fieldPadding: 10,
  itemPadding: 8,
  menuPadding: 6,
  /** Checkbox, radio button, and the round handle of switches and sliders. */
  mark: 16,
  checkRadius: 4,
  /** Outline of an empty checkbox, radio button and switch. */
  markOutline: 2,
  /** Glow of a mark under the pointer. */
  halo: 4,
  /** Thickness of slider, progress and level bars. */
  track: 4,
  /** Visible part of the scroll bar, and with the area for the mouse. */
  scroll: { bar: 8, area: 14, length: 32 },
  /** WCAG 2.2, 1.4.11: outlines of controls. */
  outlineContrast: 3,
  textSize: 13,
  captionSize: 12,
  /** Text styles of GTK 4 and libadwaita: size in pixels and weight. */
  headings: {
    'large-title': [28, 400],
    'title-1': [24, 400],
    'title-2': [20, 400],
    'title-3': [17, 500],
    'title-4': [15, 500],
    heading: [13, 500],
    'caption-heading': [12, 500],
  },
  /** Duration of colour changes, in milliseconds: buttons and tabs, then switches. */
  motion: { fast: 83, normal: 167 },
  /** Opacity of the state layer, painted in the text colour. */
  hover: 0.09,
  pressed: 0.18,
  disabled: 0.38,
  /** Disabled parts of the high contrast themes. */
  disabledHigh: 0.6,
  focusWidth: 2,
  focusOffset: 2,
  /** Marks under window buttons on the panel, as on the ChromeOS shelf. */
  indicator: { active: 12, running: 6, thickness: 2, inset: 2 },
  /** WCAG 2.2 AA for normal text. */
  textContrast: 4.5,
  /** WCAG 2.2 AAA, for the high contrast themes. */
  textContrastHigh: 7,
} as const;

export const densities = ['compact', 'comfortable'] as const;
export type Density = (typeof densities)[number];

type Sizes = { [name in keyof typeof tokens]: (typeof tokens)[name] extends number ? number : (typeof tokens)[name] extends { bar: number } ? { bar: number; area: number; length: number } : (typeof tokens)[name] };

/** What the comfortable density changes: targets of 32 px, for touch screens and for less exact hands. */
const comfortable: Partial<Sizes> = {
  control: 32,
  bar: 40,
  buttonRadius: 16,
  buttonPadding: 16,
  fieldPadding: 12,
  itemPadding: 12,
  mark: 20,
  scroll: { bar: 10, area: 18, length: 40 },
};

export const sizes = (density: Density = 'compact'): Sizes => (density === 'comfortable' ? { ...tokens, ...comfortable } : tokens);
