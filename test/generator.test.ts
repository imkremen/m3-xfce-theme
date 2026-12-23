import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { contrast, minimum, overlay } from '../src/core/colour.ts';
import { sharedSelection, surfaceNames, unfocusedSelection } from '../src/core/design.ts';
import { answer, folders as foldersOf, make, themeOf } from '../src/generate.ts';
import { bundle } from '../src/hosts/bundle.ts';
import { targetNames, targetsFor } from '../src/targets/index.ts';
import { previewColours, previewFlags, previewWords, scene, signs, type Step } from '../src/targets/preview.ts';
import { compare, readMockPalettes } from '../src/styles/material/compare.ts';
import { contrastNames, createPalette, tints, variantNames } from '../src/styles/material/palette.ts';
import { checkContrast } from '../src/styles/material/states.ts';
import { densities, tokens } from '../src/styles/material/tokens.ts';
import { styles } from '../src/styles/index.ts';
import { tweakOverrides, tweaks, tweakValues } from '../src/core/tweaks.ts';
import { wheel } from '../src/styles/wheel.ts';
import { ownFolder } from '../src/targets/icon-folder.ts';
import { iconFiles } from '../src/targets/icons.ts';
import { generate } from './made.ts';

const variants = ['#6750A4', '#3A6A20', '#36618E'].flatMap((seed) =>
  (['dark', 'light'] as const).map((mode) => ({ seed, mode, ...generate({ seed, mode }), palette: createPalette(seed, mode) })),
);

