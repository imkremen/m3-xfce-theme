import { Contrast, DynamicColor, DynamicScheme, Hct, MaterialDynamicColors, SchemeTonalSpot, TonalPalette, clampDouble } from '@material/material-color-utilities';

/**
 * CMF, the one new scheme of the Material rules of 2026: the accent is the chosen colour itself, as far as it can be read.
 * Written after `scheme_cmf.ts` and `color_spec_2026.ts` of material-color-utilities (Google, Apache-2.0),
 * because the package on npm (0.4.0) does not have them yet. Only the accents are here: backgrounds follow the tint, as for every palette.
 */
export interface Cmf {
  /** Its palettes in the rules of 2025, for the roles that are not in `tones`. */
  scheme: DynamicScheme;
  tones: Record<'p' | 'op' | 'pc' | 'opc' | 't' | 'tc' | 'otc', number>;
}

/** A red apart from the chosen colour, so that an error does not look like the accent. */
function errorHue(hue: number): number {
  const upTo: [hue: number, error: number][] = [[8, 28], [24, 32], [28, 16], [32, 20], [40, 24], [152, 32], [272, 24]];
  return upTo.find(([last]) => hue <= last)?.[1] ?? 16;
}

const curve = (level: number, [usual, medium, high]: readonly [number, number, number]): number =>
  level <= 0.5 ? usual + (medium - usual) * level * 2 : medium + (high - medium) * (level - 0.5) * 2;

/** `grounds` are the schemes of all tints: the accent has to be readable on the backgrounds of each. */
export function cmf(source: Hct, dark: boolean, level: number, grounds: DynamicScheme[]): Cmf {
  const palette = (chroma: number): TonalPalette => TonalPalette.fromHueAndChroma(source.hue, chroma);
  const usual = new SchemeTonalSpot(source, dark, level, '2025', 'phone');
  const scheme = new DynamicScheme({
    sourceColorHct: source,
    variant: usual.variant,
    contrastLevel: level,
    isDark: dark,
    specVersion: '2025',
    platform: 'phone',
    primaryPalette: palette(source.chroma),
    secondaryPalette: palette(source.chroma * 0.5),
    tertiaryPalette: palette(source.chroma * 0.75),
    neutralPalette: usual.neutralPalette,
    neutralVariantPalette: usual.neutralVariantPalette,
    errorPalette: TonalPalette.fromHueAndChroma(errorHue(source.hue), Math.max(source.chroma, 50)),
  });

  const highest = new MaterialDynamicColors().surfaceContainerHighest();
  const behind = grounds.map((ground) => highest.getTone(ground));
  const ground = dark ? Math.max(...behind) : Math.min(...behind);
  const wanted = source.chroma <= 12 ? (dark ? 80 : 40) : source.tone;
  const ratio = curve(level, [4.5, 7, 11]);
  // It moves away from the colour that was chosen only when it cannot be read there.
  const p = dark ? Math.max(wanted, Contrast.lighterUnsafe(ground, ratio)) : Math.min(wanted, Contrast.darkerUnsafe(ground, ratio));
  const original = !dark && source.chroma <= 12 ? 90 : source.tone > 55 ? clampDouble(61, 90, source.tone) : clampDouble(30, 49, source.tone);
  // On a middle tone neither white nor black text reaches the 7:1 of high contrast.
  const container = level < 1 ? original : original > 55 ? Math.max(original, Contrast.lighterUnsafe(0, 7.5)) : Math.min(original, Contrast.darkerUnsafe(100, 7.5));
  const on = (tone: number): number => DynamicColor.foregroundTone(tone, curve(level, [6, 7, 11]));
  return { scheme, tones: { p, op: on(p), pc: container, opc: on(container), t: p, tc: container, otc: on(container) } };
}
