/** Writes the files of the design system to dist/design-system/project, with all values taken from src/. */
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrast } from '../src/core/colour.ts';
import type { Mode } from '../src/core/design.ts';
import '../src/hosts/node.ts';
import { colouring, describe, parts, type Material as Theme } from '../src/styles/material/index.ts';
import { iconFiles } from '../src/targets/icons.ts';
import { roleNames, statusNames, type Contrast, type Role, type Variant } from '../src/styles/material/palette.ts';
import { tokens as t } from '../src/styles/material/tokens.ts';
import { components, cover } from './components.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'dist', 'design-system', 'project');
const write = (path: string, data: string): void => {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), data);
};
const json = (value: unknown): string => `${JSON.stringify(value, null, 1)}\n`;

const seeds = [['violet', 'Violet', '#6750A4'], ['green', 'Green', '#3A6A20'], ['blue', 'Blue', '#36618E']] as const;
const makeTheme = (seed: string, mode: Mode, variant: Variant, level: Contrast): Theme =>
  colouring({ seed, mode, variant, contrast: level, tint: 1, density: 'compact' }).material;
const all = (['tonal', 'vibrant'] as const).flatMap((variant) =>
  seeds.flatMap(([id, title, seed]) =>
    (['dark', 'light'] as const).map((mode) => {
      const extra = variant === 'vibrant';
      return {
        id: `${id}-${mode}${extra ? '-vibrant' : ''}`,
        name: `${title}, ${mode === 'dark' ? 'dark' : 'light'}${extra ? ', Vibrant' : ''}`,
        theme: makeTheme(seed, mode, variant, 'standard'),
      };
    }),
  ),
);
// A design system page takes at most eight themes; the rest go to a separate section.
const contrasts = (['dark', 'light'] as const).map((mode) => ({
  id: `violet-${mode}-contrast`,
  name: `Violet, ${mode === 'dark' ? 'dark' : 'light'}, high contrast`,
  theme: makeTheme(seeds[0][2], mode, 'tonal', 'high'),
}));
const shown = [...all.slice(0, 6), ...contrasts];
const rest = all.slice(6);

const allRoles = [...roleNames, ...statusNames];
const roles: Record<Role, [name: string, usage: string]> = {
  p: ['primary', 'The main button, the switched-on state, focus, links. Legible as text on every surface-* except surface-container-highest.'],
  op: ['on-primary', 'Text and icons on primary.'],
  pc: ['primary-container', 'The background of selected text.'],
  opc: ['on-primary-container', 'Text on primary-container.'],
  sc: ['secondary-container', 'A normal button, the selected row, tab and window on the panel.'],
  osc: ['on-secondary-container', 'Text on secondary-container.'],
  t: ['tertiary', 'A visited link in Qt and GTK 2 programs.'],
  tc: ['tertiary-container', 'An additional accent of the palette; the widgets of the theme do not use it.'],
  otc: ['on-tertiary-container', 'Text on tertiary-container.'],
  bg: ['surface', 'The title bar of an inactive window; text on error and in a tooltip.'],
  low: ['surface-container-low', 'The background of a window, sidebar, tabs and menu bar.'],
  con: ['surface-container', 'The panel, the title bar of the active window, menus, notifications.'],
  high: ['surface-container-high', 'The background of a dialog.'],
  hst: ['surface-container-highest', 'An input field, the track of a slider, the close button of a window.'],
  on: ['on-surface', 'The main text and icons on every surface-*; the background of a tooltip.'],
  ov: ['on-surface-variant', 'Secondary text and captions on every surface-*.'],
  out: ['outline', 'The borders of controls: outlined button, check box, switch, scroll bar.'],
  olv: ['outline-variant', 'Decorative separators and the border of a menu. The contrast is below 3:1, so do not mark anything important with it.'],
  err: ['error', 'Errors, actions that cannot be undone, a low level. Legible as text on every surface-* except surface-container-highest.'],
  ok: ['success', 'The text and icon of success on every surface-* except surface-container-highest; a background with surface text.'],
  wr: ['warning', 'The text and icon of a warning on every surface-* except surface-container-highest; a background with surface text.'],
  wrc: ['warning-container', 'The background of a warning bar (InfoBar).'],
  owrc: ['on-warning-container', 'Text on warning-container.'],
  lowest: ['surface-container-lowest', 'The background of lists, tables and text.'],
};
const rgba = (hex: string, alpha: number): string =>
  `rgba(${[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${alpha})`;
