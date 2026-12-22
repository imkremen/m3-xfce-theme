import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { readings } from '../core/contrast.ts';
import { valuesOf } from '../core/options.ts';
import { folders, make } from '../generate.ts';
import { styles } from '../styles/index.ts';
import { targetNames } from '../targets/index.ts';
import './node.ts';

function main() {
  const keys = [...new Set(styles.flatMap((style) => style.options.map((option) => option.key)))];
  const { values } = parseArgs({ options: Object.fromEntries([...keys, 'style', 'mode', 'name', 'target'].map((key) => [key, { type: 'string' as const }])) });
  const { style = 'material', mode, name, target = targetNames.join(), ...options } = values as Record<string, string | undefined>;
  const only = targetNames.filter((one) => target.split(',').includes(one));
  if (only.length !== new Set(target.split(',')).size) throw new Error(`--target takes a comma-separated list of ${targetNames.join(', ')}`);
  if (mode !== 'light' && mode !== 'dark') {
    const list = styles.map((one) => `  --style ${one.id} ${one.options.map((option) => `[--${option.key} ${option.type === 'colour' ? '"#RRGGBB"' : valuesOf(option).join('|')}]`).join(' ')}`);
    throw new Error(`usage: npm run build -- --mode light|dark [--style STYLE] [--target ${targetNames.join()}] [--name NAME]\n${list.join('\n')}`);
  }
  const made = make({ style, options }, mode, name);
  if (made.warnings.length) throw new Error(made.warnings.join('\n'));
  const dist = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');
  for (const [folder, content] of Object.entries(folders(made, only))) {
    rmSync(join(dist, folder), { recursive: true, force: true });
    for (const [file, data] of Object.entries(content)) {
      const path = join(dist, folder, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, data);
    }
    console.log(`dist/${folder}: files ${Object.keys(content).length}`);
  }
  console.log('Lowest contrast:');
  for (const { what, ratio } of readings(made.theme).sort((a, b) => a.ratio - b.ratio).slice(0, 10)) console.log(`  ${ratio.toFixed(2)}:1  ${what}`);
  console.log('Disabled parts are not checked: WCAG sets no limit for them.');
}

if (import.meta.main) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
