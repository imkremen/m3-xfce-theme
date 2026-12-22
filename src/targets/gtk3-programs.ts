import type { Theme } from '../core/design.ts';
import { flood } from './emit.ts';

/** Rules for single programs, where the common ones do not work. */
export function gtk3Programs({ parts: part }: Theme): string {
  const chosen = part.cell.selected!;
  const grey = part.cell.inactive!;
  return `/* Thunar множить виділений значок на background-color (без фокуса на колір стану :active),
   і темні кольори роблять його чорним. Тому колір білий, а видиме тло малює градієнт. */
.standard-view .view:selected, .sidebar .view:not(check):not(radio):selected { ${flood(chosen.rest.bg)} }
/* Без фокуса клітинку малює сам Thunar кольором theme_unfocused_selected_bg_color, а стиль дає лише
   прямокутник під підписом, тому він прозорий. Колір лишається білим, бо на нього множиться значок. */
.standard-view .view:active, .standard-view .view:selected:backdrop { background-color: rgba(255, 255, 255, 0); background-image: none; }
/* Catfish робить тло всіх клітинок бічної панелі прозорим, тому позначений прапорець малює градієнт. */
.sidebar check.view:checked, .sidebar check.view:indeterminate { background-image: linear-gradient(${part.check.selected!.rest.bg}, ${part.check.selected!.rest.bg}); }
.sidebar .view:not(check):not(radio):active { ${flood(grey.rest.bg)} }
.standard-view .view:selected:hover, .sidebar .view:not(check):not(radio):selected:hover { ${flood(chosen.hover.bg)} }
.sidebar .view:not(check):not(radio):selected:backdrop { ${flood(grey.rest.bg)} }

`;
}
