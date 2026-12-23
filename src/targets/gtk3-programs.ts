import type { Paint, Theme } from '../core/design.ts';
import { flood } from './emit.ts';

/** Rules for single programs, where the common ones do not work. */
export function gtk3Programs({ parts: part, forms }: Theme): string {
  const chosen = part.cell.selected!;
  const beside = part.sidebarRow.selected!;
  // The same rule for both, unless a style wants them to differ.
  const both = (state: string, one: Paint, other: Paint): string => {
    const [files, places] = [`.standard-view .view:selected${state}`, `.sidebar .view:not(check):not(radio):selected${state}`];
    return one.bg === other.bg ? `${files}, ${places} { ${flood(one.bg)} }` : `${files} { ${flood(one.bg)} }\n${places} { ${flood(other.bg)} }`;
  };
  const grey = part.cell.inactive!;
  return `/* Thunar multiplies a selected icon by background-color (without focus by the colour of the state :active),
   and dark colours make it black. So the colour is white, and a gradient draws the visible background. */
${both('', chosen.rest, beside.rest)}
/* Without focus Thunar itself draws the cell in theme_unfocused_selected_bg_color, and the style gives only
   the rectangle under the label, so it is transparent. The colour stays white, because the icon is multiplied by it. */
.standard-view .view:active, .standard-view .view:selected:backdrop { background-color: rgba(255, 255, 255, 0); background-image: none; }
/* Catfish makes the background of all sidebar cells transparent, so a gradient draws a checked mark. */
${['.sidebar check.view:checked', ...(forms.mixed === 'square' ? [] : ['.sidebar check.view:indeterminate']), ...(part.radio.selected!.rest.bg === part.check.selected!.rest.bg ? ['.sidebar radio.view:checked'] : [])].join(', ')} { background-image: linear-gradient(${part.check.selected!.rest.bg}, ${part.check.selected!.rest.bg}); }
.sidebar .view:not(check):not(radio):active { ${flood(grey.rest.bg)} }
${both(':hover', chosen.hover, beside.hover)}
.sidebar .view:not(check):not(radio):selected:backdrop { ${flood(grey.rest.bg)} }

`;
}
