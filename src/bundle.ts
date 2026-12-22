/** Writes what the settings window and apply.sh need: tools/generator.js and tools/wheel.json. */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { colors, opaque, parts } from './components.ts';
import { themeOf } from './generate.ts';
import { contrastNames, tints, variantNames, type Mode } from './palette.ts';
import { wheel } from './wheel.ts';

const preview = ['accent', 'onAccent', 'window', 'raised', 'list', 'text', 'dim', 'line', 'tile', 'mark', 'button', 'onButton'] as const;
const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export async function bundle(): Promise<Record<string, string>> {
  const { outputFiles } = await build({ entryPoints: [at('./gjs.ts')], bundle: true, write: false, format: 'esm', target: 'es2022', charset: 'utf8', external: ['gi://*', 'system'], minifySyntax: true, minifyWhitespace: true, legalComments: 'inline', logLevel: 'error' });
  // For the preview in the window: the colours of every combination, in the order of `preview`.
  const colours = wheel.map((colour) => ({
    ...colour,
    looks: Object.fromEntries((['dark', 'light'] as Mode[]).flatMap((mode) => variantNames.flatMap((variant) => contrastNames.flatMap((contrast) => tints.map((tint) => {
      const { theme } = themeOf({ seed: colour.seed, mode, variant, contrast, tint });
      const c = colors(theme);
      const button = parts(theme).button.rest;
      const shown: Record<(typeof preview)[number], string> = {
        accent: c.accent, onAccent: c.onAccent, window: c.window, raised: c.raised, list: c.list, text: c.text, dim: c.dim,
        line: c.line, tile: c.highlight, mark: c.onHighlight, button: opaque(button.bg!), onButton: button.fg!,
      };
      return [`${mode} ${variant} ${contrast} ${tint}`, preview.map((name) => shown[name]).join('')];
    }))))),
  }));
  return { 'generator.js': outputFiles[0]!.text, 'wheel.json': `{"preview":${JSON.stringify(preview)},"colours":[\n${colours.map((colour) => JSON.stringify(colour)).join(',\n')}\n]}\n` };
}

if (import.meta.main) for (const [file, text] of Object.entries(await bundle())) writeFileSync(at(`../tools/${file}`), text);
