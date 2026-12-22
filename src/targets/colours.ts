import type { Theme } from '../core/design.ts';

/**
 * colours.json: the surfaces of the theme by their names, as #RRGGBB, for programs that read no theme of a toolkit.
 * apply.sh keeps the one of the theme in use at ~/.local/share/onecoat/colours.json. The names are those of the design,
 * so a new surface only adds a line; `format` changes only when a line changes its meaning or goes away.
 */
export function coloursJson({ name, mode, highContrast, surfaces }: Theme): string {
  return `${JSON.stringify({ format: 1, name, mode, highContrast, colours: surfaces }, null, 1)}\n`;
}
