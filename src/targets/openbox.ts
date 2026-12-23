import { disabledText, opaque, plainBorder, type Theme } from '../core/design.ts';
import type { Files } from './images.ts';

/**
 * openbox-3/themerc: window frames, the menu and the window switcher of Openbox, and of labwc, which reads the same file.
 * Both draw plain boxes: no rounded corners and no fading, and a button is as high as the text of the title, so
 * the shape of a style is lost here and only its colours and distances are left.
 */

/** Signs of the buttons, one bit for a pixel: Openbox paints them with one colour. */
const signs: Record<string, string> = {
  iconify: `
..........
..........
..........
..........
##########
##########
..........
..........
..........
..........`,
  max: `
##########
##########
##......##
##......##
##......##
##......##
##......##
##......##
##########
##########`,
  max_toggled: `
..########
..########
........##
#######.##
#######.##
##...##.##
##...##.##
##...##...
#######...
#######...`,
  close: `
##......##
###....###
.###..###.
..######..
...####...
...####...
..######..
.###..###.
###....###
##......##`,
  shade: `
..........
..........
....##....
...####...
..######..
.###..###.
###....###
##......##
..........
..........`,
  shade_toggled: `
..........
..........
##......##
###....###
.###..###.
..######..
...####...
....##....
..........
..........`,
  desk: `
..........
..........
...####...
..######..
..######..
..######..
..######..
...####...
..........
..........`,
  desk_toggled: `
..........
...####...
..######..
.##....##.
.##....##.
.##....##.
.##....##.
..######..
...####...
..........`,
};
const drawing = (name: string) => {
  const rows = signs[name]!.trim().split('\n');
  return (x: number, y: number): boolean => rows[y]?.[x] === '#';
};

/** The X bitmap format: C source, eight pixels in a byte, the lowest bit first. */
function xbm(name: string, size: number, inside: (x: number, y: number) => boolean): string {
  const bytes: string[] = [];
  for (let y = 0; y < size; y++) {
    for (let start = 0; start < size; start += 8) {
      let byte = 0;
      for (let bit = 0; bit < 8 && start + bit < size; bit++) if (inside(start + bit, y)) byte |= 1 << bit;
      bytes.push(`0x${byte.toString(16).padStart(2, '0')}`);
    }
  }
  return `#define ${name}_width ${size}\n#define ${name}_height ${size}\nstatic unsigned char ${name}_bits[] = {\n  ${bytes.join(', ')} };\n`;
}