const stateColors: [name: string, usage: string, value: (theme: Theme) => string][] = (['hover', 'pressed'] as const).flatMap(
  (state): [string, string, (theme: Theme) => string][] => {
    const when = state === 'hover' ? 'on hover' : 'when pressed';
    return [
      [`primary-${state}`, `The main button ${when}, text on-primary.`, (theme) => parts(theme).primaryButton[state].bg as string],
      [`secondary-container-${state}`, `A normal button and the selected row ${when}, text on-secondary-container.`, (theme) => parts(theme).button[state].bg as string],
      [`error-${state}`, `A danger button ${when}, text surface.`, (theme) => parts(theme).dangerButton[state].bg as string],
      [`field-${state}`, `A field and a switched-off switch ${when}, text on-surface.`, (theme) => parts(theme).field[state].bg as string],
      [`item-${state}`, `A transparent layer over a menu item, row, tab or icon button ${when}.`, ({ palette: c, states: s }) => rgba(c.on, s.item[state])],
      [`accent-${state}`, `A transparent layer over a text or outlined button ${when}.`, ({ palette: c, states: s }) => rgba(c.p, s.accent[state])],
    ];
  },
);
const perTheme = (value: (theme: Theme) => string) => Object.fromEntries(shown.map(({ id, theme }) => [id, value(theme).toLowerCase()]));
const px = (name: string, value: number, usage: string) => ({ name, value: `${value}px`, usage });

const tokens = {
  name: 'M3 XFCE',
  version: 1,
  color: {
    themes: shown.map(({ id, name }) => ({ id, name })),
    tokens: [
      ...allRoles.map((role) => ({ name: roles[role][0], value: perTheme((theme) => theme.palette[role]), usage: roles[role][1] })),
      ...stateColors.map(([name, usage, value]) => ({ name, value: perTheme(value), usage })),
    ],
  },
  type: {
    fonts: [],
    families: { sans: 'Roboto, system-ui, sans-serif', mono: '"Roboto Mono", ui-monospace, monospace' },
    groups: [
      {
        name: 'Interface',
        family: 'sans',
        styles: [
          { name: 'body', fontSize: '13px', lineHeight: 1.2, fontWeight: 400, sample: 'The folder has 14 files', usage: 'All normal text.' },
          { name: 'label', fontSize: '13px', lineHeight: 1.2, fontWeight: 500, sample: 'Save', usage: 'Buttons, tabs, window titles.' },
          { name: 'caption', fontSize: `${t.captionSize}px`, lineHeight: 1.2, fontWeight: 400, sample: 'Changed yesterday', usage: 'Captions, tooltips, the status bar, column headers.' },
        ],
      },
      { name: 'Terminal', family: 'mono', styles: [{ name: 'terminal', fontSize: '12px', lineHeight: 1.2, fontWeight: 400, sample: 'npm run build', usage: 'The terminal and code.' }] },
    ],
  },
  spacing: {
    tokens: [
      px('control-height', t.control, 'The height of a button, field and row; the smallest clickable area.'),
      px('bar-height', t.bar, 'The height of the panel and the title bar.'),
      px('button-padding', t.buttonPadding, 'The side padding of a button and a tab.'),
      px('dialog-padding', 12, 'The padding of a dialog, a notification and the application menu.'),
      px('menu-padding', t.menuPadding, 'The padding from the edge of a menu to its items.'),
      px('track-height', t.track, 'The thickness of the track of a slider and of progress.'),
      px('focus-width', t.focusWidth, 'The thickness of the focus line.'),
      px('focus-offset', t.focusOffset, 'The gap between the focus line and the element.'),
      px('frame-width', t.frameWidth, 'The side and bottom edge of the window frame, used for resizing.'),
      px('indicator-active', t.indicator.active, 'The length of the mark under the active window on the panel.'),
      px('indicator-running', t.indicator.running, 'The length of the mark under the other windows.'),
      px('indicator-thickness', t.indicator.thickness, 'The thickness of the mark of a window.'),
    ],
  },
  radius: {
    tokens: [
      px('radius-window', t.windowRadius, 'A window, a notification, the application menu.'),
      px('radius-button', t.buttonRadius, 'A button, a tab, a list row.'),
      px('radius-menu', t.menuRadius, 'A menu and a popover.'),
      px('radius-field', t.fieldRadius, 'An input field.'),
      px('radius-menu-item', t.menuItemRadius, 'A menu item: the radius of the menu minus its padding.'),
      px('radius-tooltip', t.tooltipRadius, 'A tooltip.'),
      px('radius-check', t.checkRadius, 'A check box.'),
      px('radius-track', t.track / 2, 'The track of a slider and of progress.'),
    ],
  },
  shadow: {
    tokens: [
      { name: 'shadow-window', value: '0 8px 28px rgba(0, 0, 0, 0.32)', usage: 'A floating window, the application menu.' },
      { name: 'shadow-menu', value: '0 2px 4px rgba(0, 0, 0, 0.25)', usage: 'A menu and a popover.' },
    ],
  },
  opacity: {
    tokens: [
      { name: 'opacity-hover', value: String(t.hover), usage: 'The hover layer by default.' },
      { name: 'opacity-pressed', value: String(t.pressed), usage: 'The pressed layer by default.' },
      { name: 'opacity-disabled', value: String(t.disabled), usage: 'A disabled element.' },
    ],
  },
};

