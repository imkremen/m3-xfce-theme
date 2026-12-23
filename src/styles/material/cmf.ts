import { Contrast as Tones, DynamicColor, Hct, TonalPalette, argbFromHex, clampDouble, hexFromArgb } from '@material/material-color-utilities';

import type { Mode } from '../../core/design.ts';
import { normalizeSeed } from '../../core/options.ts';
import { levels, quietTones, quietest, statusColours, type Contrast, type Palette, type Role } from './palette.ts';

/**
 * CMF, the one scheme that the Material rules of 2026 define: the accent is the chosen colour itself, as far as it can be read,
 * and the backgrounds carry a fifth of its chroma. Written after `scheme_cmf.ts` and `color_spec_2026.ts` of
 * material-color-utilities (Google, Apache-2.0), because the package on npm (0.4.0) does not have them yet.
 * Its optional second colour is left out.
 */

/** A red apart from the chosen colour, so that an error does not look like the accent. */
function errorHue(hue: number): number {
  const upTo: [hue: number, error: number][] = [[8, 28], [24, 32], [28, 16], [32, 20], [40, 24], [152, 32], [272, 24]];
  return upTo.find(([last]) => hue <= last)?.[1] ?? 16;
}

/** Tone and share of chroma of the backgrounds. */
const grounds: Record<'bg' | 'lowest' | 'low' | 'con' | 'high' | 'hst', [tones: Record<Mode, number>, chroma: number]> = {
  bg: [{ dark: 4, light: 98 }, 1],
  lowest: [{ dark: 0, light: 100 }, 1],
  low: [{ dark: 6, light: 96 }, 1.25],
  con: [{ dark: 9, light: 94 }, 1.4],
  high: [{ dark: 12, light: 92 }, 1.5],
  hst: [{ dark: 15, light: 90 }, 1.7],
};
/** The background on which a colour is hardest to see. */
const hardest: Record<Mode, number> = { dark: 18, light: 87 };
/** Contrast at the levels 0, 0.5 and 1. */
const curves = { text: { dark: [11, 21, 21], light: [9, 11, 21] }, dim: { dark: [6, 7, 11], light: [4.5, 7, 11] }, outline: [3, 4.5, 7], line: [1.5, 3, 5.5], accent: [4.5, 7, 11], on: [6, 7, 11] } as const;

export function createCmfPalette(seed: string, mode: Mode, contrast: Contrast = 'standard'): Palette {
  const source = Hct.fromInt(argbFromHex(normalizeSeed(seed)));
  const dark = mode === 'dark';
  const level = levels[contrast][mode];
  const ratio = ([usual, medium, high]: readonly [number, number, number]): number =>
    level <= 0.5 ? usual + (medium - usual) * level * 2 : medium + (high - medium) * (level - 0.5) * 2;
  /** The nearest tone to the backgrounds that has this contrast on all of them. */
  const seen = (curve: readonly [number, number, number]): number =>
    dark ? Tones.lighterUnsafe(hardest.dark, ratio(curve)) : Tones.darkerUnsafe(hardest.light, ratio(curve));
  const palette = (chroma: number, hue = source.hue): TonalPalette => TonalPalette.fromHueAndChroma(hue, chroma);
  const primary = palette(source.chroma);
  const tertiary = palette(source.chroma * 0.75);
  const neutral = source.chroma * 0.2;
  const text = palette(neutral * 1.7);

  // It moves away from the chosen colour only when it could not be read.
  const wanted = source.chroma <= 12 ? (dark ? 80 : 40) : source.tone;
  const accent = dark ? Math.max(wanted, seen(curves.accent)) : Math.min(wanted, seen(curves.accent));
  const original = !dark && source.chroma <= 12 ? 90 : source.tone > 55 ? clampDouble(61, 90, source.tone) : clampDouble(30, 49, source.tone);
  // On a middle tone neither white nor black text reaches the 7:1 of high contrast.
  const container = level < 1 ? original : original > 55 ? Math.max(original, Tones.lighterUnsafe(0, 7.5)) : Math.min(original, Tones.darkerUnsafe(100, 7.5));
  const on = (tone: number): number => DynamicColor.foregroundTone(tone, ratio(curves.on));

  // Quiet buttons and selected rows as with the other palettes: not as strong as the accent, but not grey on a coloured background.
  const quiet = palette(Math.max(Math.min(source.chroma * 0.5, quietest), neutral * 1.4));
  const quietTone = quietTones[contrast]?.[mode];
  const tone = quietTone ?? (dark ? 25 : 90);

  const colours: Record<Exclude<Role, keyof ReturnType<typeof statusColours>>, number> = {
    ...(Object.fromEntries(Object.entries(grounds).map(([role, [tones, share]]) => [role, palette(neutral * share).tone(tones[mode])])) as Record<keyof typeof grounds, number>),
    on: text.tone(seen(curves.text[mode])),
    ov: text.tone(seen(curves.dim[mode])),
    out: text.tone(seen(curves.outline)),
    olv: text.tone(seen(curves.line)),
    p: primary.tone(accent),
    op: primary.tone(quietTone === undefined ? on(accent) : dark ? 0 : 100),
    pc: primary.tone(container),
    opc: primary.tone(on(container)),
    sc: quiet.tone(tone),
    osc: quietTone === undefined ? quiet.tone(on(tone)) : text.tone(seen(curves.text[mode])),
    t: tertiary.tone(accent),
    tc: tertiary.tone(container),
    otc: tertiary.tone(on(container)),
    err: palette(Math.max(source.chroma, 50), errorHue(source.hue)).tone(seen(curves.accent)),
  };
  return Object.fromEntries(Object.entries({ ...colours, ...statusColours(contrast, mode) }).map(([role, color]) => [role, hexFromArgb(color).toUpperCase()])) as Palette;
}
