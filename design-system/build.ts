/** Writes the files of the design system to dist/design-system/project, with all values taken from src/. */
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkContrast, contrast, overlay } from '../src/contrast.ts';
import '../src/node.ts';
import type { Theme } from '../src/components.ts';
import { iconFiles } from '../src/icons.ts';
import { createPalette, roleNames, statusNames, type Contrast, type Mode, type Role, type Variant } from '../src/palette.ts';
import { parts } from '../src/components.ts';
import { tokens as t } from '../src/tokens.ts';
import { components, cover } from './components.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'dist', 'design-system', 'project');
const write = (path: string, data: string): void => {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), data);
};
const json = (value: unknown): string => `${JSON.stringify(value, null, 1)}\n`;

const seeds = [['violet', 'Фіолетова', '#6750A4'], ['green', 'Зелена', '#3A6A20'], ['blue', 'Синя', '#36618E']] as const;
const makeTheme = (seed: string, mode: Mode, variant: Variant, contrast: Contrast, name: string): Theme => {
  const palette = createPalette(seed, mode, variant, contrast);
  return { name, seed, mode, variant, contrast, palette, states: checkContrast(palette, contrast === 'high' ? t.textContrastHigh : t.textContrast).states };
};
const all = (['tonal', 'vibrant'] as const).flatMap((variant) =>
  seeds.flatMap(([id, title, seed]) =>
    (['dark', 'light'] as const).map((mode) => {
      const extra = variant === 'vibrant';
      return {
        id: `${id}-${mode}${extra ? '-vibrant' : ''}`,
        name: `${title}, ${mode === 'dark' ? 'темна' : 'світла'}${extra ? ', Vibrant' : ''}`,
        theme: makeTheme(seed, mode, variant, 'standard', id),
      };
    }),
  ),
);
// A design system page takes at most eight themes; the rest go to a separate section.
const contrasts = (['dark', 'light'] as const).map((mode) => ({
  id: `violet-${mode}-contrast`,
  name: `Фіолетова, ${mode === 'dark' ? 'темна' : 'світла'}, високий контраст`,
  theme: makeTheme(seeds[0][2], mode, 'tonal', 'high', 'violet'),
}));
const shown = [...all.slice(0, 6), ...contrasts];
const rest = all.slice(6);

const allRoles = [...roleNames, ...statusNames];
const roles: Record<Role, [name: string, usage: string]> = {
  p: ['primary', 'Головна кнопка, увімкнений стан, фокус, посилання. Як текст читається на всіх surface-*, крім surface-container-highest.'],
  op: ['on-primary', 'Текст і значки на primary.'],
  pc: ['primary-container', 'Тло виділеного тексту.'],
  opc: ['on-primary-container', 'Текст на primary-container.'],
  sc: ['secondary-container', 'Звичайна кнопка, вибраний рядок, вкладка й вікно на панелі.'],
  osc: ['on-secondary-container', 'Текст на secondary-container.'],
  t: ['tertiary', 'Відвідане посилання в програмах Qt і GTK 2.'],
  tc: ['tertiary-container', 'Додатковий акцент палітри; віджети теми його не використовують.'],
  otc: ['on-tertiary-container', 'Текст на tertiary-container.'],
  bg: ['surface', 'Заголовок неактивного вікна; текст на error і в підказці.'],
  low: ['surface-container-low', 'Тло вікна, бічної панелі, вкладок, рядка меню.'],
  con: ['surface-container', 'Панель, заголовок активного вікна, меню, сповіщення.'],
  high: ['surface-container-high', 'Тло діалогу.'],
  hst: ['surface-container-highest', 'Поле вводу, доріжка повзунка, кнопка закриття вікна.'],
  on: ['on-surface', 'Основний текст і значки на всіх surface-*; тло підказки.'],
  ov: ['on-surface-variant', 'Другорядний текст і підписи на всіх surface-*.'],
  out: ['outline', 'Межі елементів керування: контурна кнопка, прапорець, тумблер, смуга прокрутки.'],
  olv: ['outline-variant', 'Декоративні роздільники й рамка меню. Контраст нижчий за 3:1, тому не позначайте ним нічого важливого.'],
  err: ['error', 'Помилки, незворотні дії, низький рівень. Як текст читається на всіх surface-*, крім surface-container-highest.'],
  ok: ['success', 'Текст і значок успіху на всіх surface-*, крім surface-container-highest; тло з текстом surface.'],
  wr: ['warning', 'Текст і значок попередження на всіх surface-*, крім surface-container-highest; тло з текстом surface.'],
  wrc: ['warning-container', 'Тло смуги попередження (InfoBar).'],
  owrc: ['on-warning-container', 'Текст на warning-container.'],
  lowest: ['surface-container-lowest', 'Тло списків, таблиць і тексту.'],
};
const rgba = (hex: string, alpha: number): string =>
  `rgba(${[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${alpha})`;