// Marks that carry meaning need 3:1 on their grounds.
for (const { id, theme: { palette: c } } of [...all, ...contrasts]) {
  for (const [mark, grounds] of [['out', ['lowest', 'bg', 'low', 'con', 'high', 'hst']], ['p', ['lowest', 'bg', 'low', 'con', 'high', 'hst']], ['wr', ['lowest', 'low', 'con', 'high']], ['ok', ['lowest', 'low', 'con', 'high']]] as [Role, Role[]][]) {
    for (const ground of grounds) {
      const ratio = contrast(c[mark], c[ground]);
      if (ratio < (mark === 'wr' || mark === 'ok' ? 4.5 : 3)) console.warn(`${id}: ${roles[mark][0]} on ${roles[ground][0]} ${ratio.toFixed(2)}:1`);
    }
  }
}

// Icons: one entry per drawing, with every name it is installed under.
const main = shown[0]!.theme;
const files = iconFiles({ ...describe(main), name: 'M3' });
interface Icon { name: string; aliases: string[]; svg: string }
const icons: Record<string, Icon[]> = {};
for (const [folder, group] of [['small/places', 'places'], ['scalable/places', 'folders'], ['scalable/status', 'status'], ['scalable/actions', 'actions'], ['small/apps', 'apps'], ['small/mimetypes', 'files']] as const) {
  const seen = new Map<string, Icon>();
  for (const [path, data] of Object.entries(files)) {
    if (!path.startsWith(`${folder}/`) || typeof data !== 'string') continue;
    const name = path.slice(folder.length + 1, -4);
    const known = seen.get(data);
    if (known) known.aliases.push(name);
    else seen.set(data, { name, aliases: [], svg: data.trim() });
  }
  icons[group] = [...seen.values()];
}
const inner = (svg: string): string => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const paint = (svg: string): string => {
  const names: [Role, string][] = [['on', 'currentColor'], ['p', 'var(--primary)'], ['op', 'var(--on-primary)'], ['ov', 'var(--on-surface-variant)']];
  return names.reduce((s, [role, css]) => s.replaceAll(`"${main.palette[role]}"`, `"${css}"`), inner(svg));
};
const find = (name: string): Icon => {
  const icon = [...icons.actions!, ...icons.places!, ...icons.status!, ...icons.apps!].find((i) => i.name === name || i.aliases.includes(name));
  if (!icon) throw new Error(`No icon ${name}`);
  return icon;
};
const icon = (name: string, cls = ''): string => `<svg class="m3-icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${paint(find(name).svg)}</svg>`;