export function openboxFiles(theme: Theme): Files {
  const { surfaces: c, metrics: t, parts: part, windowButtons: b } = theme;
  const files: Files = {};
  for (const name of Object.keys(signs)) files[`${name}.xbm`] = xbm(name, 10, drawing(name));

  const own = { iconify: part.minimizeButton, max: part.maximizeButton, close: part.closeButton };
  // Coloured circles that show their sign under the pointer: there the sign is cut out of the circle.
  const circles = b.signs === 'hover';
  if (circles) {
    const size = 14;
    const circle = (x: number, y: number): boolean => (x - 6.5) ** 2 + (y - 6.5) ** 2 < 7.2 ** 2;
    for (const name of ['iconify', 'max', 'max_toggled', 'close']) {
      const sign = drawing(name);
      files[`${name}.xbm`] = xbm(name, size, circle);
      files[`${name}_hover.xbm`] = xbm(`${name}_hover`, size, (x, y) => circle(x, y) && !sign(x - 2, y - 2));
    }
  }

  const button = (state: 'active' | 'inactive', kind: string, look: typeof part.windowButton): string => {
    const ground = state === 'active' ? c.raised : c.base;
    const quiet = look.inactive?.rest;
    const name = `window.${state}.button.${kind}`;
    const flat = (which: string, bg: string, fg: string): string => `${name}.${which}.bg: flat solid\n${name}.${which}.bg.color: ${bg}\n${name}.${which}.image.color: ${fg}`;
    if (circles && kind !== '*') {
      const rest = opaque(state === 'active' ? look.rest.bg! : quiet?.bg ?? look.rest.bg!);
      return [flat('unpressed', ground, rest), flat('hover', ground, opaque(look.hover.bg!)), flat('pressed', ground, opaque(look.pressed.bg!))].join('\n');
    }
    const over = (color: NonNullable<typeof look.rest.bg>): string => opaque(typeof color === 'string' ? color : { ...color, over: ground });
    const text = look.rest.fg ?? c.text;
    return [
      flat('unpressed', state === 'active' && look.rest.bg ? over(look.rest.bg) : ground, state === 'active' ? text : quiet?.fg ?? c.dim),
      flat('hover', over(look.hover.bg!), look.hover.fg ?? text),
      flat('pressed', over(look.pressed.bg!), look.pressed.fg ?? text),
    ].join('\n');
  };

  const menu = opaque(part.menu.rest.bg!);
  const item = part.menuItem;
  const chosen = part.row.selected!.rest;
  const line = (part.menu.border && plainBorder(part.menu.border, menu)) ?? c.line;
  files.themerc = `# ${theme.name}: generated from ${theme.origin}.
border.width: 1
# Also the space between buttons, which are about 18 px wide here.
padding.width: ${Math.min(10, Math.max(4, b.width + b.gap - 18))}
# The bar is as high as in other window managers when its text is 18 px high.
padding.height: ${Math.max(0, Math.round((t.bar - 18) / 2))}
# The edges that the mouse takes to resize a window. A handle at the bottom would have lines of its own.
window.client.padding.width: ${t.frameWidth - 1}
window.client.padding.height: ${t.frameWidth - 1}
window.handle.width: 0
menu.overlap: 0
menu.border.width: 1
osd.border.width: 1
window.label.text.justify: ${b.title}
menu.title.text.justify: left
*.font: shadow=n

window.active.border.color: ${c.line}
window.inactive.border.color: ${c.line}
window.active.title.separator.color: ${c.raised}
window.inactive.title.separator.color: ${c.base}
window.active.title.bg: flat solid
window.active.title.bg.color: ${c.raised}
window.inactive.title.bg: flat solid
window.inactive.title.bg.color: ${c.base}
window.active.label.bg: parentrelative
window.active.label.text.color: ${c.text}
window.inactive.label.bg: parentrelative
window.inactive.label.text.color: ${c.dim}
window.active.handle.bg: flat solid
window.active.handle.bg.color: ${c.window}
window.inactive.handle.bg: flat solid
window.inactive.handle.bg.color: ${c.window}
window.active.grip.bg: parentrelative
window.inactive.grip.bg: parentrelative
window.active.client.color: ${c.window}
window.inactive.client.color: ${c.window}

${(['active', 'inactive'] as const).map((state) => [button(state, '*', part.windowButton), ...Object.entries(own).map(([kind, look]) => button(state, kind, look))].join('\n')).join('\n\n')}

menu.border.color: ${line}
menu.title.bg: flat solid
menu.title.bg.color: ${menu}
menu.title.text.color: ${c.dim}
menu.items.bg: flat solid
menu.items.bg.color: ${menu}
menu.items.text.color: ${item.rest.fg ?? c.text}
menu.items.disabled.text.color: ${disabledText(theme, menu)}
menu.items.active.bg: flat solid
menu.items.active.bg.color: ${opaque(item.hover.bg!)}
menu.items.active.text.color: ${item.hover.fg ?? c.text}
menu.items.active.disabled.text.color: ${disabledText(theme, menu)}
menu.separator.color: ${c.line}
menu.separator.width: 1
menu.separator.padding.width: 8
menu.separator.padding.height: 4
# labwc
menu.items.padding.x: ${item.padding[1]}
menu.items.padding.y: 6

osd.border.color: ${line}
osd.bg: flat solid
osd.bg.color: ${menu}
osd.active.label.bg: parentrelative
osd.active.label.text.color: ${c.text}
osd.inactive.label.bg: parentrelative
osd.inactive.label.text.color: ${c.dim}
osd.label.text.color: ${c.text}
osd.hilight.bg: flat solid
osd.hilight.bg.color: ${opaque(chosen.bg!)}
osd.unhilight.bg: flat solid
osd.unhilight.bg.color: ${c.line}
`;
  return files;
}