const stateColors: [name: string, usage: string, value: (theme: Theme) => string][] = (['hover', 'pressed'] as const).flatMap(
  (state): [string, string, (theme: Theme) => string][] => {
    const when = state === 'hover' ? 'під час наведення' : 'під час натискання';
    return [
      [`primary-${state}`, `Головна кнопка ${when}, текст on-primary.`, (theme) => parts(theme).primaryButton[state].bg as string],
      [`secondary-container-${state}`, `Звичайна кнопка й вибраний рядок ${when}, текст on-secondary-container.`, (theme) => parts(theme).button[state].bg as string],
      [`error-${state}`, `Небезпечна кнопка ${when}, текст surface.`, (theme) => parts(theme).dangerButton[state].bg as string],
      [`field-${state}`, `Поле й вимкнений тумблер ${when}, текст on-surface.`, (theme) => parts(theme).field[state].bg as string],
      [`item-${state}`, `Прозорий шар над пунктом меню, рядком, вкладкою, кнопкою-значком ${when}.`, ({ palette: c, states: s }) => rgba(c.on, s.item[state])],
      [`accent-${state}`, `Прозорий шар над текстовою й контурною кнопкою ${when}.`, ({ palette: c, states: s }) => rgba(c.p, s.accent[state])],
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
        name: 'Інтерфейс',
        family: 'sans',
        styles: [
          { name: 'body', fontSize: '13px', lineHeight: 1.2, fontWeight: 400, sample: 'Тека містить 14 файлів', usage: 'Увесь звичайний текст.' },
          { name: 'label', fontSize: '13px', lineHeight: 1.2, fontWeight: 500, sample: 'Зберегти', usage: 'Кнопки, вкладки, заголовки вікон.' },
          { name: 'caption', fontSize: `${t.captionSize}px`, lineHeight: 1.2, fontWeight: 400, sample: 'Змінено вчора', usage: 'Підписи, підказки, рядок стану, заголовки стовпців.' },
        ],
      },
      { name: 'Термінал', family: 'mono', styles: [{ name: 'terminal', fontSize: '12px', lineHeight: 1.2, fontWeight: 400, sample: 'npm run build', usage: 'Термінал і код.' }] },
    ],
  },
  spacing: {
    tokens: [
      px('control-height', t.control, 'Висота кнопки, поля, рядка; найменша клікабельна зона.'),
      px('bar-height', t.bar, 'Висота панелі та заголовка вікна.'),
      px('button-padding', t.buttonPadding, 'Бічний відступ у кнопці та вкладці.'),
      px('dialog-padding', 12, 'Відступ у діалозі, сповіщенні, меню програм.'),
      px('menu-padding', t.menuPadding, 'Відступ від краю меню до пунктів.'),
      px('track-height', t.track, 'Товщина доріжки повзунка й прогресу.'),
      px('focus-width', t.focusWidth, 'Товщина лінії фокуса.'),
      px('focus-offset', t.focusOffset, 'Відступ лінії фокуса від елемента.'),
      px('frame-width', t.frameWidth, 'Бічний і нижній край рамки вікна, за який змінюють розмір.'),
      px('indicator-active', t.indicator.active, 'Довжина позначки під активним вікном на панелі.'),
      px('indicator-running', t.indicator.running, 'Довжина позначки під рештою вікон.'),
      px('indicator-thickness', t.indicator.thickness, 'Товщина позначки вікна.'),
    ],
  },
  radius: {
    tokens: [
      px('radius-window', t.windowRadius, 'Вікно, сповіщення, меню програм.'),
      px('radius-button', t.buttonRadius, 'Кнопка, вкладка, рядок списку.'),
      px('radius-menu', t.menuRadius, 'Меню та спливне вікно.'),
      px('radius-field', t.fieldRadius, 'Поле вводу.'),
      px('radius-menu-item', t.menuItemRadius, 'Пункт меню: радіус меню мінус його відступ.'),
      px('radius-tooltip', t.tooltipRadius, 'Підказка.'),
      px('radius-check', t.checkRadius, 'Прапорець.'),
      px('radius-track', t.track / 2, 'Доріжка повзунка й прогресу.'),
    ],
  },
  shadow: {
    tokens: [
      { name: 'shadow-window', value: '0 8px 28px rgba(0, 0, 0, 0.32)', usage: 'Плаваюче вікно, меню програм.' },
      { name: 'shadow-menu', value: '0 2px 4px rgba(0, 0, 0, 0.25)', usage: 'Меню та спливне вікно.' },
    ],
  },
  opacity: {
    tokens: [
      { name: 'opacity-hover', value: String(t.hover), usage: 'Шар наведення за замовчуванням.' },
      { name: 'opacity-pressed', value: String(t.pressed), usage: 'Шар натискання за замовчуванням.' },
      { name: 'opacity-disabled', value: String(t.disabled), usage: 'Вимкнений елемент.' },
    ],
  },
};

