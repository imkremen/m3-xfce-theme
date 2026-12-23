import { overlay } from '../core/colour.ts';
import { opaque, type Theme } from '../core/design.ts';

/**
 * The surfaces by the names that Material has for their roles, for templates made for matugen. They come from the design,
 * so a theme of any style has them; what the design does not tell apart has the same colour here.
 */
export function materialRoles({ surfaces: c, parts }: Theme): Record<string, string> {
  const chosen = parts.row.selected!.rest;
  return {
    source_color: c.accent, surface_tint: c.accent,
    primary: c.accent, on_primary: c.onAccent, primary_container: c.highlight, on_primary_container: c.onHighlight,
    secondary: c.accent, on_secondary: c.onAccent, secondary_container: opaque(chosen.bg!), on_secondary_container: chosen.fg ?? c.text,
    tertiary: c.visited, on_tertiary: c.list, tertiary_container: c.track, on_tertiary_container: c.text,
    error: c.error, on_error: c.onError, error_container: c.error, on_error_container: c.onError,
    background: c.base, on_background: c.text, surface: c.base, on_surface: c.text, surface_variant: c.track, on_surface_variant: c.dim,
    surface_dim: c.base, surface_bright: c.dialog,
    surface_container_lowest: c.list, surface_container_low: c.window, surface_container: c.raised, surface_container_high: c.dialog, surface_container_highest: c.track,
    inverse_surface: c.tooltip, inverse_on_surface: c.onTooltip, inverse_primary: c.highlight,
    outline: c.outline, outline_variant: c.line, shadow: '#000000', scrim: '#000000',
  };
}

/**
 * colours.json: the surfaces of the theme by their names, as #RRGGBB, for programs that read no theme of a toolkit, and
 * the colours of a terminal. steps.py keeps the one of the theme in use at ~/.local/share/onecoat/colours.json. The names
 * are those of the design, so a new surface only adds a line; `format` changes only when a line changes its meaning or
 * goes away. `colors` has the form that `matugen --import-json` reads.
 */
export function coloursJson(theme: Theme): string {
  const { name, mode, highContrast, surfaces, terminal } = theme;
  const colors = Object.fromEntries(Object.entries(materialRoles(theme)).map(([role, color]) => [role, { [mode]: { color }, default: { color } }]));
  return `${JSON.stringify({ format: 1, name, mode, highContrast, colours: surfaces, terminal, colors }, null, 1)}\n`;
}

/** The same theme as a scheme of tinted-theming, for templates made for base16. */
export function base16({ name, style, mode, surfaces: c, terminal }: Theme): string {
  const [, red, green, yellow, blue, magenta, cyan] = terminal as [string, string, string, string, string, string, string];
  const palette = [c.list, c.raised, c.track, c.dim, c.dim, c.text, c.text, terminal[15]!, red, overlay(red, yellow, 0.5), yellow, green, cyan, blue, magenta, overlay(red, yellow, 0.25)];
  return `system: "base16"
name: "${name}"
author: "Onecoat, ${style}"
variant: "${mode}"
palette:
${palette.map((color, i) => `  base0${i.toString(16).toUpperCase()}: "${color}"\n`).join('')}`;
}
