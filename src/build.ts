import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { folders, targetNames, themeOf } from './generate.ts';
import './node.ts';
import { densities } from './tokens.ts';
import { contrastNames, tints, variantNames } from './palette.ts';

function main() {
  const { values } = parseArgs({
    options: {
      seed: { type: 'string' },
      mode: { type: 'string' },
      variant: { type: 'string', default: 'tonal' },
      contrast: { type: 'string', default: 'standard' },
      tint: { type: 'string', default: '1' },
      density: { type: 'string', default: 'compact' },
      name: { type: 'string' },
      target: { type: 'string', default: targetNames.join() },
    },
  });
  const variant = variantNames.find((v) => v === values.variant);
  const contrast = contrastNames.find((v) => v === values.contrast);
  const tint = tints.find((t) => String(t) === values.tint);
  const density = densities.find((v) => v === values.density);
  const targets = targetNames.filter((name) => values.target.split(',').includes(name));
  if (targets.length !== new Set(values.target.split(',')).size) throw new Error(`--target takes a comma-separated list of ${targetNames.join(', ')}`);
  if (!values.seed || !density || tint === undefined || !variant || !contrast || (values.mode !== 'light' && values.mode !== 'dark')) {
    throw new Error('usage: npm run build -- --seed "#6750A4" --mode light|dark [--variant tonal|vibrant] [--contrast standard|high] [--tint 0|1|2|3] [--density compact|comfortable] [--target gtk,xfwm4,kvantum,icons] [--name NAME]');
  }
  const { theme, report } = themeOf({ seed: values.seed, mode: values.mode, variant, contrast, tint, density, name: values.name });
  const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
  for (const [folder, content] of Object.entries(folders(theme, { targets }))) {
    rmSync(join(dist, folder), { recursive: true, force: true });
    for (const [file, data] of Object.entries(content)) {
      const path = join(dist, folder, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, data);
    }
    console.log(`dist/${folder}: files ${Object.keys(content).length}`);
  }
  console.log('Lowest text contrast (rest / hover / pressed):');
  for (const row of report.rows) {
    console.log(`  ${row.title.padEnd(28)} ${[row.rest, row.hover, row.pressed].map((n) => n.toFixed(2)).join(' / ')}`);
  }
  for (const line of report.reduced) console.log(`  ! ${line}`);
  console.log('  Disabled elements (38%) are not checked: WCAG sets no limit for them.');
}

if (import.meta.main) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
