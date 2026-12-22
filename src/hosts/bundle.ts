/** Writes what the settings window and apply.sh need: tools/generator.js and tools/wheel.json. */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { opaque, type Mode, type Theme } from '../core/design.ts';
import { complete, valuesOf, type ChoiceOption, type Option, type SwitchOption, type Values } from '../core/options.ts';
import { styles } from '../styles/index.ts';
import type { Style } from '../styles/style.ts';
import { wheel } from '../styles/wheel.ts';

const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/** The colours of the preview in the window, in this order. */
const preview = ['accent', 'onAccent', 'window', 'raised', 'list', 'text', 'dim', 'line', 'tile', 'mark', 'folder', 'folderMark', 'button', 'onButton', 'buttonLine', 'row', 'onRow', 'marker', 'close', 'minimize', 'maximize'] as const;
function shown({ surfaces: c, parts, icons }: Omit<Theme, 'name'>): Record<(typeof preview)[number], string> {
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
/** The forms of the preview. */
const shapeOf = ({ metrics: t, parts, windowButtons }: Omit<Theme, 'name'>): Record<string, number | string> => ({
  window: t.windowRadius, control: t.control, bar: t.bar, button: parts.button.radius, row: parts.row.radius, check: parts.check.radius, field: parts.field.radius,
  side: windowButtons.side, title: windowButtons.title, signs: windowButtons.signs,
});

/** Every combination of some options. */
function combinations(options: (ChoiceOption | SwitchOption)[]): Values[] {
  return options.reduce<Values[]>((all, option) => all.flatMap((one) => valuesOf(option).map((value) => ({ ...one, [option.key]: value }))), [{}]);
}
const isChoice = (option: Option): option is ChoiceOption | SwitchOption => option.type !== 'colour';

/** Everything the window has to know about a style: its options, and how each choice looks. */
function describe({ id, title, options, design }: Style) {
  const choices = options.filter(isChoice);
  const sizes = choices.filter((option) => option.type === 'choice' && option.sizes);
  const colours = choices.filter((option) => !sizes.includes(option));
  const key = (values: Values): string => Object.values(values).join(' ');
  const looks = (['dark', 'light'] as Mode[]).flatMap((mode) => combinations(colours).map((values) => [
    [mode, key(values)].join(' ').trim(),
    wheel.map(({ seed }) => {
      const look = shown(design(complete(options, { ...values, seed }), mode));
      return preview.map((name) => look[name]).join('');
    }),
  ]));
  const shapes = combinations(sizes).map((values) => [key(values), shapeOf(design(complete(options, values), 'light'))]);
  return { id, title, options, looks: Object.fromEntries(looks) as Record<string, string[]>, shapes: Object.fromEntries(shapes) as Record<string, unknown> };
}

export async function bundle(): Promise<Record<string, string>> {
  const { outputFiles } = await build({ entryPoints: [at('./gjs.ts')], bundle: true, write: false, format: 'esm', target: 'es2022', charset: 'utf8', external: ['gi://*', 'system'], minifySyntax: true, minifyWhitespace: true, legalComments: 'inline', logLevel: 'error' });
  const lines = (all: unknown[]): string => `[\n${all.map((one) => JSON.stringify(one)).join(',\n')}\n]`;
  return { 'generator.js': outputFiles[0]!.text, 'wheel.json': `{"preview":${JSON.stringify(preview)},"colours":${lines(wheel)},"styles":${lines(styles.map(describe))}}\n` };
}

if (import.meta.main) for (const [file, text] of Object.entries(await bundle())) writeFileSync(at(`../../tools/${file}`), text);
