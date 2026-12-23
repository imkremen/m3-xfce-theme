/** Writes what the settings window and apply.sh need: tools/generator.js and tools/wheel.json. */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import type { Mode } from '../core/design.ts';
import { tweaks, tweakValues } from '../core/tweaks.ts';
import { complete, valuesOf, type ChoiceOption, type Option, type SwitchOption, type Values } from '../core/options.ts';
import { styles } from '../styles/index.ts';
import type { Style } from '../styles/style.ts';
import { wheel } from '../styles/wheel.ts';
import { colours as looksOf, previewColours, scene, signs } from '../targets/preview.ts';

const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/** Every combination of some options. */
function combinations(options: (ChoiceOption | SwitchOption)[]): Values[] {
  return options.reduce<Values[]>((all, option) => all.flatMap((one) => valuesOf(option).map((value) => ({ ...one, [option.key]: value }))), [{}]);
}
const isChoice = (option: Option): option is ChoiceOption | SwitchOption => option.type !== 'colour';

/** Everything the window has to know about a style: its options, and how each choice looks. */
function describe({ id, title, options, design }: Style) {
  const choices = options.filter(isChoice).filter((option) => !option.live);
  const sizes = choices.filter((option) => option.type === 'choice' && option.sizes);
  const colours = choices.filter((option) => !sizes.includes(option));
  const key = (values: Values): string => Object.values(values).join(' ');
  const looks = (['dark', 'light'] as Mode[]).flatMap((mode) => combinations(colours).map((values) => [
    [mode, key(values)].join(' ').trim(),
    wheel.map(({ seed }) => {
      const look = looksOf(design(complete(options, { ...values, seed }), mode));
      return previewColours.map((name) => look[name]).join('');
    }),
  ]));
  // The forms of the preview depend only on the options of size, the colours go by name.
  const scenes = combinations(sizes).map((values) => [key(values), scene(design(complete(options, values), 'light'))]);
  const tweaked = combinations(sizes).map((values) => [key(values), tweakValues(design(complete(options, values), 'light'))]);
  return { id, title, options, looks: Object.fromEntries(looks) as Record<string, string[]>, scenes: Object.fromEntries(scenes) as Record<string, unknown>, tweaks: Object.fromEntries(tweaked) as Record<string, unknown> };
}

export async function bundle(): Promise<Record<string, string>> {
  const { outputFiles } = await build({ entryPoints: [at('./gjs.ts')], bundle: true, write: false, format: 'esm', target: 'es2022', charset: 'utf8', external: ['gi://*', 'system'], minifySyntax: true, minifyWhitespace: true, legalComments: 'inline', logLevel: 'error' });
  const lines = (all: unknown[]): string => `[\n${all.map((one) => JSON.stringify(one)).join(',\n')}\n]`;
  return { 'generator.js': outputFiles[0]!.text, 'wheel.json': `{"preview":${JSON.stringify(previewColours)},"tweaks":${JSON.stringify(tweaks)},"signs":${JSON.stringify(signs)},"colours":${lines(wheel)},"styles":${lines(styles.map(describe))}}\n` };
}

if (import.meta.main) for (const [file, text] of Object.entries(await bundle())) writeFileSync(at(`../../tools/${file}`), text);
