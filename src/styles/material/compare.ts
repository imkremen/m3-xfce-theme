import { readFileSync } from 'node:fs';
import { createPalette, roleNames, type Palette } from './palette.ts';

const seeds: Record<string, string> = { фіолетовий: '#6750A4', зелений: '#3A6A20', синій: '#36618E' };

/** Read the hand-written palettes `P` from the mockup source. */
export function readMockPalettes(): Record<string, { dark: Palette; light: Palette }> {
  const source = readFileSync(new URL('../../../prototype/build.py', import.meta.url), 'utf8');
  const row = '((?:[0-9A-F]{6} ){19}[0-9A-F]{6})';
  const parse = (text: string) =>
    Object.fromEntries(text.split(' ').map((hex, i) => [roleNames[i], `#${hex}`])) as Palette;
  const found = [...source.matchAll(new RegExp(`'([^'\\n]+)':\\['${row}','${row}'\\]`, 'g'))];
  return Object.fromEntries(found.map((m) => [m[1]!, { dark: parse(m[2]!), light: parse(m[3]!) }]));
}

export function compare() {
  return Object.entries(readMockPalettes()).flatMap(([name, mock]) =>
    (['dark', 'light'] as const).map((mode) => {
      const library = createPalette(seeds[name]!, mode);
      const differences = roleNames
        .filter((role) => mock[mode][role] !== library[role])
        .map((role) => ({ role, mock: mock[mode][role], library: library[role] }));
      return { name, mode, differences };
    }),
  );
}

if (import.meta.main) {
  for (const { name, mode, differences } of compare()) {
    console.log(`\n${name}, ${mode === 'dark' ? 'темна' : 'світла'}: ${differences.length} із ${roleNames.length}`);
    for (const d of differences) console.log(`  ${d.role.padEnd(7)} макет ${d.mock}  бібліотека ${d.library}`);
  }
}
