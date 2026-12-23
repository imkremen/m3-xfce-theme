import { contrast, minimum } from './colour.ts';
import { opaque, type Design, type Look, type Part, type PartName, type SurfaceName } from './design.ts';

export interface Reading {
  what: string;
  ratio: number;
  wanted: number;
}

const grounds: SurfaceName[] = ['window', 'list', 'raised', 'dialog', 'base'];
/** Text, and everything it is written on. */
const texts: [text: SurfaceName, on: SurfaceName[]][] = [
  ['text', grounds], ['dim', grounds], ['accentText', grounds], ['error', grounds], ['success', grounds], ['warning', grounds],
  ['onAccent', ['accent']], ['onTooltip', ['tooltip']], ['onHighlight', ['highlight']],
  ['onError', ['error']], ['onSuccess', ['success']], ['onWarning', ['warning']], ['onWarningBand', ['warningBand']],
];
const lines: SurfaceName[] = ['accent', 'outline', 'focus'];
/** Their text colour is a drawing that only shows when they are on. */
const marks: PartName[] = ['check', 'radio', 'switch', 'switchHandle', 'slider', 'scrollbar'];

/** The contrast of all text of a design, in every part and state, and of the lines that say where a control is. */
export function readings({ surfaces, parts, forms, terminal, readable }: Design): Reading[] {
  const found: Reading[] = [];
  for (const [text, places] of texts) for (const place of places) found.push({ what: `${text} on ${place}`, ratio: contrast(surfaces[text], surfaces[place]), wanted: readable });
  for (const line of lines) for (const place of ['window', 'list'] as const) found.push({ what: `${line} line on ${place}`, ratio: contrast(surfaces[line], surfaces[place]), wanted: minimum.outline });
  if (forms.group) for (const text of ['text', 'dim', 'accentText'] as const) found.push({ what: `${text} on group`, ratio: contrast(surfaces[text], forms.group), wanted: readable });
  // The first one is a ground, not a text.
  terminal.forEach((color, i) => i && found.push({ what: `terminal colour ${i}`, ratio: contrast(color, surfaces.list), wanted: readable }));
  for (const [name, part] of Object.entries(forms.spinButton ? { ...parts, spinButton: forms.spinButton } : parts) as [PartName, Part][]) {
    const looks: [string, Look | undefined][] = [['', part], ['selected ', part.selected], ['inactive ', part.inactive]];
    for (const [when, look] of looks) {
      if (!look || (marks.includes(name) && !(when && look.rest.bg && look.rest.fg))) continue;
      for (const state of ['rest', 'hover', 'pressed'] as const) {
        const fg = look[state].fg ?? look.rest.fg ?? part.rest.fg;
        const bg = look[state].bg ?? look.rest.bg ?? part.rest.bg;
        if (fg && bg) found.push({ what: `${name}, ${when}${state}`, ratio: contrast(fg, opaque(bg)), wanted: readable });
      }
    }
  }
  return found;
}

export const unreadable = (design: Design): string[] =>
  readings(design).filter(({ ratio, wanted }) => ratio < wanted).map(({ what, ratio, wanted }) => `${what}: ${ratio.toFixed(2)}:1 instead of ${wanted}:1`);
