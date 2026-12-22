/**
 * Fingerprints of every file of some Material themes. A change of the code that should not change these themes leaves
 * test/reference.json as it is. After a change of the look itself, renew it: npm run reference.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Options } from '../src/generate.ts';
import { iconFiles } from '../src/targets/icons.ts';
import { generate } from './made.ts';

const themes: Record<string, Options> = {
  dark: { seed: '#6750A4', mode: 'dark' },
  light: { seed: '#6750A4', mode: 'light' },
  grey: { seed: '#36618E', mode: 'dark', tint: 0, contrast: 'high' },
  everything: { seed: '#3A6A20', mode: 'light', variant: 'vibrant', contrast: 'high', tint: 3, density: 'comfortable' },
  own: { seed: '#C08A2B', mode: 'light', tint: 2, density: 'comfortable' },
};
const path = fileURLToPath(new URL('./reference.json', import.meta.url));

type Files = Record<string, string | Uint8Array>;
/** Without the name of the theme and the lines that only say where the file comes from. */
function fingerprint(files: Files, name: string): string {
  const hash = createHash('sha256');
  for (const file of Object.keys(files).sort()) {
    const data = files[file]!;
    hash.update(`${file.replaceAll(name, 'NAME')}\0`);
    hash.update(typeof data === 'string' ? data.replaceAll(name, 'NAME').replace(/^.*(generated from|^Comment=|^comment=).*$/gm, '') : data);
  }
  return hash.digest('hex').slice(0, 16);
}

export function fingerprints(): Record<string, Record<string, string>> {
  return Object.fromEntries(Object.entries(themes).map(([label, options]) => {
    const { theme, files, icons, frames } = generate(options);
    const parts: Record<string, Files> = { icons, 'icons sharp': iconFiles(theme, 'sharp') };
    for (const [suffix, all] of Object.entries(frames)) parts[`frames ${suffix}`] = all;
    // Pictures of a folder together, texts one by one: a difference should say where to look.
    for (const [file, data] of Object.entries(files)) {
      if (file === 'theme.json') continue;
      if (typeof data === 'string') parts[file] = { [file]: data };
      else (parts[file.slice(0, file.lastIndexOf('/'))] ??= {})[file] = data;
    }
    return [label, Object.fromEntries(Object.entries(parts).map(([part, all]) => [part.replaceAll(theme.name, 'NAME'), fingerprint(all, theme.name)]))];
  }));
}

export const saved = (): Record<string, Record<string, string>> => JSON.parse(readFileSync(path, 'utf8')) as Record<string, Record<string, string>>;

if (import.meta.main) writeFileSync(path, `${JSON.stringify(fingerprints(), null, 1)}\n`);
