import { opaque, type Theme } from '../core/design.ts';

/** A scheme for GtkSourceView: Mousepad, Xed, gedit, GNOME Text Editor. Its id is the same for every theme. */
export function sourceView(theme: Theme): string {
  const { surfaces: c, terminal, parts, metrics } = theme;
  const [, red, green, yellow, blue, magenta, cyan] = terminal;
  const styles: [name: string, attributes: Record<string, string>][] = [
    ['text', { foreground: c.text, background: c.list }],
    ['selection', { foreground: c.onHighlight, background: c.highlight }],
    ['selection-unfocused', { foreground: parts.cell.inactive!.rest.fg ?? c.text, background: opaque(parts.cell.inactive!.rest.bg!) }],
    ['cursor', { foreground: c.accentText }],
    ['current-line', { background: opaque({ color: c.text, alpha: metrics.hover / 2, over: c.list }) }],
    ['line-numbers', { foreground: c.dim, background: c.list }],
    ['current-line-number', { foreground: c.text, background: c.list }],
    ['draw-spaces', { foreground: c.line }],
    ['background-pattern', { background: opaque({ color: c.text, alpha: 0.03, over: c.list }) }],
    ['right-margin', { foreground: c.line, background: c.line }],
    ['bracket-match', { foreground: c.accentText, bold: 'true' }],
    ['bracket-mismatch', { foreground: c.error, underline: 'single' }],
    ['search-match', { foreground: c.onWarningBand, background: c.warningBand }],
    ['def:comment', { foreground: c.dim, italic: 'true' }],
    ['def:shebang', { foreground: c.dim, bold: 'true' }],
    ['def:constant', { foreground: cyan! }],
    ['def:string', { foreground: green! }],
    ['def:special-char', { foreground: cyan! }],
    ['def:identifier', { foreground: blue! }],
    ['def:function', { foreground: blue! }],
    ['def:statement', { foreground: magenta!, bold: 'true' }],
    ['def:type', { foreground: yellow! }],
    ['def:preprocessor', { foreground: red! }],
    ['def:error', { foreground: c.error, underline: 'error' }],
    ['def:warning', { foreground: c.warning, underline: 'error' }],
    ['def:note', { foreground: c.accentText, bold: 'true' }],
    ['def:net-address', { foreground: c.accentText, underline: 'single' }],
    ['def:link-text', { foreground: c.accentText }],
    ['def:link-destination', { foreground: c.dim, underline: 'single' }],
    ['def:heading', { foreground: blue!, bold: 'true' }],
    ['def:emphasis', { italic: 'true' }],
    ['def:strong-emphasis', { bold: 'true' }],
    ['def:list-marker', { foreground: magenta!, bold: 'true' }],
    ['def:inline-code', { foreground: green! }],
    ['def:preformatted-section', { foreground: green! }],
    ['def:insertion', { foreground: green! }],
    ['def:deletion', { foreground: red! }],
    ['diff:added-line', { foreground: green! }],
    ['diff:removed-line', { foreground: red! }],
    ['diff:changed-line', { foreground: yellow! }],
    ['diff:location', { foreground: cyan! }],
    ['xml:tags', { foreground: magenta! }],
    ['xml:attribute-name', { foreground: yellow! }],
    ['xml:namespace', { foreground: cyan! }],
  ];
  const rows = styles.map(([name, attributes]) => `  <style name="${name}" ${Object.entries(attributes).map(([key, value]) => `${key}="${value}"`).join(' ')}/>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- ${theme.name}: generated from ${theme.origin}. -->
<style-scheme id="onecoat" name="Onecoat" version="1.0">
  <description>${theme.style}, ${theme.origin}</description>
${rows.join('\n')}
</style-scheme>
`;
}