rmSync(out, { recursive: true, force: true });
write('tokens.json', json(tokens));
cpSync(join(here, 'README.md'), join(out, 'README.md'));
write(
  'vibrant.md',
  `# Vibrant palettes\n\nThe page holds eight themes, so the six saturated palettes are given here. The rules are the same; the generator computes the colours of the states.\n\n| Token | ${rest.map((r) => r.name).join(' | ')} |\n|---|${rest.map(() => '---|').join('')}\n${allRoles
    .map((role) => `| \`${roles[role][0]}\` | ${rest.map((r) => r.theme.palette[role].toLowerCase()).join(' | ')} |`)
    .join('\n')}\n`,
);
mkdirSync(join(out, 'components'), { recursive: true });
cpSync(join(here, 'bundle.css'), join(out, 'components/bundle.css'));
for (const c of components(icon)) {
  write(`components/${c.name}/preview.html`, `<!-- @dsCard group="${c.group}" height=${c.height} -->\n${c.html.trim()}\n`);
  write(`components/${c.name}/README.md`, `${c.text.trim()}\n`);
}
const titles = { actions: 'Actions', status: 'System status', places: 'Places, up to 24 px', apps: 'Devices, programs, settings', files: 'Files, up to 24 px', folders: 'Places, from 32 px' };
write(
  'components/Icons/preview.html',
  `<!-- @dsCard group="Desktop" height=600 -->\n<style>.grid{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 20px}.grid svg{width:24px;height:24px}.grid.folders svg{width:48px;height:48px}h2{margin:0;font:500 13px/1.2 var(--font-sans)}</style>\n<div>${Object.entries(titles)
    .map(([group, title]) => `<h2>${title}</h2><div class="grid ${group}">${icons[group]!
      .map((i) => `<svg viewBox="0 0 ${group === 'folders' ? '48 48' : '24 24'}" role="img"><title>${i.name}</title>${paint(i.svg)}</svg>`)
      .join('')}</div>`)
    .join('')}</div>\n`,
);
write('components/Icons/README.md', 'The icon set of the theme: outlines up to 24 px, larger ones are tiles of one colour (`primary-container`), folders are filled with `primary`. The second style, Sharp, has square corners and the same names. Hover over an icon to see its name.\n\n- Outline 2 px, grid 24×24, the colour of the text next to it.\n- Take an icon by its name from `assets/Icons/icons.json`; the names follow the freedesktop standard, so GTK finds them by itself.\n- Do not mix outline and filled icons in one row.\n');
write('components/Cover/preview.html', cover);
write('assets/Icons/icons.json', json(Object.fromEntries(Object.entries(icons).map(([group, list]) => [group, list.map((i) => ({ name: i.name, aliases: i.aliases, svg: paint(i.svg) }))]))));
write('assets/Icons/README.md', 'All icons of the theme as SVG outlines in `icons.json`. Groups: `actions`, `status`, `places`, `files`, `apps` on a 24×24 grid, `folders` on a 48×48 grid. Put the `svg` inside `<svg viewBox="0 0 24 24">` (48 for `folders`): `currentColor` takes the colour of the text, the other colours are tokens.\n');
const now = new Date().toISOString();
write(
  'design-system.json',
  json({
    v: 3, layout: 'files', createdOnFiles: { v: 1, at: now }, title: 'M3 XFCE', namespace: 'M3Xfce', libraries: [], sections: {},
    groups: ['Icons'], assetGroups: {}, blobs: {}, docs: { readme: 'project/README.md', sections: [] },
    lastChange: { by: 'Claude', at: now, via: 'Claude Code', note: 'Colours of success and warning, high contrast, a wider scroll area' },
  }),
);

// Local page with every preview, to check the look without publishing.
const css = shown
  .map(({ id }, i) => `${i ? '' : ':root,'}[data-theme="${id}"]{${tokens.color.tokens.map((c) => `--${c.name}:${c.value[id]}`).join(';')}}`)
  .join('\n');
const flat = [tokens.spacing, tokens.radius, tokens.shadow, tokens.opacity].flatMap((f) => f.tokens.map((x) => `--${x.name}:${x.value}`)).join(';');
const base = `${css}\n:root{${flat};--font-sans:${tokens.type.families.sans};--font-mono:${tokens.type.families.mono}}`;
writeFileSync(join(out, '..', 'tokens-check.css'), base);
console.log(`${tokens.color.tokens.length} colours, ${Object.values(icons).flat().length} icons`);
