import type { Paint, Theme } from '../core/design.ts';
import { flood } from './emit.ts';

/** Rules for single programs, where the common ones do not work. */
export function gtk3Programs({ parts: part }: Theme): string {
  const chosen = part.cell.selected!;
  const beside = part.sidebarRow.selected!;
  // The same rule for both, unless a style wants them to differ.
  const both = (state: string, one: Paint, other: Paint): string => {
    const [files, places] = [`.standard-view .view:selected${state}`, `.sidebar .view:not(check):not(radio):selected${state}`];
    return one.bg === other.bg ? `${files}, ${places} { ${flood(one.bg)} }` : `${files} { ${flood(one.bg)} }\n${places} { ${flood(other.bg)} }`;
  };
  const grey = part.cell.inactive!;
  return `/* Thunar множить виділений значок на background-color (без фокуса на колір стану :active),
   і темні кольори роблять його чорним. Тому колір білий, а видиме тло малює градієнт. */
${both('', chosen.rest, beside.rest)}
/* Без фокуса клітинку малює сам Thunar кольором theme_unfocused_selected_bg_color, а стиль дає лише
   прямокутник під підписом, тому він прозорий. Колір лишається білим, бо на нього множиться значок. */
.standard-view .view:active, .standard-view .view:selected:backdrop { background-color: rgba(255, 255, 255, 0); background-image: none; }
/* Catfish робить тло всіх клітинок бічної панелі прозорим, тому позначений прапорець малює градієнт. */
.sidebar check.view:checked, .sidebar check.view:indeterminate { background-image: linear-gradient(${part.check.selected!.rest.bg}, ${part.check.selected!.rest.bg}); }
.sidebar .view:not(check):not(radio):active { ${flood(grey.rest.bg)} }
${both(':hover', chosen.hover, beside.hover)}
.sidebar .view:not(check):not(radio):selected:backdrop { ${flood(grey.rest.bg)} }

`;
}
