import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { contrast } from '../src/core/colour.ts';
import { readings, unreadable } from '../src/core/contrast.ts';
import { complete, valuesOf } from '../src/core/options.ts';
import { readThemeFile } from '../src/core/theme-file.ts';
import { folders, make, themeOf } from '../src/generate.ts';
import { styles } from '../src/styles/index.ts';
import { createCmfPalette } from '../src/styles/material/cmf.ts';
import type { Contrast, Role } from '../src/styles/material/palette.ts';
import { wheel } from '../src/styles/wheel.ts';
import { version } from '../src/version.ts';
import '../src/hosts/node.ts';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('styles and targets do not know about each other', () => {
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).map((path) => path.replaceAll('\\', '/')).filter((path) => path.endsWith('.ts'));
  const forbidden: [folder: string, imports: RegExp][] = [
    ['core/', /from '\.\.\/(styles|targets|hosts)/],
    ['styles/', /from '[./]*\/(targets|hosts)/],
    ['targets/', /from '[./]*\/(styles|hosts)/],
  ];
  for (const [folder, imports] of forbidden) {
    const mine = files.filter((path) => path.startsWith(folder));
    assert.ok(mine.length > 1, folder);
    for (const path of mine) assert.doesNotMatch(read(`src/${path}`), imports, path);
  }
  // A target that asks for the style would need a change for every new one.
  for (const path of files.filter((one) => one.startsWith('targets/'))) assert.doesNotMatch(read(`src/${path}`), /style\s*===\s*'(?!sharp|rounded)|theme\.style\s*[!=]==/, path);
});

test('every style can be read in every colour and with every option', () => {
  for (const style of styles) {
    const changes = [{}, ...style.options.flatMap((option) => (option.type === 'colour' ? [] : valuesOf(option).filter((value) => value !== option.default).map((value) => ({ [option.key]: value }))))];
    for (const seed of ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#000000', '#FFFFFF', '#6750A4']) {
      for (const mode of ['dark', 'light'] as const) {
        for (const change of changes) assert.deepEqual(unreadable(style.design(complete(style.options, { seed, ...change }), mode)), [], `${style.id} ${seed} ${mode} ${JSON.stringify(change)}`);
      }
    }
  }
});

test('every combination of the options of Material can be read', () => {
  const [material] = styles;
  const options = material!.options.filter((option) => option.type !== 'colour' && option.key !== 'density');
  const combinations = options.reduce<Record<string, string>[]>((all, option) => all.flatMap((one) => (option.type === 'colour' ? [] : valuesOf(option).map((value) => ({ ...one, [option.key]: value })))), [{}]);
  assert.equal(combinations.length, 3 * 4 * 3);
  for (const seed of ['#6750A4', '#984717', '#36618E', '#FFFF00', '#808080']) for (const mode of ['dark', 'light'] as const) for (const values of combinations) {
    const design = material!.design(complete(material!.options, { seed, ...values }), mode);
    const label = `${seed} ${mode} ${JSON.stringify(values)}`;
    assert.deepEqual(unreadable(design), [], label);
    // Programs put icons and text in the usual colour on quiet buttons, and marks in the accent on selected parts.
    const quiet = String(design.parts.button.rest.bg);
    assert.ok(contrast(design.surfaces.text, quiet) >= design.readable, label);
    assert.ok(contrast(design.surfaces.accent, quiet) >= 3, label);
  }
});

test('Colours change only the accents, the tint only the backgrounds and their text', () => {
  const grounds = ['window', 'list', 'raised', 'dialog', 'base', 'track', 'text', 'dim', 'line', 'outline'] as const;
  for (const mode of ['dark', 'light'] as const) for (const { seed } of wheel) {
    const surfaces = (variant: 'tonal' | 'vibrant' | 'neutral', tint: 0 | 1 | 2 | 3) => themeOf({ seed, mode, variant, tint }).theme.surfaces;
    const usual = surfaces('tonal', 1);
    for (const variant of ['vibrant', 'neutral'] as const) {
      const other = surfaces(variant, 1);
      assert.deepEqual(grounds.map((name) => other[name]), grounds.map((name) => usual[name]), `${seed} ${mode} ${variant}`);
      assert.notEqual(other.accent, usual.accent, `${seed} ${mode} ${variant}`);
    }
    for (const tint of [0, 2, 3] as const) assert.equal(surfaces('tonal', tint).accent, usual.accent, `${seed} ${mode} tint ${tint}`);
  }
});

test("Material 2026 has the colours of Google's own code, except for quiet buttons", () => {
  // Written by the code of material-color-utilities on GitHub (December 2026), which npm does not have yet.
  const { roles, colours } = JSON.parse(read('test/cmf.json')) as { roles: string; colours: Record<string, string> };
  assert.equal(Object.keys(colours).length, 30);
  for (const [label, expected] of Object.entries(colours)) {
    const [seed, mode, level] = label.split(' ') as [string, 'dark' | 'light', Contrast];
    const palette = createCmfPalette(seed, mode, level);
    assert.equal(roles.split(' ').map((role) => palette[role as Role]).join(' '), expected, label);
  }
});

test('Material 2026 is readable with any colour', () => {
  const surfaces = (seed: string, mode: 'dark' | 'light') => themeOf({ style: 'material-2026', seed, mode }).theme.surfaces;
  const style = styles.find(({ id }) => id === 'material-2026')!;
  assert.deepEqual(style.options.map(({ key }) => key), ['seed', 'density', 'contrast']);
  for (const seed of [...wheel.map((one) => one.seed), '#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#000000', '#FFFFFF', '#808080']) for (const mode of ['dark', 'light'] as const) {
    for (const level of ['standard', 'medium', 'high']) {
      const label = `${seed} ${mode} ${level}`;
      const design = style.design(complete(style.options, { seed, contrast: level }), mode);
      assert.deepEqual(unreadable(design), [], label);
      const quiet = String(design.parts.button.rest.bg);
      assert.ok(contrast(design.surfaces.text, quiet) >= design.readable, label);
      assert.ok(contrast(design.surfaces.accent, quiet) >= 3, label);
    }
    assert.notEqual(surfaces(seed, mode).accent, surfaces(seed, mode).error, `${seed} ${mode}`);
  }
});

test('more contrast is more contrast', () => {
  for (const mode of ['dark', 'light'] as const) {
    const [low, middle, high] = ['standard', 'medium', 'high'].map((level) => {
      const { surfaces } = themeOf({ mode, contrast: level }).theme;
      return contrast(surfaces.accentText, surfaces.window) + contrast(surfaces.dim, surfaces.window);
    });
    assert.ok(low! < middle! && middle! < high!, `${mode}: ${low} ${middle} ${high}`);
  }
});

test('a design is plain data, with its colours in full', () => {
  for (const style of styles) {
    const design = style.design(complete(style.options, {}), 'dark');
    // Undefined would vanish, functions too.
    assert.deepEqual(JSON.parse(JSON.stringify(design)), JSON.parse(JSON.stringify(structuredClone(design))));
    for (const [name, colour] of Object.entries(design.surfaces)) assert.match(colour, /^#[0-9A-F]{6}$/, `${style.id} ${name}`);
    const { button } = design.parts;
    // The border of a button stays when only its colours change, so everything that looks like another button has to say what becomes of it.
    if (button.border) for (const name of ['primaryButton', 'dangerButton', 'flatButton', 'barButton', 'menuButton', 'fieldButton', 'windowButton', 'closeButton'] as const) assert.ok(design.parts[name].rest.border, `${style.id} ${name}`);
  }
});

test('options: missing and wrong values become the default, with a warning', () => {
  const said: string[] = [];
  const values = complete(styles[0]!.options, { seed: '36618e', tint: 2, density: 'huge', colour: 'red' }, (text) => said.push(text));
  assert.deepEqual(values, { seed: '#36618E', variant: 'tonal', tint: '2', density: 'compact', contrast: 'standard' });
  assert.deepEqual(said, ['unknown option "colour"', 'density cannot be "huge", used compact']);
});

test('a theme file gives the same theme again, another choice another name', () => {
  const file = { style: 'material', options: { seed: '#36618E', tint: 2 }, overrides: { 'metrics.menuRadius': 4 } };
  const made = make(file, 'dark');
  assert.match(made.theme.name, /^Blue-Dark-[0-9a-f]{6}$/);
  assert.equal(made.theme.metrics.menuRadius, 4);
  const stored = String(folders(made, ['kvantum'])[made.theme.name]!['theme.json']);
  assert.equal(make(readThemeFile(stored), 'dark').theme.name, made.theme.name);
  assert.equal(JSON.parse(stored).version, version);
  assert.equal(make(file, 'light').theme.name, made.theme.name.replace('Dark', 'Light'));
  for (const other of [{ ...file, overrides: {} }, { ...file, options: { seed: '#36618E' } }, { ...file, name: 'Work' }]) assert.notEqual(make(other, 'dark').theme.name, made.theme.name);
  assert.match(make({ ...file, name: 'Work' }, 'dark').theme.name, /^Work-Dark-/);
});

test('a theme file changes only what is in the design', () => {
  const bad = { 'metrics.nothing': 1, 'metrics.menuRadius': '4px', 'surfaces.window': 'red; }', 'parts.button.constructor.name': 'x', '__proto__.x': 1, 'style': '#FFFFFF' };
  const { warnings, theme } = make({ style: 'material', options: {}, overrides: { ...bad, 'surfaces.text': '#777777', 'parts.button.padding.1': 20 } }, 'dark');
  for (const path of Object.keys(bad)) assert.ok(warnings.some((line) => line.includes(`"${path}"`)), path);
  // A change that is hard to read is the user's own choice, so there is only a warning.
  assert.ok(warnings.some((line) => line.startsWith('text on window')));
  assert.equal(theme.parts.button.padding[1], 20);
  for (const text of ['[]', '{}', '{"format":2}', '{"format":1,"options":[]}', '{"format":1,"name":"../x"}', 'x']) assert.throws(() => readThemeFile(text), Error, text);
});

test('the check of contrast sees texts, lines and states', () => {
  const { theme } = themeOf({ seed: '#6750A4', mode: 'dark' });
  const seen = readings(theme).map(({ what }) => what);
  for (const what of ['text on window', 'focus line on list', 'button, pressed', 'cell, selected rest', 'check, selected rest', 'menuItem, hover']) assert.ok(seen.includes(what), what);
  theme.parts.button.hover = { bg: theme.parts.button.rest.fg! };
  assert.deepEqual(unreadable(theme), ['button, hover: 1.00:1 instead of 4.5:1']);
});

test('one version everywhere', () => {
  assert.equal((JSON.parse(read('package.json')) as { version: string }).version, version);
  assert.ok(read('tools/apply.sh').includes(`\nversion=${version}\n`));
});

test('a menu of Material has no line in the light theme and a faint one in the dark, at more contrast the full one', () => {
  const menu = (mode: 'dark' | 'light', level = 'standard') => {
    const { surfaces, parts } = make({ style: 'material', options: { contrast: level }, overrides: {} }, mode).theme;
    return { border: parts.menu.border as string, ground: surfaces.raised, line: surfaces.line };
  };
  assert.equal(menu('light').border, 'transparent');
  const dark = menu('dark');
  assert.ok(contrast(dark.border, dark.ground) > 1.05, 'seen');
  assert.ok(contrast(dark.border, dark.ground) < contrast(dark.line, dark.ground), 'fainter than other lines');
  for (const mode of ['dark', 'light'] as const) for (const level of ['medium', 'high']) assert.equal(menu(mode, level).border, menu(mode, level).line);
});

test('styles have controls of their own form, and Material keeps the usual ones', () => {
  const files = (style: string) => {
    const made = make({ style, options: {}, overrides: {} }, 'dark');
    const all = folders(made, ['gtk', 'kvantum'])[made.theme.name]!;
    const text = (end: string): string => String(all[Object.keys(all).find((file) => file.endsWith(end))!]);
    return { css: [text('gtk-3.0/gtk.css'), text('gtk-4.0/gtk.css')], kvantum: text('.kvconfig'), svg: text('.svg'), assets: Object.keys(all).filter((file) => file.includes('assets/both')).length };
  };
  for (const style of ['material', 'material-2026']) for (const css of files(style).css) assert.ok(!css.includes('/* Forms of this style */'), style);
  const [facet, pearl] = [files('facet'), files('pearl')];
  for (const css of facet.css) for (const rule of ['check:indeterminate,', 'object-select-symbolic', 'tab:hover:not(:checked)', 'min-height: 2px']) assert.ok(css.includes(rule), rule);
  for (const css of pearl.css) for (const rule of ['notebook > header > tabs {', 'assets/both.png', 'entry.search', 'scale.horizontal slider']) assert.ok(css.includes(rule), rule);
  assert.equal(pearl.assets, 4);
  assert.equal(facet.assets, 0);
  for (const { svg } of [facet, pearl]) assert.ok(svg.includes('id="menu-checkbox-checked-normal"'));
  assert.ok(facet.svg.includes('id="progress-normal"') && facet.kvantum.includes('progressbar_thickness=2'));
  assert.ok(pearl.kvantum.includes('slider_handle_length=24'));
});
