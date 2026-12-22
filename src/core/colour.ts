type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

/** Paint `top` over `base` with the given opacity, as GTK does, in sRGB. Above 1 it goes past `top`, up to black or white. */
export function overlay(base: string, top: string, opacity: number): string {
  const a = toRgb(base);
  const b = toRgb(top);
  return `#${a
    .map((v, i) => Math.min(255, Math.max(0, Math.round(v + (b[i]! - v) * opacity))).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG 2.2: normal text (AA), text of the high contrast themes (AAA), outlines of controls (1.4.11). */
export const minimum = { text: 4.5, textHigh: 7, outline: 3 } as const;

/** The weakest step from `from` towards `to` that still stands out from `from` by the given contrast. */
export function visibleFrom(from: string, to: string, wanted: number): string {
  for (let step = 0.05; step < 1; step += 0.05) {
    const color = overlay(from, to, step);
    if (contrast(from, color) >= wanted) return color;
  }
  return to;
}