function pngInfo(data: string | Uint8Array): { width: number; height: number } {
  assert.ok(data instanceof Uint8Array);
  const buffer = Buffer.from(data);
  assert.equal(buffer.toString('latin1', 1, 4), 'PNG');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

test('contrast follows the WCAG formula', () => {
  assert.equal(contrast('#000000', '#FFFFFF'), 21);
  assert.equal(contrast('#777777', '#FFFFFF').toFixed(2), '4.48');
  assert.equal(overlay('#000000', '#FFFFFF', 0.5), '#808080');
});

test('text stays at 4.5:1 for any hue, in every state', () => {
  for (const seed of ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#000000', '#FFFFFF']) {
    for (const mode of ['dark', 'light'] as const) {
      for (const variant of variantNames) {
        const palette = createPalette(seed, mode, variant);
        for (const row of checkContrast(palette).rows) {
          const label = `${seed} ${mode} ${variant} ${row.kind}`;
          assert.ok(Math.min(row.rest, row.hover, row.pressed) >= 4.5, label);
          if (row.state.pressed) assert.ok(row.state.pressed > row.state.hover, label);
        }
        // Window indicators are graphics, so WCAG asks for 3:1.
        assert.ok(contrast(palette.p, palette.sc) >= 3, `${seed} ${mode} ${variant} active indicator`);
        assert.ok(contrast(palette.ov, palette.con) >= 3, `${seed} ${mode} ${variant} running indicator`);
      }
    }
  }
});

test('unreadable text stops the build', () => {
  const palette = createPalette('#6750A4', 'light');
  assert.throws(() => checkContrast({ ...palette, ov: palette.olv }), /Item of a menu/);
});

test('invalid input is rejected', () => {
  assert.throws(() => createPalette('purple', 'dark'), /#RRGGBB/);
  assert.throws(() => generate({ seed: '#6750A4', mode: 'dark', name: '../evil' }), /bad theme name/);
});

test('vibrant changes the palette and the default name', () => {
  const vibrant = generate({ seed: '#6750A4', mode: 'light', variant: 'vibrant' });
  assert.match(vibrant.theme.name, /^Violet-Light-[0-9a-f]{6}$/);
  assert.notEqual(vibrant.theme.surfaces.accent, createPalette('#6750A4', 'light').p);
  assert.notEqual(vibrant.theme.name, generate({ seed: '#6750A4', mode: 'light' }).theme.name);
});

test('the mockup palettes are read and compared', () => {
  assert.equal(Object.keys(readMockPalettes()).length, 3);
  // The mock-up follows the rules of 2021, so the colours differ; only the list of them is checked.
  assert.equal(compare().length, 6);
});

test('CSS has no missing values, colours or assets', () => {
  for (const { files, seed, mode } of variants) {
    for (const version of ['gtk-3.0', 'gtk-4.0']) {
      const css = files[`${version}/gtk.css`] as string;
      assert.doesNotMatch(css, /undefined|NaN|\[object|color-mix/, `${seed} ${mode}`);
      assert.doesNotMatch(css, /min-(height|width): -/);
      for (const [, url] of css.matchAll(/url\("([^"]+)"\)/g)) assert.ok(files[`${version}/${url}`], url);
    }
  }
});

test('xfwm4 gets every image at the right size', () => {
  for (const { files } of variants) {
    for (const state of ['active', 'inactive']) {
      for (let i = 1; i <= 5; i++) assert.equal(pngInfo(files[`xfwm4/title-${i}-${state}.png`]!).height, 32);
      for (const side of ['left', 'right']) {
        assert.deepEqual(pngInfo(files[`xfwm4/top-${side}-${state}.png`]!), { width: 16, height: 32 });
        assert.equal(pngInfo(files[`xfwm4/${side}-${state}.png`]!).width, 4);
      }
      for (const part of ['bottom', 'bottom-left', 'bottom-right']) {
        assert.equal(pngInfo(files[`xfwm4/${part}-${state}.png`]!).height, 4);
      }
    }
    for (const button of ['hide', 'maximize', 'maximize-toggled', 'close', 'shade', 'shade-toggled', 'stick', 'stick-toggled', 'menu']) {
      for (const state of ['active', 'inactive', 'prelight', 'pressed']) {
        assert.deepEqual(pngInfo(files[`xfwm4/${button}-${state}.png`]!), { width: 24, height: 24 });
      }
    }
  }
});

test('the icon theme declares every folder and falls back to Papirus', () => {
  for (const { icons, mode, theme } of variants) {
    const index = icons['index.theme'] as string;
    assert.match(index, mode === 'dark' ? /^Inherits=Papirus-Dark,Papirus,hicolor$/m : /^Inherits=Papirus-Light,Papirus,hicolor$/m);
    const declared = index.match(/^Directories=(.+)$/m)![1]!.split(',').sort();
    const used = new Set(Object.keys(icons).filter((f) => f.includes('/')).map((f) => f.slice(0, f.lastIndexOf('/'))));
    assert.deepEqual([...used].sort(), declared);
    for (const dir of declared) assert.ok(index.includes(`[${dir}]`), dir);
    for (const [file, data] of Object.entries(icons)) {
      if (file.endsWith('.svg')) assert.doesNotMatch(data as string, /undefined|NaN|d=""/, file);
      if (file.endsWith('.png')) assert.equal(pngInfo(data).width, Number(file.split('/')[1]), file);
    }
    // Folders are graphics on the file list and on the window background: 3:1.
    for (const under of [theme.surfaces.base, theme.surfaces.window]) assert.ok(contrast(theme.surfaces.accent, under) >= 3);
  }
});

test('settings icons are outlines when small and tiles when large', () => {
  for (const { icons, palette: c } of variants) {
    const names = (dir: string) => Object.keys(icons).filter((f) => f.startsWith(`${dir}/`)).map((f) => f.slice(dir.length)).sort();
    assert.deepEqual(names('small/apps'), names('scalable/apps'));
    for (const name of ['multimedia-volume-control', 'blueman', 'xfce4-clipman-plugin', 'org.xfce.settings.display', 'help-browser']) {
      assert.ok((icons[`scalable/apps/${name}.svg`] as string).includes(`fill="${c.pc}"`), name);
      // Another folder with the same name would win over the tile.
      for (const dir of ['status', 'actions', 'places']) assert.ok(!(`scalable/${dir}/${name}.svg` in icons), name);
    }
  }
});

test('GTK CSS asks only for arrows the icon theme draws', () => {
  for (const { files, icons } of variants) {
    for (const [, name] of (files['gtk-3.0/gtk.css'] as string).matchAll(/-gtk-icontheme\("([^"]+)"\)/g)) {
      if (!name!.endsWith('-rtl')) assert.ok(icons[`symbolic/16/${name}.symbolic.png`], name);
    }
  }
});

test('the picom frame has opaque square corners and the same files', () => {
  for (const { files, frames } of variants) {
    const picom = frames['-Picom']!;
    assert.deepEqual(Object.keys(picom), Object.keys(files).filter((f) => f.startsWith('xfwm4/')));
    for (const side of ['left', 'right']) {
      const file = `xfwm4/top-${side}-active.png`;
      assert.deepEqual(pngInfo(picom[file]!), pngInfo(files[file]!));
      assert.notDeepEqual(picom[file], files[file]);
    }
  }
});

test('GTK 2 and libadwaita files carry the palette', () => {
  for (const { files, theme } of variants) {
    const rc = files['gtk-2.0/gtkrc'] as string;
    assert.ok(rc.includes(`bg_color:${theme.surfaces.window}`));
    assert.doesNotMatch(rc, /undefined|NaN/);
    // MX Tools writes text in the selection colour, on the window and on cards.
    const chosen = sharedSelection(theme);
    for (const bg of [theme.surfaces.window, theme.surfaces.raised, chosen.fg]) assert.ok(contrast(chosen.bg as string, bg) >= 4.5, theme.name);
    // MX Conky and MX Network Assistant put plain text and icons on it. With 4.5 to the cards, the light theme has no room for more.
    assert.ok(contrast(chosen.bg as string, theme.surfaces.text) >= 2.1, theme.name);
    for (const state of ['SELECTED', 'ACTIVE']) assert.ok(rc.includes(`base[${state}] = "${chosen.bg}"`));
    const defined = new Set([...rc.matchAll(/^style "(\w+)"/gm)].map((m) => m[1]));
    for (const [, used] of rc.matchAll(/^(?:class|widget|widget_class) "[^"]+" style "(\w+)"/gm)) assert.ok(defined.has(used!), used);
    // apply.sh recognises its own file by this first line.
    assert.match(files['gtk-4.0/libadwaita.css'] as string, /^\/\* .*: generated from #/);
  }
});

test('Qt has one background for lists, text areas and fields', () => {
  for (const { files, theme, palette: c } of variants) {
    const rc = String(files['gtk-2.0/gtkrc']);
    const [style] = /style "qt" \{[\s\S]*?\n\}/.exec(rc)!;
    // Qt fills an empty list with the colour of a field, and every row with the colour of a list.
    assert.ok(style.includes(`base[NORMAL] = "${c.lowest}"`));
    assert.ok(rc.includes(`GtkTreeView::even-row-color = "${c.lowest}"`));
    for (const name of ['GtkEntry', 'GtkSpinButton', 'GtkTreeView']) assert.ok(rc.includes(`widget_class "GtkWindow.GtkFixed.${name}" style "qt"`));
    // The ground under the main button is painted with the sample of a window: another shape would stick out.
    const roundness = (name: string) => new RegExp(`style "${name}" \\{[\\s\\S]*?roundness = (\\d+)`).exec(rc)![1];
    assert.equal(roundness('window'), roundness('button'));
    // The ring goes around a focused button, not inside it as a second outline.
    assert.match(rc, /style "qtbutton" \{\s+GtkWidget::interior-focus = 0/);
    // Lines between groups of a menu are drawn with this colour.
    assert.ok(rc.includes(`style "separator" {\n  bg[NORMAL] = "${theme.surfaces.line}"`));
  }
});

test('calendars mark the chosen day, and icons of filled buttons take their text colour', () => {
  for (const { files, palette: c } of variants) {
    for (const [version, day] of [['gtk-3.0', 'calendar:selected'], ['gtk-4.0', 'label.day-number:selected']] as const) {
      const css = String(files[`${version}/gtk.css`]);
      assert.match(css, new RegExp(`${day.replace('.', '\\.')} \\{[^}]*background-color: ${c.sc}`), version);
      assert.match(css, /button:checked image, button\.suggested-action image[^{]*\{ -gtk-icon-style: symbolic; \}/, version);
    }
  }
});

test('a dark theme names itself dark for programs of libhandy', () => {
  // The library looks for this file when the desktop is dark, and takes Adwaita if it is missing.
  for (const { files, theme } of variants) assert.equal('gtk-3.0/gtk-dark.css' in files, theme.mode === 'dark', theme.name);
});

test('checkboxes in lists keep their own background', () => {
  // They have the class of a cell, so a rule for `.view` with one more class would win over `check:checked`.
  for (const { files, palette: c } of variants) {
    // Catfish makes the background colour of every cell in its side bar transparent.
    assert.match(String(files['gtk-3.0/gtk.css']), new RegExp(`\\.sidebar check\\.view:checked[^{]*\\{ background-image: linear-gradient\\(${c.p}`));
    for (const version of ['gtk-3.0', 'gtk-4.0']) {
      for (const [selector] of String(files[`${version}/gtk.css`]).matchAll(/\.sidebar \.view[^\s,{]*/g)) assert.match(selector, /:not\(check\):not\(radio\)/, selector);
    }
  }
});

test('success, warning and error can be told apart', () => {
  for (const { palette: c, mode } of variants) {
    assert.equal(new Set([c.ok, c.wr, c.err]).size, 3);
    assert.ok(contrast(c.wr, c.err) >= 1.2, `${c.wr} ${c.err} ${mode}`);
  }
  // Fixed hues: the same in every theme of one mode.
  assert.equal(new Set(variants.filter((v) => v.mode === 'dark').map((v) => v.theme.surfaces.warning)).size, 1);
});

test('high contrast reaches 7:1 in every state and outlines controls', () => {
  for (const seed of ['#6750A4', '#3A6A20', '#36618E', '#FFFF00', '#FF0000', '#0000FF', '#000000']) {
    for (const mode of ['dark', 'light'] as const) {
      for (const variant of variantNames) {
        const palette = createPalette(seed, mode, variant, 'high');
        for (const row of checkContrast(palette, 7).rows) {
          assert.ok(Math.min(row.rest, row.hover, row.pressed) >= 7, `${seed} ${mode} ${variant} ${row.kind}`);
        }
        assert.ok(contrast(palette.on, unfocusedSelection(themeOf({ seed, mode, variant, contrast: 'high' }).theme)) >= 7, 'selection in unfocused windows');
        assert.ok(contrast(palette.on, palette.sc) >= 7, 'icons in the text colour on buttons and selected rows');
        assert.ok(contrast(palette.p, palette.sc) >= 3, 'active window indicator');
        for (const under of ['lowest', 'bg', 'low', 'con', 'high', 'hst'] as const) assert.ok(contrast(palette.out, palette[under]) >= 4.5, `${seed} ${mode} ${under}`);
      }
    }
  }
  const { theme, files } = generate({ seed: '#6750A4', mode: 'dark', contrast: 'high' });
  assert.match(theme.origin, /high contrast/);
  for (const version of ['gtk-3.0', 'gtk-4.0']) assert.match(files[`${version}/gtk.css`] as string, /High contrast \*\//);
});

test('selection turns grey in unfocused windows, headings and motion are set', () => {
  for (const { files, theme, palette: c } of variants) {
    assert.notEqual(c.hst, c.sc);
    assert.ok(contrast(c.on, c.hst) >= 4.5 && contrast(c.ov, c.hst) >= 4.5);
    const [three, four] = ['gtk-3.0', 'gtk-4.0'].map((v) => files[`${v}/gtk.css`] as string) as [string, string];
    for (const css of [three, four]) {
      assert.ok(css.includes(`.sidebar .view:not(check):not(radio):selected:backdrop { background-color: ${c.hst}; color: ${c.on}; }`));
      for (const [, list] of css.matchAll(/transition: ([^;]+);/g)) assert.doesNotMatch(list!, /all|box-shadow|background-image/);
      assert.match(css, /transition: background-color 83ms/);
    }
    // Programs write plain text on this one, at full opacity or, in Thunar, at half.
    assert.ok(contrast(c.on, unfocusedSelection(theme)) >= 4.5);
    // Thunar multiplies its icon by background-color, so that stays white.
    assert.ok(three.includes(`.sidebar .view:not(check):not(radio):selected:backdrop { background-color: #FFFFFF; background-image: linear-gradient(${c.hst}, ${c.hst}); }`));
    for (const name of Object.keys(tokens.headings)) assert.match(four, new RegExp(`^\\.${name} \\{ font-size: \\d+%`, 'm'));
  }
  // Menu padding is 6 px, so that the corners of the menu and of its items run parallel.
  assert.equal(tokens.menuItemRadius, tokens.menuRadius - 6);
});

test('HiDPI frames are the same images at twice the size', () => {
  const { files, frames } = variants[0]!;
  for (const [suffix, one] of [['-xhdpi', files], ['-Picom-xhdpi', frames['-Picom']!]] as const) {
    const two = frames[suffix]!;
    for (const [file, data] of Object.entries(two)) {
      if (!file.endsWith('.png')) continue;
      const small = pngInfo(one[file]!);
      assert.deepEqual(pngInfo(data), { width: small.width * 2, height: small.height * 2 }, file);
    }
    assert.match(two['xfwm4/themerc'] as string, /button_offset=8/);
  }
});

test('every toolkit takes colours, states and sizes from one place', () => {
  const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  for (const file of ['css', 'gtk2', 'gtk3', 'gtk3-programs', 'gtk3-xfce', 'gtk4', 'images', 'kvantum', 'xfwm4']) {
    const source = read(`src/targets/${file}.ts`);
    assert.ok(!/\boverlay\(/.test(source), `${file}.ts mixes its own colours`);
    // Only over a ground that is not known.
    for (const line of source.split('\n').filter((one) => /\bt\.(hover|pressed)\b/.test(one))) assert.match(line, /currentColor/, `${file}.ts skips the contrast check of states`);
  }
  assert.match(read('tools/picom.conf'), new RegExp(`corner-radius = ${tokens.windowRadius};`));
});

test('empty checkboxes of GTK 2 and Qt programs stay visible', () => {
  for (const { mode, files, seed } of variants) {
    const rc = String(files['gtk-2.0/gtkrc']);
    const [style] = /style "check" \{[\s\S]*?\n\}/.exec(rc)!;
    const box = /bg\[NORMAL\] = "(#\w+)"/.exec(style)![1]!;
    // In the light theme murrine darkens this colour for the outline.
    if (mode === 'dark') assert.ok(contrast(createPalette(seed, mode, 'tonal').low, box) >= minimum.outline);
    else assert.match(style, /contrast = 1\.0/);
  }
});

test('large icons have one tile colour, apart from folders, errors and warnings', () => {
  for (const { icons } of variants) {
    const tiles = new Map<string, string[]>();
    for (const [path, data] of Object.entries(icons)) {
      const color = /^scalable\/(apps|places)\//.test(path) && /<rect [^>]*rx="11" fill="(#\w+)"/.exec(String(data))?.[1];
      if (color) tiles.set(color, [...(tiles.get(color) ?? []), path]);
    }
    const [main, ...others] = [...tiles.values()].sort((a, b) => b.length - a.length);
    assert.ok(main!.some((p) => p.endsWith('/printer.svg')) && main!.some((p) => p.endsWith('/input-mouse.svg')));
    for (const path of others.flat()) assert.match(path, /dialog-(error|warning)/, path);
  }
});

test('no name of the icon set leaves its neighbours to Papirus', () => {
  // Names that programs show side by side: the tabs of one window, the buttons of one dialog.
  const groups = [
    'drive-removable-media media-optical camera-photo printer input-keyboard input-mouse input-tablet multimedia-player',
    'dialog-error dialog-warning dialog-information dialog-question dialog-password',
    'org.xfce.webbrowser org.xfce.mailreader org.xfce.filemanager org.xfce.terminalemulator',
    'gtk-ok gtk-cancel gtk-apply gtk-close gtk-help gtk-save gtk-open gtk-delete gtk-add gtk-remove',
  ];
  const names = new Set(Object.keys(variants[0]!.icons).map((p) => p.split('/').pop()!.replace(/\.svg$/, '')));
  for (const name of groups.join(' ').split(' ')) assert.ok(names.has(name), name);
});

test('sharp icons have the same names and no rounded corners', () => {
  const { theme, icons } = variants[0]!;
  const sharp = iconFiles(theme, 'sharp');
  assert.deepEqual(Object.keys(sharp), Object.keys(icons));
  for (const [path, data] of Object.entries(sharp)) {
    if (path.endsWith('.svg')) assert.doesNotMatch(String(data), /round|rx=|NaN/, path);
  }
  // A folder keeps its size when its corners become square.
  assert.match(String(sharp['small/places/folder.svg']), /d="M3 6v-2h2h4l2 3h8h2v2v9v2h-2H5h-2v-2Z"/);
});

test('outlines of programs take their look from the theme', () => {
  const { drawings, names } = JSON.parse(readFileSync(new URL('../tools/arcticons.json', import.meta.url), 'utf8')) as { drawings: Record<string, string>; names: Record<string, string> };
  for (const [name, drawing] of Object.entries(drawings)) assert.doesNotMatch(drawing, /#[0-9a-f]{3}|stroke|style|class|href/i, name);
  for (const [name, of] of Object.entries(names)) assert.ok(of in drawings, name);
  for (const { theme, icons } of variants) {
    const { line, outlines } = JSON.parse(String(icons['fill.json'])) as { line: string; outlines: Record<string, string> };
    for (const [name, drawing] of Object.entries(outlines)) {
      assert.ok(drawing.includes(`stroke="${theme.surfaces.text}"`), name);
      assert.ok(!(name in drawings) && !(name in names), `${name} is drawn twice`);
    }
    assert.ok(line.includes(`stroke="${theme.surfaces.text}"`) && line.includes('%s'));
    // Large logos in one colour look like our own tiles.
    const { mono } = JSON.parse(String(icons['fill.json'])) as { mono: { line: string; logo: string; outlines: Record<string, string> } };
    const [, ground, mark] = /<rect[^>]* fill="(#\w+)".* stroke="(#\w+)"/s.exec(String(icons['scalable/apps/system-software-install.svg']))!;
    assert.deepEqual(Object.keys(mono.outlines), Object.keys(outlines));
    for (const drawing of [mono.line, ...Object.values(mono.outlines)]) assert.ok(drawing.includes(`fill="${ground}"`) && drawing.includes(`stroke="${mark}"`));
    assert.ok(mono.logo.includes(`fill="${ground}"`) && mono.logo.includes('%s') && mono.line.includes('%s'));
  }
});

test('spinners turn while something runs and are hidden otherwise', () => {
  const { files } = generate({ seed: '#6750A4', mode: 'dark' });
  for (const css of [files['gtk-3.0/gtk.css'], files['gtk-4.0/gtk.css']].map(String)) {
    assert.match(css, /^spinner \{ opacity: 0;/m);
    // Without a rule of this kind GTK 3 misses that a spinner was switched on.
    assert.match(css, /^\.m3-none :hover \{/m);
    assert.match(css, /^spinner:checked \{ opacity: 1; animation: m3-spin/m);
  }
});

test('every colour of the wheel is readable in every style and tint', () => {
  assert.equal(new Set(wheel.map((colour) => colour.name)).size, 24);
  for (const { seed, name } of wheel) for (const mode of ['dark', 'light'] as const) for (const variant of variantNames) for (const contrastName of contrastNames) for (const tint of tints) {
    // It throws when a pair of colours is hard to read.
    assert.ok(themeOf({ seed, mode, variant, contrast: contrastName, tint }).theme.name.startsWith(`${name}-`));
  }
});

test('the comfortable density has controls of 32 px in every toolkit, but leaves the panel as it is', () => {
  const [compact, comfortable] = densities.map((density) => generate({ seed: '#6750A4', mode: 'dark', density }).files);
  const css = (files: typeof compact, version: 3 | 4): string => String(files![`gtk-${version}.0/gtk.css`]);
  for (const version of [3, 4] as const) {
    assert.match(css(comfortable, version), /^button\.image-button \{ min-width: 32px; min-height: 32px;/m);
    assert.match(css(comfortable, version), /^check, radio \{ min-width: 20px; min-height: 20px;/m);
  }
  const panel = (text: string): string[] => text.match(/^\.xfce4-panel button.*$/gm)!;
  assert.deepEqual(panel(css(comfortable, 3)), panel(css(compact, 3)));
  assert.match(String(comfortable!['gtk-2.0/gtkrc']), /indicator-size = 20/);
  // Bytes 16 to 23 of a PNG are its width and height.
  const height = (files: typeof compact, file: string): number => new DataView((files![file] as Uint8Array).slice().buffer).getUint32(20);
  assert.deepEqual([compact, comfortable].map((files) => [height(files, 'xfwm4/close-active.png'), height(files, 'xfwm4/title-1-active.png')]), [[24, 32], [32, 40]]);
});

test('a stronger tint gives backgrounds more colour', () => {
  const spread = (hex: string): number => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
  for (const { seed } of wheel) for (const mode of ['dark', 'light'] as const) {
    const all = tints.map((tint) => spread(createPalette(seed, mode, 'tonal', 'standard', tint).con));
    assert.ok(all[0]! <= 1 && all.every((n, i) => i === 0 || n > all[i - 1]!), `${seed} ${mode}: ${all}`);
  }
});

test('the files for the user\'s computer are up to date: npm run bundle', async () => {
  for (const [file, text] of Object.entries(await bundle())) assert.ok(readFileSync(new URL(`../tools/${file}`, import.meta.url), 'utf8') === text, file);
});

test('icons of two builds never share a folder, so GTK cannot mix them', () => {
  const folders = [variants[0]!.icons, { ...variants[0]!.icons, 'small/apps/new.svg': '<svg/>' }].map((icons) => {
    const files = ownFolder(icons);
    const listed = /^Directories=(.*)$/m.exec(String(files['index.theme']))![1]!.split(',');
    const sections = [...String(files['index.theme']).matchAll(/^\[(v.*)\]$/gm)].map((m) => m[1]);
    assert.deepEqual(sections, listed);
    const used = new Set(Object.keys(files).filter((path) => path.includes('/')).map((path) => path.slice(0, path.lastIndexOf('/'))));
    assert.deepEqual([...used].sort(), [...listed].sort());
    return used;
  });
  assert.ok([...folders[0]!].every((folder) => !folders[1]!.has(folder)));
});

test('the button that opens the log out window shows power, the one inside it a door', () => {
  for (const { icons } of variants) {
    assert.equal(icons['small/apps/xfsm-logout.svg'], icons['scalable/status/system-shutdown.svg'] ?? icons['scalable/actions/system-shutdown.svg']);
    assert.equal(icons['scalable/apps/xfsm-logout.svg'], icons['scalable/actions/system-log-out.svg']);
  }
});

test('only messages have a ground of their own: settings dialogs embed parts in the window colour', () => {
  for (const { files, theme } of variants) {
    for (const file of ['gtk-3.0/gtk.css', 'gtk-4.0/gtk.css']) {
      const rules = [...String(files[file]).matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, , body]) => body!.includes(`background-color: ${theme.surfaces.dialog};`));
      const dialogs = rules.flatMap(([, selector]) => selector!.replace(/\/\*.*?\*\//gs, '').split(',').map((one) => one.trim())).filter((one) => /dialog/.test(one));
      // xfwm4 draws the frame of GTK 3 messages in the window colour, so another ground would look like a second frame.
      if (file.includes('gtk-3.0')) assert.deepEqual(dialogs.filter((one) => one !== '.dialog-action-area'), []);
      else assert.ok(dialogs.length > 0 && dialogs.every((one) => one.includes('messagedialog')), `${file}: ${dialogs}`);
    }
  }
});

test('the scripts never remove a folder whose name could be empty', () => {
  const scripts = ['apply.sh', 'restore.sh'].map((name) => readFileSync(new URL(`../tools/${name}`, import.meta.url), 'utf8')).join('\n');
  for (const line of scripts.split('\n').filter((one) => /\brm -rf\b/.test(one))) {
    for (const [path] of line.slice(line.indexOf('rm -rf')).matchAll(/"[^"]*"/g)) {
      const named = path.replace(/\$\{\w+:\?\}/g, '').replace('$part', '');
      assert.ok(!named.includes('$'), `${path} in ${line.trim()}`);
    }
  }
});

test('the Kvantum theme draws every part it names, and draws it once', () => {
  const choices = [{}, { density: 'comfortable' }, { contrast: 'high' }] as const;
  for (const mode of ['dark', 'light'] as const) for (const choice of choices) {
    const { theme, files } = generate({ seed: '#36618E', mode, ...choice });
    const config = String(files[`Kvantum/${theme.name}.kvconfig`]);
    const drawing = String(files[`Kvantum/${theme.name}.svg`]);
    assert.doesNotMatch(config + drawing, /undefined|NaN|null|\[object/);
    const color = (key: string): string => new RegExp(`^${key.replaceAll('.', '\\.')}=(#\\w{6})`, 'm').exec(config)![1]!;
    // MX Tools write labels in the selection colour, also in a window without focus.
    for (const group of ['', 'inactive.']) assert.ok(contrast(color(`${group}highlight.color`), color('window.color')) >= 3, `${mode} ${group}highlight`);
    // An empty checkbox is also drawn on a selected row, whose colour is close to its outline.
    for (const mark of ['checkbox', 'radio']) assert.ok(new RegExp(`id="${mark}-normal"[^]*?<rect[^>]*fill="${color('base.color')}"`, 'i').test(drawing), mark);
    const ids = [...drawing.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!);
    assert.equal(new Set(ids).size, ids.length, 'an id is used twice');
    // Kvantum takes a part that is missing from its own default theme, which has other colours. That one has no `nothing` either.
    for (const [, key, name] of config.matchAll(/^((?:frame|interior|indicator)\.element)=(.+)$/gm)) {
      assert.ok(name === 'nothing' || ids.some((id) => id === name || id.startsWith(`${name}-`)), `${key}=${name}`);
    }
  }
});

test('a target writes only its own files', () => {
  const made = themeOf({ seed: '#36618E', mode: 'dark' });
  const { theme } = made;
  const only = foldersOf(made, ['kvantum']);
  assert.deepEqual(Object.keys(only), [theme.name]);
  assert.deepEqual(Object.keys(only[theme.name]!).sort(), [`Kvantum/${theme.name}.kvconfig`, `Kvantum/${theme.name}.svg`, 'index.theme', 'theme.json'].sort());
  assert.ok(!Object.keys(foldersOf(made, ['gtk'])[theme.name]!).some((path) => /^(Kvantum|xfwm4)/.test(path)));
});

test('the line for Kvantum never stops a login, with Kvantum or without it', () => {
  const script = readFileSync(new URL('../tools/qt.sh', import.meta.url), 'utf8');
  const line = /^line='(.+)'\$mark$/m.exec(script)![1]!;
  const login = (found: string, style = ''): string => execFileSync('sh', ['-ec', `ls() { ${found}; }\n${line}\necho "[$QT_STYLE_OVERRIDE]"`], { encoding: 'utf8', env: { PATH: process.env['PATH'], HOME: '/home/x', QT_STYLE_OVERRIDE: style } }).trim();
  assert.equal(login('true'), '[kvantum]');
  assert.equal(login('false'), '[]');
  assert.equal(login('true', 'fusion'), '[fusion]');
  // The last command of the file decides whether `set -e` stops the script that reads it.
  execFileSync('sh', ['-ec', `ls() { false; }\n${line}`]);
});

test('the package holds every file that apply.sh copies', () => {
  const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const copied = /for file in ([^;]+); do cp/.exec(read('tools/apply.sh'))![1]!.split(' ');
  const builder = read('packaging/build_deb.py');
  for (const file of copied) assert.ok(builder.includes(`'${file}'`), file);
  assert.ok(read('packaging/changelog').startsWith(`onecoat (${JSON.parse(read('package.json')).version})`));
});

test('every language has every text of the program', () => {
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const table = JSON.parse(read('tools/translations.json')) as Record<string, Record<string, string>>;
  const window = read('tools/settings.py');
  const texts = new Set<string>(wheel.map((colour) => colour.name));
  for (const [, text] of window.matchAll(/\btr\('([^']+)'\)/g)) texts.add(text!);
  for (const { options } of styles) for (const option of options) {
    texts.add(option.title);
    if (option.type === 'choice') for (const { title } of option.values) texts.add(title);
  }
  // Tables of choices, whose texts go through tr() later.
  for (const [, row] of window.matchAll(/^MODES = \{(.+)\}$/gm)) for (const [, text] of row!.matchAll(/: '([^']+)'/g)) texts.add(text!);
  for (const [, row] of window.matchAll(/, \{('[a-z]+': '[^}]+)\}, /g)) for (const [, text] of row!.matchAll(/: '([^']+)'/g)) texts.add(text!);
  for (const [, text] of read('tools/apply.sh').matchAll(/\$\(words \w+ '([^']+)'\)/g)) texts.add(text!);
  // The preview comes from the generator, which leaves the words to the window.
  for (const text of previewWords) texts.add(text);
  for (const { title } of tweaks) texts.add(title);
  for (const [, text] of read('packaging/onecoat-settings.desktop').matchAll(/^Comment=(.+)$/gm)) texts.add(text!);
  assert.ok(Object.keys(table).length >= 48);
  for (const [code, words] of Object.entries(table)) {
    assert.deepEqual(Object.keys(words).sort(), [...texts].sort(), code);
    for (const [text, word] of Object.entries(words)) {
      assert.ok(word.trim(), `${code}: ${text}`);
      assert.equal(word.split('{}').length, text.split('{}').length, `${code}: ${text}`);
    }
  }
});

test('the scripts know our files, new ones and those of 0.2.1, and no one else\'s', () => {
  const css = String(variants[0]!.files['gtk-4.0/libadwaita.css']).split('\n')[0]!;
  const old = '/* M3-Violet-Dark: згенеровано з #6750A4, режим dark, палітра tonal. Не редагувати вручну. */';
  const script = readFileSync(new URL('../tools/restore.sh', import.meta.url), 'utf8');
  const ours = /^ours\(\) \{.*\}$/m.exec(script)![0];
  const inShell = (line: string): boolean => execFileSync('sh', ['-c', `${ours}\nif printf '%s\\n' "$1" | ours /dev/stdin; then echo yes; fi`, 'sh', line], { encoding: 'utf8' }) === 'yes\n';
  const tools = fileURLToPath(new URL('../tools', import.meta.url));
  const code = 'import sys; sys.path.insert(0, sys.argv[1]); import journal; print(journal.generated("/dev/stdin"))';
  const inPython = (line: string): boolean => execFileSync('sh', ['-c', 'printf "%s\\n" "$1" | python3 -B -c "$2" "$3"', 'sh', line, code, tools], { encoding: 'utf8' }) === 'True\n';
  for (const known of [inShell, inPython]) {
    assert.ok(known(css));
    assert.ok(known(old));
    assert.ok(!known('/* libadwaita colours of another theme */'));
  }
});

test('every target says where its folders go, and theme.json lists them', () => {
  const made = themeOf({ seed: '#36618E', mode: 'light' });
  const all = foldersOf(made, undefined, { corners: ['sharp'], frames: ['-Picom'] });
  const { name } = made.theme;
  const stored = JSON.parse(String(all[name]!['theme.json'])) as { targets: string[]; folders: Record<string, string> };
  assert.deepEqual(stored.targets, targetNames);
  assert.deepEqual(stored.folders, { '': 'themes', '-Picom': 'themes', '-Icons-Sharp': 'icons' });
  assert.deepEqual(Object.keys(all).sort(), Object.keys(stored.folders).map((suffix) => name + suffix).sort());
});

test('theme.json says what every target changes, and where', () => {
  const stepsOf = (style: string, only?: Parameters<typeof foldersOf>[1]): { target: string; do: string; desktops: string[]; property?: string; key?: string; value?: string }[] => {
    const made = themeOf({ style, mode: 'dark' });
    return JSON.parse(String(foldersOf(made, only)[made.theme.name]!['theme.json'])).steps;
  };
  const all = stepsOf('material');
  // The theme of Openbox is chosen by the user, in the settings of their desktop.
  assert.deepEqual([...new Set(all.map((step) => step.target))], targetNames.filter((one) => one !== 'openbox'));
  for (const step of all.filter((one) => one.do === 'xfconf')) assert.deepEqual(step.desktops, ['XFCE'], step.property);
  assert.ok(stepsOf('material', ['kvantum']).every((step) => step.target === 'kvantum'));
  // Only a style with the buttons on the left changes their side; undoing it needs no step.
  const sides = (style: string) => stepsOf(style).filter((step) => /button|DecorationLayout/.test(`${step.property}${step.key}`)).length;
  assert.equal(sides('material'), 0);
  assert.equal(sides('pearl'), 3);
});

test('a desktop gets only the targets of use there', () => {
  const but = (...left: string[]) => targetNames.filter((one) => !left.includes(one));
  assert.deepEqual(targetsFor(''), targetNames);
  assert.deepEqual(targetsFor('XFCE'), but('cinnamon', 'openbox'));
  assert.deepEqual(targetsFor('xfce'), but('cinnamon', 'openbox'));
  assert.deepEqual(targetsFor('ubuntu:GNOME'), but('xfwm4', 'cinnamon', 'openbox'));
  assert.deepEqual(targetsFor('X-Cinnamon'), but('xfwm4', 'openbox'));
  for (const desktop of ['LXQt', 'Budgie:GNOME', 'labwc:wlroots']) assert.deepEqual(targetsFor(desktop), but('xfwm4', 'cinnamon'), desktop);
});

test('colours.json has every surface of the theme by its name', () => {
  for (const style of ['material', 'material-2026', 'facet', 'pearl']) {
    const made = themeOf({ style, mode: 'dark' });
    const file = JSON.parse(String(foldersOf(made, ['colours'])[made.theme.name]!['colours.json'])) as { format: number; name: string; mode: string; colours: Record<string, string> };
    assert.equal(file.format, 1);
    assert.equal(file.name, made.theme.name);
    assert.equal(file.mode, 'dark');
    assert.deepEqual(Object.keys(file.colours), [...surfaceNames]);
    for (const [key, value] of Object.entries(file.colours)) assert.match(value, /^#[0-9A-F]{6}$/i, `${style} ${key}`);
  }
});

test('schemes for terminals and editors can be read, in every style', () => {
  for (const style of styles) for (const mode of ['dark', 'light'] as const) for (const seed of ['#6750A4', '#808080', '#FFFF00']) {
    const made = themeOf({ style: style.id, mode, seed });
    const { surfaces, terminal, readable } = made.theme;
    const label = `${style.id} ${mode} ${seed}`;
    assert.equal(terminal.length, 16);
    // White is the text colour itself in some styles.
    assert.equal(new Set([...terminal.slice(1, 7), ...terminal.slice(9, 15)]).size, 12, label);
    for (const color of terminal) assert.match(color, /^#[0-9A-F]{6}$/, label);
    const files = foldersOf(made, ['terminal', 'editor', 'colours'])[made.theme.name]!;
    const text = (file: string): string => String(files[file]);
    for (const file of ['terminal/xfce4-terminal.theme', 'terminal/kitty.conf', 'terminal/alacritty.toml', 'gtksourceview/onecoat.xml', 'colours.json', 'base16.yaml']) assert.doesNotMatch(text(file), /undefined|NaN|\[object/, `${label} ${file}`);
    assert.ok(text('terminal/xfce4-terminal.theme').includes(`ColorPalette=${terminal.join(';')}\n`));
    assert.deepEqual([...text('terminal/kitty.conf').matchAll(/^color\d+ (.+)$/gm)].map(([, color]) => color), terminal);
    // Every text of the editor stands on the background of a list, unless it says another one.
    for (const [, name, attributes] of text('gtksourceview/onecoat.xml').matchAll(/<style name="([^"]+)" ([^>]*)\/>/g)) {
      const { foreground, background = surfaces.list } = Object.fromEntries([...attributes!.matchAll(/(\w+)="([^"]+)"/g)].map(([, key, value]) => [key, value])) as { foreground?: string; background?: string };
      if (foreground && !['draw-spaces', 'right-margin'].includes(name!)) assert.ok(contrast(foreground, background) >= readable, `${label} ${name}: ${contrast(foreground, background)}`);
    }
    const base = Object.fromEntries([...text('base16.yaml').matchAll(/^  (base0[0-9A-F]): "(#[0-9A-F]{6})"$/gm)].map(([, key, value]) => [key, value]));
    assert.equal(Object.keys(base).length, 16, label);
    for (const key of ['base03', 'base05', 'base08', 'base09', 'base0A', 'base0B', 'base0C', 'base0D', 'base0E', 'base0F']) assert.ok(contrast(base[key]!, base['base00']!) >= readable, `${label} ${key}: ${contrast(base[key]!, base['base00']!)}`);
  }
});

test('colours.json has the roles of Material in the form of matugen, for every style', () => {
  for (const style of styles) {
    const made = themeOf({ style: style.id, mode: 'light' });
    const { colors, terminal } = JSON.parse(String(foldersOf(made, ['colours'])[made.theme.name]!['colours.json'])) as { colors: Record<string, Record<string, { color: string }>>; terminal: string[] };
    assert.deepEqual(terminal, made.theme.terminal);
    for (const role of ['primary', 'on_primary', 'surface', 'on_surface', 'surface_container_high', 'outline_variant', 'error']) assert.match(colors[role]!['default']!.color, /^#[0-9A-F]{6}$/, role);
    assert.deepEqual(colors['primary'], { light: { color: made.theme.surfaces.accent }, default: { color: made.theme.surfaces.accent } });
  }
});

test('the preview comes from the design, with every colour, word and sign known to the window', () => {
  for (const style of styles) for (const mode of ['dark', 'light'] as const) {
    const made = themeOf({ style: style.id, mode });
    for (const step of scene(made.theme)) {
      const colours = Object.entries(step).filter(([key]) => ['colour', 'fill', 'line'].includes(key)).map(([, value]) => String(value));
      for (const colour of colours) assert.ok((previewColours as readonly string[]).includes(colour) || /^#[0-9A-F]{6}$/.test(colour), `${style.id}: ${colour}`);
      if (step.do === 'text') assert.ok((previewWords as readonly string[]).includes(step.words), step.words);
      if (step.do === 'sign') assert.ok(step.kind in signs, step.kind);
      if (step.when) assert.ok((previewFlags as readonly string[]).includes(step.when.replace('!', '')), step.when);
    }
  }
});

test('the running generator shows exactly the choice, with overrides and a colour of one\'s own', () => {
  type Answer = { colours: Record<string, string>; scene: Step[]; warnings: string[]; error?: string };
  const ask = (choice: object, mode = 'dark'): Answer => JSON.parse(answer(`${JSON.stringify({ choice, mode })}\n`)) as Answer;
  const plain = ask({ format: 1, style: 'material', options: { seed: '#C08A2B' } });
  assert.deepEqual(Object.keys(plain.colours), [...previewColours]);
  assert.equal(plain.colours['accent'], themeOf({ seed: '#C08A2B', mode: 'dark' }).theme.surfaces.accent);
  const buttonOf = (one: Answer) => one.scene.find((step) => step.do === 'rect' && step.fill === 'button') as Extract<Step, { do: 'rect' }>;
  const round = ask({ format: 1, style: 'material', options: { seed: '#C08A2B' }, overrides: { 'parts.button.radius': 3 } });
  assert.equal(buttonOf(round).radius, 3);
  assert.notEqual(buttonOf(plain).radius, 3);
  assert.match(ask({ format: 1, style: 'nothing', options: {} }).error!, /unknown style/);
  assert.match(ask({ format: 1, style: 'material', options: {} }, 'grey').error!, /mode/);
  assert.ok(JSON.parse(answer('not json')).error);
});

test('every tweak of the window changes its places in every style, and only them', () => {
  for (const style of styles) {
    const plain = themeOf({ style: style.id, mode: 'dark' });
    for (const tweak of tweaks) {
      const value = tweak.min + 1 === tweakValues(plain.theme)[tweak.key] ? tweak.min + 2 : tweak.min + 1;
      const made = make({ style: style.id, options: {}, overrides: tweakOverrides(tweak, value) }, 'dark');
      assert.deepEqual(made.warnings, [], `${style.id} ${tweak.key}`);
      assert.equal(tweakValues(made.theme)[tweak.key], value);
      for (const other of tweaks) if (other !== tweak) assert.equal(tweakValues(made.theme)[other.key], tweakValues(plain.theme)[other.key]);
      const css = (one: typeof made) => String(foldersOf(one, ['gtk'])[one.theme.name]!['gtk-3.0/gtk.css']);
      assert.notEqual(css(made).replaceAll(made.theme.name, ''), css(plain).replaceAll(plain.theme.name, ''), `${style.id} ${tweak.key}`);
    }
  }
});

test('GTK 3 names the accent as GTK 4 does, for Firefox and the portal of Xfce', () => {
  for (const style of styles) {
    const made = themeOf({ style: style.id, mode: 'light' });
    const files = foldersOf(made, ['gtk'])[made.theme.name]!;
    const defined = (file: string) => Object.fromEntries([...String(files[file]).matchAll(/^@define-color (accent_(?:bg_|fg_)?color) (\S+);$/gm)].map(([, name, value]) => [name, value]));
    const gtk3 = defined('gtk-3.0/gtk.css');
    assert.deepEqual(Object.keys(gtk3).sort(), ['accent_bg_color', 'accent_color', 'accent_fg_color']);
    assert.deepEqual(gtk3, defined('gtk-4.0/gtk.css'));
  }
});

test('Openbox gets plain colours, and coloured buttons keep their signs for the pointer', () => {
  for (const style of styles) for (const mode of ['dark', 'light'] as const) {
    const made = themeOf({ style: style.id, mode });
    const files = foldersOf(made, ['openbox'])[made.theme.name]!;
    const label = `${style.id} ${mode}`;
    const rows = Object.fromEntries(String(files['openbox-3/themerc']).split('\n').filter((line) => /^[\w*]/.test(line)).map((line) => line.split(/: ?/) as [string, string]));
    for (const [name, value] of Object.entries(rows)) assert.match(value, name.endsWith('color') ? /^#[0-9A-F]{6}$/i : /^(\d+|flat solid|parentrelative|left|center|shadow=n)$/, `${label}: ${name}`);
    assert.equal(rows['window.active.title.bg.color'], made.theme.surfaces.raised, label);
    assert.equal(rows['window.active.label.text.color'], made.theme.surfaces.text, label);
    const [ground, ink] = ['menu.items.active.bg.color', 'menu.items.active.text.color'].map((name) => rows[name]!);
    assert.ok(contrast(ground!, ink!) >= 4.5, `${label}: chosen menu item`);
    assert.equal('openbox-3/close_hover.xbm' in files, made.theme.windowButtons.signs === 'hover', label);
    for (const [file, text] of Object.entries(files).filter(([one]) => one.endsWith('.xbm'))) {
      const size = Number(/_width (\d+)/.exec(String(text))![1]);
      assert.equal(String(text).match(/0x[0-9a-f]{2}/g)!.length, size * Math.ceil(size / 8), `${label}: ${file}`);
    }
  }
});

test('the frames that Cinnamon draws have no shadow of ours and no round corners when maximized', () => {
  const made = themeOf({ mode: 'dark' });
  const css = String(foldersOf(made, ['gtk'])[made.theme.name]!['gtk-3.0/gtk.css']);
  // muffin puts the state on the node itself, and only the last rule of equal weight counts.
  assert.ok(css.indexOf('\ndecoration {') < css.indexOf('.ssd decoration {'));
  assert.match(css, /\.ssd decoration\.maximized, \.ssd decoration\.tiled \{ border-radius: 0; box-shadow: none; \}/);
});

test('the Cinnamon shell gets CSS that St reads, made from the design', () => {
  for (const style of styles) for (const mode of ['dark', 'light'] as const) {
    const made = themeOf({ style: style.id, mode });
    const css = String(foldersOf(made, ['cinnamon'])[made.theme.name]!['cinnamon/cinnamon.css']);
    const label = `${style.id} ${mode}`;
    assert.match(css.split('\n')[0]!, /generated from/, label);
    for (const selector of ['.panel-bottom', '.applet-box', '.popup-menu-item:active', '.menu-application-button-selected', '#notification', '.switcher-list .item-box:selected', '.modal-dialog-button:default', '.tooltip']) {
      assert.ok(css.includes(selector), `${label}: ${selector}`);
    }
    // Things of GTK that St does not know.
    assert.doesNotMatch(css, /alpha\(|-gtk-|\boutline(?:-\w+)?:|min-height|@define-color|undefined|NaN/, label);
    assert.equal(css.split('{').length, css.split('}').length, label);
    for (const [, value] of css.matchAll(/[ {;](?:color|background-color|border-color|border(?:-(?:top|bottom|left|right))?): ([^;]+);/g)) assert.match(value!, /#[0-9A-F]{6}|rgba\(|transparent|\b0\b/i, `${label}: ${value}`);
    assert.ok(css.includes(`.panel-top, .panel-bottom, .panel-left, .panel-right { background-color: ${made.theme.surfaces.raised};`), label);
  }
  const round = make({ style: 'material', options: {}, overrides: { 'parts.menuItem.radius': 2 } }, 'dark');
  assert.match(String(foldersOf(round, ['cinnamon'])[round.theme.name]!['cinnamon/cinnamon.css']), /\.popup-menu-item \{[^}]*border-radius: 2px;/);
});
