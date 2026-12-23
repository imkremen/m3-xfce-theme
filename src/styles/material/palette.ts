import { DynamicScheme, Hct, MaterialDynamicColors, SchemeExpressive, SchemeNeutral, SchemeTonalSpot, SchemeVibrant, TonalPalette, argbFromHex, hexFromArgb } from '@material/material-color-utilities';

import type { Mode } from '../../core/design.ts';
import { normalizeSeed } from '../../core/options.ts';

const schemes = { tonal: SchemeTonalSpot, vibrant: SchemeVibrant, neutral: SchemeNeutral };
export type Variant = keyof typeof schemes;
export const variantNames = Object.keys(schemes) as Variant[];

export const contrastNames = ['standard', 'medium', 'high'] as const;
export type Contrast = (typeof contrastNames)[number];
const levels: Record<Contrast, number> = { standard: 0, medium: 0.5, high: 1 };

/** Editions of the specification that say which tone and chroma a role has. The library also has 2026, but only for a scheme that is not in npm yet. */
export const rulesNames = ['2021', '2025'] as const;
export type Rules = (typeof rulesNames)[number];

/** How strongly backgrounds take the hue of the seed: 0 is grey, 1 the usual Material 3, 2 and 3 its Expressive and Vibrant. */
export const tints = [0, 1, 2, 3] as const;
export type Tint = (typeof tints)[number];

/** Role names of the mockup, in the order used by `K` in prototype/build.py. */
export const roleNames = [
  'p', 'op', 'pc', 'opc', 'sc', 'osc', 't', 'tc', 'otc', 'bg',
  'low', 'con', 'high', 'hst', 'on', 'ov', 'out', 'olv', 'err', 'lowest',
] as const;
const surfaceNames = ['bg', 'low', 'con', 'high', 'hst', 'lowest'] as const;
/** Success and warning have fixed hues, so that no seed colour makes them look like an error. */
export const statusNames = ['ok', 'wr', 'wrc', 'owrc'] as const;
type SchemeRole = (typeof roleNames)[number];
export type Role = SchemeRole | (typeof statusNames)[number];
export type Palette = Record<Role, string>;

const colors = new MaterialDynamicColors();

const roles = {
  p: colors.primary(),
  op: colors.onPrimary(),
  pc: colors.primaryContainer(),
  opc: colors.onPrimaryContainer(),
  sc: colors.secondaryContainer(),
  osc: colors.onSecondaryContainer(),
  t: colors.tertiary(),
  tc: colors.tertiaryContainer(),
  otc: colors.onTertiaryContainer(),
  bg: colors.surface(),
  low: colors.surfaceContainerLow(),
  con: colors.surfaceContainer(),
  high: colors.surfaceContainerHigh(),
  hst: colors.surfaceContainerHighest(),
  on: colors.onSurface(),
  ov: colors.onSurfaceVariant(),
  out: colors.outline(),
  olv: colors.outlineVariant(),
  err: colors.error(),
  lowest: colors.surfaceContainerLowest(),
};

const green = TonalPalette.fromHueAndChroma(145, 48);
const amber = TonalPalette.fromHueAndChroma(80, 60);
/** Tones of [ok, wr, wrc, owrc]. Warning is lighter or darker than error (80 and 40), not only another hue. */
const statusTones: Record<Contrast, Record<Mode, [number, number, number, number]>> = {
  standard: { dark: [80, 90, 30, 90], light: [40, 33, 90, 10] },
  medium: { dark: [85, 93, 30, 95], light: [33, 27, 90, 5] },
  high: { dark: [90, 96, 80, 0], light: [25, 20, 30, 100] },
};
/** Quiet buttons and selected rows, where the library turns light into dark and the other way round. */
const quietTones: Partial<Record<Contrast, Record<Mode, number>>> = { medium: { dark: 32, light: 78 }, high: { dark: 33, light: 66 } };

export function createPalette(seed: string, mode: Mode, variant: Variant = 'tonal', contrast: Contrast = 'standard', tint: Tint = 1, rules: Rules = '2021'): Palette {
  const source = Hct.fromInt(argbFromHex(normalizeSeed(seed)));
  const standard = new schemes[variant](source, mode === 'dark', levels[contrast], rules, 'phone');
  // Stronger tints are those of the 2025 specification: the backgrounds of its Expressive and Vibrant schemes.
  const model = tint > 1 ? new (tint === 2 ? SchemeExpressive : SchemeVibrant)(source, mode === 'dark', 0, '2025', 'phone') : undefined;
  const scheme = tint === 1 ? standard : new DynamicScheme({
    sourceColorHct: source,
    variant: standard.variant,
    contrastLevel: standard.contrastLevel,
    isDark: standard.isDark,
    specVersion: rules,
    platform: 'phone',
    primaryPalette: standard.primaryPalette,
    // On a coloured background quiet buttons would look grey, that is disabled.
    secondaryPalette: model ? TonalPalette.fromHueAndChroma(standard.secondaryPalette.hue, Math.max(standard.secondaryPalette.chroma, model.neutralPalette.chroma * 1.4)) : standard.secondaryPalette,
    tertiaryPalette: standard.tertiaryPalette,
    neutralPalette: TonalPalette.fromHueAndChroma(standard.neutralPalette.hue, model?.neutralPalette.chroma ?? 0),
    neutralVariantPalette: TonalPalette.fromHueAndChroma(standard.neutralVariantPalette.hue, model?.neutralVariantPalette.chroma ?? 0),
  });
  // There the colour grows with the level of the surface, and light surfaces may be a tone darker.
  // Dark ones keep our tones, and so do both when contrast comes first, or when the rules of 2025 make quiet text lighter.
  const surfaces = Object.fromEntries(!model ? [] : surfaceNames.map((role) => {
    const tone = roles[role].getTone(mode === 'light' && contrast === 'standard' && rules === '2021' ? model : scheme);
    return [role, Hct.from(scheme.neutralPalette.hue, scheme.neutralPalette.chroma * (roles[role].chromaMultiplier?.(model) ?? 1), tone).toInt()];
  }));
  const [ok, wr, wrc, owrc] = statusTones[contrast][mode];
  const status = { ok: green.tone(ok), wr: amber.tone(wr), wrc: amber.tone(wrc), owrc: amber.tone(owrc) };
  // At more contrast the library inverts secondaryContainer, and many programs put icons in the
  // plain text colour on it (buttons, selected rows). A middle tone keeps both readable.
  const quiet = quietTones[contrast]?.[mode];
  const strong = quiet === undefined ? {} : { sc: scheme.secondaryPalette.tone(quiet), osc: roles.on.getArgb(scheme) };
  // The accent of the dark theme of 2025 is darker, and marks in it lie on selected parts.
  const deep = rules === '2025' && mode === 'dark' && contrast === 'standard' ? { sc: scheme.secondaryPalette.tone(Math.min(28, roles.sc.getTone(scheme))) } : {};
  return Object.fromEntries(
    [...roleNames.map((role) => [role, roles[role].getArgb(scheme)] as const), ...statusNames.map((role) => [role, status[role]] as const)].map(
      ([role, color]) => [role, hexFromArgb(({ ...strong, ...deep, ...surfaces } as Partial<Record<string, number>>)[role] ?? color).toUpperCase()],
    ),
  ) as Palette;
}
