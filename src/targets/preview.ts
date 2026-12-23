import { opaque, type Design } from '../core/design.ts';

/**
 * The preview in the Onecoat window: a small desktop in the chosen look. It is made here from the design, like the
 * files of a theme, so that it cannot differ from them; settings.py only paints what it is told.
 * The window gets it either from the running generator (`gjs -m generator.js preview`), for exactly the choice of the
 * user, or, without gjs, from the tables of wheel.json.
 */

/** The colours of the preview, in this order. */
export const previewColours = ['accent', 'onAccent', 'window', 'raised', 'list', 'text', 'dim', 'line', 'tile', 'mark', 'folder', 'folderMark', 'button', 'onButton', 'buttonLine', 'row', 'onRow', 'marker', 'close', 'minimize', 'maximize'] as const;
export type PreviewColour = (typeof previewColours)[number];

export function colours({ surfaces: c, parts, icons }: Design): Record<PreviewColour, string> {
  const { button, row, closeButton, minimizeButton, maximizeButton } = parts;
  const fill = opaque(button.rest.bg!);
  const chosen = row.selected!.rest;
  const border = button.rest.border ?? button.border ?? fill;
  return {
    accent: c.accent, onAccent: c.onAccent, window: c.window, raised: c.raised, list: c.list, text: c.text, dim: c.dim, line: c.line,
    tile: icons.tile.bg, mark: icons.tile.mark, folder: icons.folder.bg, folderMark: icons.folder.mark,
    button: fill, onButton: button.rest.fg!, buttonLine: typeof border === 'string' ? (border === 'transparent' ? fill : border) : border[0],
    row: opaque(chosen.bg!), onRow: chosen.fg!, marker: row.marker?.color ?? opaque(chosen.bg!),
    close: opaque(closeButton.rest.bg!), minimize: opaque(minimizeButton.rest.bg!), maximize: opaque(maximizeButton.rest.bg!),
  };
}

/** Outlines on a 24 px grid, as the icons of the theme have them. */
export const signs = {
  folder: [[3, 19, 3, 5, 10, 5, 12, 8, 21, 8, 21, 19, 3, 19]],
  terminal: [[3, 4, 21, 4, 21, 20, 3, 20, 3, 4], [7, 9, 10, 12, 7, 15], [13, 15, 17, 15]],
  sliders: [[4, 8, 20, 8], [4, 16, 20, 16], [15, 5, 15, 11], [9, 13, 9, 19]],
  grid: [4, 14].flatMap((x) => [4, 14].map((y) => [x, y, x + 6, y, x + 6, y + 6, x, y + 6, x, y])),
  close: [[7, 7, 17, 17], [17, 7, 7, 17]],
  check: [[5, 12, 10, 17, 19, 7]],
  /** And a circle of radius 9 around it. */
  play: [[9, 7, 17, 12, 9, 17, 9, 7]],
} as const satisfies Record<string, readonly (readonly number[])[]>;
export type Sign = keyof typeof signs;

/**
 * What the window chose besides the theme. A step with `when` is painted only when that is on, or with "!" only
 * when it is off.
 */
export const previewFlags = ['sharp', 'coloured', 'menuIcons', 'smooth'] as const;
type When = (typeof previewFlags)[number] | `!${(typeof previewFlags)[number]}`;

/** A colour of the preview by its name, or a colour of its own such as the white of a logo. */
type Paint = PreviewColour | `#${string}`;
export type Step = { when?: When } & (
  /** The wallpaper of the user, or this colour where there is none. */
  | { do: 'wallpaper'; colour: Paint }
  | { do: 'rect'; at: [x: number, y: number, width: number, height: number]; radius: number; fill: Paint; line?: Paint; clip?: [x: number, y: number, width: number, height: number, radius: number] }
  /** A soft shadow under a rounded rectangle. */
  | { do: 'shadow'; at: [x: number, y: number, width: number, height: number]; radius: number }
  | { do: 'circle'; at: [x: number, y: number, radius: number]; fill: Paint }
  /** English words, which the window translates; `room` is the width they may take, longer ones end in dots. */
  | { do: 'text'; at: [x: number, y: number, room: number]; words: string; colour: Paint; middle?: boolean }
  | { do: 'sign'; kind: Sign; at: [x: number, y: number, size: number]; colour: Paint }
);

export const previewSize = { width: 356, height: 228 } as const;
/** Every text of the preview, for translations.json. */
export const previewWords = ['Files', 'Documents', 'Music', 'Terminal', 'Plain text', 'Secondary text', 'Close', 'Save'] as const;

