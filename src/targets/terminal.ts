import type { Theme } from '../core/design.ts';

/** Colour schemes for terminals. The file names stay the same for every theme, so a program that uses one follows it. */

const comment = ({ name, origin }: Theme): string => `# ${name}: generated from ${origin}.\n`;

/** Xfce Terminal lists it among its presets; the settings it takes over are in `xfceTerminalSettings`. */
export function xfceTerminal(theme: Theme): string {
  const { surfaces: c, terminal } = theme;
  return `[Scheme]
Name=Onecoat
ColorForeground=${c.text}
ColorBackground=${c.list}
ColorCursor=${c.accentText}
ColorCursorUseDefault=FALSE
ColorSelection=${c.onHighlight}
ColorSelectionBackground=${c.highlight}
ColorSelectionUseDefault=FALSE
TabActivityColor=${c.accentText}
ColorPalette=${terminal.join(';')}
`;
}

/** The same as settings of the running program, in its xfconf channel. */
export const xfceTerminalSettings = ({ surfaces: c, terminal }: Theme): [property: string, value: string, type: 'string' | 'bool'][] => [
  ['/color-use-theme', 'false', 'bool'],
  ['/color-foreground', c.text, 'string'],
  ['/color-background', c.list, 'string'],
  ['/color-cursor-use-default', 'false', 'bool'],
  ['/color-cursor', c.accentText, 'string'],
  ['/color-selection-use-default', 'false', 'bool'],
  ['/color-selection', c.onHighlight, 'string'],
  ['/color-selection-background', c.highlight, 'string'],
  ['/color-palette', terminal.join(';'), 'string'],
];

export function kitty(theme: Theme): string {
  const { surfaces: c, terminal, parts } = theme;
  const tab = parts.tab.selected!.rest;
  const lines: [string, string][] = [
    ['foreground', c.text], ['background', c.list],
    ['cursor', c.accentText], ['cursor_text_color', c.list],
    ['selection_foreground', c.onHighlight], ['selection_background', c.highlight],
    ['url_color', c.accentText],
    ['active_border_color', c.accent], ['inactive_border_color', c.line], ['bell_border_color', c.warning],
    ['active_tab_foreground', tab.fg ?? c.text], ['active_tab_background', c.list], ['inactive_tab_foreground', c.dim], ['inactive_tab_background', c.raised], ['tab_bar_background', c.raised],
    ...terminal.map((color, i): [string, string] => [`color${i}`, color]),
  ];
  return comment(theme) + lines.map(([key, value]) => `${key} ${value}\n`).join('');
}

export function alacritty(theme: Theme): string {
  const { surfaces: c, terminal } = theme;
  const names = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
  const row = (from: number): string => names.map((name, i) => `${name} = "${terminal[from + i]}"\n`).join('');
  return `${comment(theme)}[colors.primary]
background = "${c.list}"
foreground = "${c.text}"
dim_foreground = "${c.dim}"

[colors.cursor]
cursor = "${c.accentText}"
text = "${c.list}"

[colors.selection]
background = "${c.highlight}"
text = "${c.onHighlight}"

[colors.normal]
${row(0)}
[colors.bright]
${row(8)}`;
}