// Marks that carry meaning need 3:1 on their grounds.
for (const { id, theme: { palette: c } } of [...all, ...contrasts]) {
  for (const [mark, grounds] of [['out', ['lowest', 'bg', 'low', 'con', 'high', 'hst']], ['p', ['lowest', 'bg', 'low', 'con', 'high', 'hst']], ['wr', ['lowest', 'low', 'con', 'high']], ['ok', ['lowest', 'low', 'con', 'high']]] as [Role, Role[]][]) {
    for (const ground of grounds) {
      const ratio = contrast(c[mark], c[ground]);
      if (ratio < (mark === 'wr' || mark === 'ok' ? 4.5 : 3)) console.warn(`${id}: ${roles[mark][0]} на ${roles[ground][0]} ${ratio.toFixed(2)}:1`);
    }
  }
}

// Icons: one entry per drawing, with every name it is installed under.
const main = shown[0]!.theme;
const files = iconFiles(main);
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
  if (!icon) throw new Error(`Немає значка ${name}`);
  return icon;
};
const icon = (name: string, cls = ''): string => `<svg class="m3-icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${paint(find(name).svg)}</svg>`;

rmSync(out, { recursive: true, force: true });
write('tokens.json', json(tokens));
cpSync(join(here, 'README.md'), join(out, 'README.md'));
write(
  'vibrant.md',
  `# Палітри Vibrant\n\nСторінка вміщує вісім тем, тому шість насичених палітр наведено тут. Правила ті самі; кольори станів рахує генератор.\n\n| Токен | ${rest.map((r) => r.name).join(' | ')} |\n|---|${rest.map(() => '---|').join('')}\n${allRoles
    .map((role) => `| \`${roles[role][0]}\` | ${rest.map((r) => r.theme.palette[role].toLowerCase()).join(' | ')} |`)
    .join('\n')}\n`,
);
mkdirSync(join(out, 'components'), { recursive: true });
cpSync(join(here, 'bundle.css'), join(out, 'components/bundle.css'));
for (const c of components(icon)) {
  write(`components/${c.name}/preview.html`, `<!-- @dsCard group="${c.group}" height=${c.height} -->\n${c.html.trim()}\n`);
  write(`components/${c.name}/README.md`, `${c.text.trim()}\n`);
}
const titles = { actions: 'Дії', status: 'Стан системи', places: 'Місця, до 24 px', apps: 'Пристрої, програми, налаштування', files: 'Файли, до 24 px', folders: 'Місця, від 32 px' };
write(
  'components/Icons/preview.html',
  `<!-- @dsCard group="Стільниця" height=600 -->\n<style>.grid{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 20px}.grid svg{width:24px;height:24px}.grid.folders svg{width:48px;height:48px}h2{margin:0;font:500 13px/1.2 var(--font-sans)}</style>\n<div>${Object.entries(titles)
    .map(([group, title]) => `<h2>${title}</h2><div class="grid ${group}">${icons[group]!
      .map((i) => `<svg viewBox="0 0 ${group === 'folders' ? '48 48' : '24 24'}" role="img"><title>${i.name}</title>${paint(i.svg)}</svg>`)
      .join('')}</div>`)
    .join('')}</div>\n`,
);
write('components/Icons/README.md', 'Набір значків теми: контурні до 24 px, більші є плитками одного кольору (`primary-container`), теки залиті `primary`. Другий стиль, Sharp, має прямі кути й ті самі назви. Наведіть на значок, щоб побачити назву.\n\n- Контур 2 px, сітка 24×24, колір тексту поруч.\n- Беріть за назвою з `assets/Icons/icons.json`; назви відповідають стандарту freedesktop, тому GTK знаходить їх сам.\n- Не змішуйте контурні та залиті значки в одному ряду.\n');
write('components/Cover/preview.html', cover);
write('assets/Icons/icons.json', json(Object.fromEntries(Object.entries(icons).map(([group, list]) => [group, list.map((i) => ({ name: i.name, aliases: i.aliases, svg: paint(i.svg) }))]))));
write('assets/Icons/README.md', 'Усі значки теми як контури SVG у `icons.json`. Групи: `actions`, `status`, `places`, `files`, `apps` на сітці 24×24, `folders` на сітці 48×48. Вставляйте `svg` усередину `<svg viewBox="0 0 24 24">` (для `folders` 48): `currentColor` бере колір тексту, решта кольорів є токенами.\n');
const now = new Date().toISOString();
write(
  'design-system.json',
  json({
    v: 3, layout: 'files', createdOnFiles: { v: 1, at: now }, title: 'M3 XFCE', namespace: 'M3Xfce', libraries: [], sections: {},
    groups: ['Icons'], assetGroups: {}, blobs: {}, docs: { readme: 'project/README.md', sections: [] },
    lastChange: { by: 'Claude', at: now, via: 'Claude Code', note: 'Кольори успіху й попередження, високий контраст, ширша зона прокрутки' },
  }),
);

// Local page with every preview, to check the look without publishing.
const css = shown
  .map(({ id }, i) => `${i ? '' : ':root,'}[data-theme="${id}"]{${tokens.color.tokens.map((c) => `--${c.name}:${c.value[id]}`).join(';')}}`)
  .join('\n');
const flat = [tokens.spacing, tokens.radius, tokens.shadow, tokens.opacity].flatMap((f) => f.tokens.map((x) => `--${x.name}:${x.value}`)).join(';');
const base = `${css}\n:root{${flat};--font-sans:${tokens.type.families.sans};--font-mono:${tokens.type.families.mono}}`;
writeFileSync(join(out, '..', 'tokens-check.css'), base);
console.log(`${tokens.color.tokens.length} кольорів, ${Object.values(icons).flat().length} значків`);