/** The steps of the preview. Only the forms come from the design here; the colours go by name. */
export function scene({ metrics, parts, windowButtons }: Design): Step[] {
  const { height } = previewSize;
  const large = metrics.control > 24;
  // The whole desktop is drawn smaller than it is.
  const corner = metrics.windowRadius * 0.75;
  const small = Math.max(parts.row.radius * 0.6, 0.01);
  const steps: Step[] = [{ do: 'wallpaper', colour: 'tile' }];

  // The panel on the left, with the marks of open windows; the first one is active.
  steps.push({ do: 'rect', at: [0, 0, 28, height], radius: 0, fill: 'raised' });
  (['folder', 'terminal', 'sliders', 'play'] as const).forEach((kind, i) => steps.push({ do: 'sign', kind, at: [6, 10 + i * 26, 16], colour: 'text' }));
  ([[8, 'accent'], [4, 'dim']] as const).forEach(([long, colour], i) => steps.push({ do: 'rect', at: [1, 18 + i * 26 - long / 2, 1.5, long], radius: 0, fill: colour }));
  steps.push({ do: 'sign', kind: 'grid', at: [6, height - 24, 16], colour: 'accent' });

  // A window of the file manager.
  const [left, top, width, tall] = [42, 14, 300, 200];
  steps.push({ when: 'smooth', do: 'shadow', at: [left, top, width, tall], radius: corner });
  steps.push({ do: 'rect', at: [left, top, width, tall], radius: corner, fill: 'window' });
  steps.push({ do: 'rect', at: [left, top, width, 26], radius: 0, fill: 'raised', clip: [left, top, width, tall, corner] });
  steps.push(windowButtons.title === 'center'
    ? { do: 'text', at: [left + width / 2, top + 13, 180], words: 'Files', colour: 'text', middle: true }
    : { do: 'text', at: [left + 14, top + 13, 250], words: 'Files', colour: 'text' });
  if (windowButtons.side === 'left') {
    (['close', 'minimize', 'maximize'] as const).forEach((part, i) => steps.push({ do: 'circle', at: [left + 16 + i * 15, top + 13, 5], fill: part }));
  } else {
    steps.push({ do: 'sign', kind: 'close', at: [left + width - 24, top + 6, 14], colour: 'text' });
  }

  // The side bar with the selected row.
  steps.push({ do: 'rect', at: [left + 10, top + 34, 104, 122], radius: 6, fill: 'list' });
  const [line, button] = large ? [32, 30] : [26, 24];
  steps.push({ do: 'rect', at: [left + 14, top + 38, 96, line - 4], radius: small, fill: 'row' });
  if (parts.row.marker) steps.push({ do: 'rect', at: [left + 14, top + 38 + (line - 4) / 2 - 6, 2, 12], radius: 1, fill: 'marker' });
  ([['Documents', 'folder'], ['Music', 'play'], ['Terminal', 'terminal']] as const).forEach(([words, kind], i) => {
    const colour = i === 0 ? 'onRow' : 'text';
    const middle = top + 38 + (line - 4) / 2 + i * line;
    steps.push({ when: 'menuIcons', do: 'sign', kind, at: [left + 19, middle - 7, 14], colour });
    steps.push({ when: 'menuIcons', do: 'text', at: [left + 39, middle, 71], words, colour });
    steps.push({ when: '!menuIcons', do: 'text', at: [left + 21, middle, 89], words, colour });
  });

  // Icons: a folder, a setting, a program.
  (['folder', 'sliders', 'play'] as const).forEach((kind, i) => {
    const [x, y] = [left + 126 + i * 56, top + 36];
    const fill = kind === 'folder' ? 'folder' : 'tile';
    steps.push({ when: 'sharp', do: 'rect', at: [x, y, 44, 44], radius: 0.01, fill });
    steps.push({ when: '!sharp', do: 'rect', at: [x, y, 44, 44], radius: 12, fill });
    const sign: Step = { do: 'sign', kind, at: [x + 10, y + 10, 24], colour: kind === 'folder' ? 'folderMark' : 'mark' };
    if (kind !== 'play') return void steps.push(sign);
    // With logos in colour, the program has one: this stands for it.
    steps.push({ ...sign, when: '!coloured' });
    steps.push({ when: 'coloured', do: 'circle', at: [x + 22, y + 22, 14], fill: '#F27319' });
    steps.push({ ...sign, when: 'coloured', colour: '#FFFFFF' });
  });

  // A ticked box, two lines of text and a slider.
  steps.push({ do: 'rect', at: [left + 127, top + 95, 16, 16], radius: parts.check.radius, fill: 'accent' });
  steps.push({ do: 'sign', kind: 'check', at: [left + 129, top + 97, 12], colour: 'onAccent' });
  steps.push({ do: 'text', at: [left + 150, top + 103, 144], words: 'Plain text', colour: 'text' });
  steps.push({ do: 'text', at: [left + 150, top + 120, 144], words: 'Secondary text', colour: 'dim' });
  steps.push({ do: 'rect', at: [left + 126, top + 140, 160, 4], radius: 2, fill: 'line' });
  steps.push({ do: 'rect', at: [left + 126, top + 140, 96, 4], radius: 2, fill: 'accent' });

  // A button and the main button.
  for (const [x, wide, words, ground, mark, edge] of [[left + 126, 74, 'Close', 'button', 'onButton', 'buttonLine'], [left + 206, 84, 'Save', 'accent', 'onAccent', 'accent']] as const) {
    steps.push({ do: 'rect', at: [x + 0.5, top + tall - 9.5 - button, wide - 1, button - 1], radius: Math.min(parts.button.radius, (button - 1) / 2), fill: ground, line: edge });
    steps.push({ do: 'text', at: [x + wide / 2, top + tall - 10 - button / 2, wide - 12], words, colour: mark, middle: true });
  }
  return steps;
}

/** Everything the window needs for one theme: its colours by name, and the steps. */
export const preview = (design: Design): { colours: Record<PreviewColour, string>; scene: Step[] } => ({ colours: colours(design), scene: scene(design) });
