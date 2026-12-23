import { argbFromHex, Hct, hexFromArgb } from '@material/material-color-utilities';
import { contrast } from '../core/colour.ts';
import type { Mode, Surfaces } from '../core/design.ts';

/** Hues of red, green, yellow, blue, magenta and cyan in HCT, in the order of the terminal. */
const hues = [25, 145, 90, 260, 320, 200] as const;
/** How far a hue may move towards that of the accent: enough to belong together, not enough to become its neighbour. */
const shift = 8;
const chroma = 48;

/** The tone nearest to the wanted one that can be read on the ground. */
function legible(hue: number, wanted: number, mode: Mode, ground: string, readable: number): string {
  let color = '';
  for (let tone = wanted; tone >= 0 && tone <= 100; tone += mode === 'dark' ? 1 : -1) {
    color = hexFromArgb(Hct.from(hue, chroma, tone).toInt()).toUpperCase();
    if (contrast(color, ground) >= readable) break;
  }
  return color;
}

/**
 * The 16 colours of a terminal for any style, on the background of a list. Programs write in all of them, so all but the
 * first can be read there, also in a light theme: "white" is the text colour and "black" is close to the background,
 * whatever the mode. A program that writes black on a colour can be read for the same reason.
 */
export function terminalColours({ list, text, dim, track, accent }: Surfaces, mode: Mode, readable: number): string[] {
  const own = Hct.fromInt(argbFromHex(accent));
  const towards = (hue: number): number => {
    // A grey accent has no hue to go to.
    const way = own.chroma < 8 ? 0 : ((own.hue - hue + 540) % 360) - 180;
    return (hue + Math.sign(way) * Math.min(Math.abs(way) / 2, shift) + 360) % 360;
  };
  const row = (tone: number): string[] => hues.map((hue) => legible(towards(hue), tone, mode, list, readable));
  const dark = mode === 'dark';
  return [track, ...row(dark ? 75 : 42), text, dim, ...row(dark ? 86 : 32), dark ? '#FFFFFF' : '#000000'];
}
