import { DynamicScheme, Hct, MaterialDynamicColors, SchemeExpressive, SchemeNeutral, SchemeTonalSpot, SchemeVibrant, TonalPalette, argbFromHex, hexFromArgb } from '@material/material-color-utilities';

import type { Mode } from '../../core/design.ts';
import { normalizeSeed } from '../../core/options.ts';
import { cmf } from './cmf.ts';

const schemes = { tonal: SchemeTonalSpot, vibrant: SchemeVibrant, neutral: SchemeNeutral };
export type Variant = keyof typeof schemes | 'cmf';
export const variantNames: Variant[] = ['tonal', 'vibrant', 'neutral', 'cmf'];

export const contrastNames = ['standard', 'medium', 'high'] as const;
export type Contrast = (typeof contrastNames)[number];
/** Medium is the 0.5 of the specification, but quiet text of the dark theme would hardly change there. */
const levels: Record<Contrast, Record<Mode, number>> = { standard: { dark: 0, light: 0 }, medium: { dark: 0.75, light: 0.5 }, high: { dark: 1, light: 1 } };

/** Edition of the specification that says which tone and chroma a role has. 2026 is only for its one new scheme, CMF (`cmf.ts`). */
const rules = '2025';

/** How strongly backgrounds take the hue of the seed: 0 is grey, 1 the usual Material 3, 2 and 3 its Expressive and Vibrant. */
const grounds = [SchemeTonalSpot, SchemeTonalSpot, SchemeExpressive, SchemeVibrant] as const;
export const tints = [0, 1, 2, 3] as const;
export type Tint = (typeof tints)[number];

/** Role names of the mockup, in the order used by `K` in prototype/build.py. */
export const roleNames = [
  'p', 'op', 'pc', 'opc', 'sc', 'osc', 't', 'tc', 'otc', 'bg',
  'low', 'con', 'high', 'hst', 'on', 'ov', 'out', 'olv', 'err', 'lowest',
] as const;
/** Backgrounds with their text and lines. They depend on the tint, all other roles on the variant. */
const surfaceNames = ['bg', 'low', 'con', 'high', 'hst', 'lowest'] as const;
const groundNames: readonly string[] = [...surfaceNames, 'on', 'ov', 'out', 'olv'];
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

/** The most colour of quiet buttons and selected rows; Vibrant of 2025 has 56. */
const quietest = 24;

/** At more contrast the 2025 rules leave the accent of the dark theme as it was: the lowest tone it may have. */
const accentTones: Record<Contrast, number> = { standard: 0, medium: 87, high: 93 };

export function createPalette(seed: string, mode: Mode, variant: Variant = 'tonal', contrast: Contrast = 'standard', tint: Tint = 1): Palette {
  const source = Hct.fromInt(argbFromHex(normalizeSeed(seed)));
  const dark = mode === 'dark';
  const models = grounds.map((Scheme) => new Scheme(source, dark, levels[contrast][mode], rules, 'phone'));
  const chosen = variant === 'cmf' ? cmf(source, dark, levels[contrast][mode], models) : undefined;
  const accents = chosen?.scheme ?? new schemes[variant as keyof typeof schemes](source, dark, levels[contrast][mode], rules, 'phone');
  const model = models[tint]!;
  const { hue } = accents.primaryPalette;
  // By the rules 2 is the same as 1 for a light red seed and the same as 3 for a dark yellow one, so here it is halfway between them.
  // What a screen can show is less than the rules ask for, so the real colours are compared.
  const chroma = (scheme: DynamicScheme): number => roles.con.getHct(scheme).chroma;
  const halfway = (chroma(models[1]!) + chroma(models[3]!)) / 2 / (roles.con.chromaMultiplier?.(model) ?? 1);
  const strength = tint === 0 ? 0 : tint === 2 ? halfway / model.neutralPalette.chroma : 1;
  const ground = new DynamicScheme({
    sourceColorHct: source,
    variant: model.variant,
    contrastLevel: model.contrastLevel,
    isDark: dark,
    specVersion: rules,
    platform: 'phone',
    primaryPalette: accents.primaryPalette,
    secondaryPalette: accents.secondaryPalette,
    tertiaryPalette: accents.tertiaryPalette,
    neutralPalette: TonalPalette.fromHueAndChroma(hue, model.neutralPalette.chroma * strength),
    neutralVariantPalette: TonalPalette.fromHueAndChroma(hue, model.neutralVariantPalette.chroma * strength),
  });
  // Quiet buttons and selected rows are everywhere, so vibrant colours do not make them as strong as the accent.
  // On a coloured background they would look grey, that is disabled.
  const quietChroma = Math.max(Math.min(accents.secondaryPalette.chroma, quietest), tint > 1 ? ground.neutralPalette.chroma * 1.4 : 0);
  const secondary = TonalPalette.fromHueAndChroma(accents.secondaryPalette.hue, quietChroma);
  // A light red or yellow has no room for that much colour, so light backgrounds of 2 are also halfway in tone.
  const middle = tint === 2 && !dark ? Object.fromEntries(surfaceNames.map((role) => {
    const tone = (roles[role].getTone(ground) + roles[role].getTone(models[3]!)) / 2;
    return [role, Hct.from(hue, ground.neutralPalette.chroma * (roles[role].chromaMultiplier?.(ground) ?? 1), tone).toInt()];
  })) : {};
  const [ok, wr, wrc, owrc] = statusTones[contrast][mode];
  const status = { ok: green.tone(ok), wr: amber.tone(wr), wrc: amber.tone(wrc), owrc: amber.tone(owrc) };
  const tones = { p: roles.p.getTone(accents), ...chosen?.tones };
  const exact = Object.fromEntries(Object.entries(chosen?.tones ?? {}).map(([role, tone]) =>
    [role, (['t', 'tc', 'otc'].includes(role) ? accents.tertiaryPalette : accents.primaryPalette).tone(tone)]));
  const quietTone = roles.sc.getTone(accents);
  // At more contrast the library inverts secondaryContainer, and many programs put icons in the
  // plain text colour on it (buttons, selected rows). A middle tone keeps both readable.
  const quiet = quietTones[contrast]?.[mode];
  const own: Partial<Record<string, number>> = { ...middle, ...exact, ...(quiet === undefined
    // Marks in the accent lie on selected parts, so these stay dark enough for them.
    ? { sc: secondary.tone(dark ? Math.min(28, quietTone) : quietTone), osc: secondary.tone(roles.osc.getTone(accents)) }
    : {
        sc: secondary.tone(quiet),
        osc: roles.on.getArgb(ground),
        // The rules would give text on the accent a softer tone than at the usual contrast.
        p: accents.primaryPalette.tone(dark ? Math.max(accentTones[contrast], tones.p) : tones.p),
        op: accents.primaryPalette.tone(dark ? 0 : 100),
      }) };
  return Object.fromEntries([
    ...roleNames.map((role) => [role, own[role] ?? roles[role].getArgb(groundNames.includes(role) ? ground : accents)] as const),
    ...statusNames.map((role) => [role, status[role]] as const),
  ].map(([role, color]) => [role, hexFromArgb(color).toUpperCase()])) as Palette;
}
