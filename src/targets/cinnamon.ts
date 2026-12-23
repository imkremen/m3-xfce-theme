import { menuLine, opaque, plainBorder, type Colour, type Look, type Paint, type Part, type Theme } from '../core/design.ts';
import { header } from './css.ts';

/**
 * cinnamon/cinnamon.css: the panel, menus, notifications, Alt+Tab and the rest of the Cinnamon shell, which draws them
 * with St, its own toolkit. Window frames come from the GTK 3 theme (muffin reads its CSS), so they need nothing here.
 * St reads CSS of its own: no alpha() of GTK, no outline, no min-height on most boxes, so this target has its own
 * small translator instead of emit.ts.
 * Not seen on a running Cinnamon yet: the class names follow its default theme and the one of oomox-gtk-theme.
 */

/** St knows rgba(), not the alpha() of GTK. */
const colour = (color: Colour): string => {
  if (typeof color === 'string') return color;
  if (color.alpha === 0) return 'transparent';
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.color.slice(at, at + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${Number(color.alpha.toFixed(3))})`;
};

function paint({ bg, fg, border }: Paint, ground: string): string {
  const line = border && plainBorder(border, ground);
  return [bg && `background-color: ${colour(bg)};`, fg && `color: ${fg};`, line && `border-color: ${line};`].filter(Boolean).join(' ');
}

/** Rest, hover and pressed of a part under the selectors, and checked where the part has a selected look. */
function look(selector: string, part: Part | Look, ground: string, checked = ''): string {
  const states = (suffix: string): string => selector.split(',').map((one) => one.trim() + suffix).join(', ');
  const rules = [`${selector} { ${paint(part.rest, ground)} }`, `${states(':hover')} { ${paint(part.hover, ground)} }`, `${states(':active')} { ${paint(part.pressed, ground)} }`];
  const chosen = 'selected' in part ? part.selected : undefined;
  if (chosen && checked) rules.push(`${checked} { ${paint(chosen.rest, ground)} }`);
  return rules.join('\n');
}

/** Size and shape, as far as St has them. */
function box(part: Part): string {
  const [y, right, left] = part.padding;
  const line = part.border ? plainBorder(part.border, 'transparent') : undefined;
  return `padding: ${y}px ${right}px ${y}px ${left}px; border-radius: ${part.radius}px; border: ${line ? `1px solid ${line}` : '0'};`;
}

export function cinnamonCss(theme: Theme): string {
  const { surfaces: c, metrics: t, parts: part } = theme;
  const chosen = part.row.selected!.rest;
  const menuGround = opaque(part.menu.rest.bg!);
  // St draws a border along the whole side, so the mark is as wide as the button.
  const mark = (color: string): string => `border-bottom: ${t.indicator.thickness}px solid ${color}; padding-bottom: ${Math.max(0, t.indicator.inset - t.indicator.thickness)}px;`;
  return `${header(theme)}
stage { font-size: ${t.textSize}px; color: ${c.text}; }

/* Panels: one for each side of the screen; their border has a single colour. */
.panel-top, .panel-bottom, .panel-left, .panel-right { background-color: ${c.raised}; color: ${c.text}; }
.panel-top { border-bottom: 1px solid ${c.line}; }
.panel-bottom { border-top: 1px solid ${c.line}; }
.panel-left { border-right: 1px solid ${c.line}; }
.panel-right { border-left: 1px solid ${c.line}; }
.applet-box { padding: 0 6px; border-radius: ${t.panel.radius}px; color: ${c.text}; transition-duration: ${t.motion.fast}ms; }
${look('.applet-box', part.barButton, c.raised, '.applet-box:checked')}
.applet-label { color: ${c.text}; }
.applet-separator-line { width: 1px; background-color: ${c.line}; }

/* Window list: a mark below the button, as on the Xfce panel. */
.window-list-item-box, .grouped-window-list-item-box { padding: 0 8px; border-radius: ${t.panel.radius}px; transition-duration: ${t.motion.fast}ms; }
${look('.window-list-item-box, .grouped-window-list-item-box', part.barButton, c.raised)}
.grouped-window-list-item-box:active, .window-list-item-box:active { ${mark(c.dim)} }
.window-list-item-box:focus, .grouped-window-list-item-box:focus { ${paint(part.barButton.selected!.rest, c.raised)} ${mark(c.accent)} }

/* Menus of applets and context menus */
.popup-menu-boxpointer { -arrow-border-radius: ${part.menu.radius}px; -arrow-background-color: ${menuGround}; -arrow-border-width: 1px; -arrow-border-color: ${menuLine(part.menu)}; -arrow-base: 0; -arrow-rise: 0; }
.popup-menu, .menu { color: ${c.text}; }
.popup-menu-content { padding: ${t.menuPadding}px 0; }
.popup-menu-item { ${box(part.menuItem)} spacing: 8px; }
.popup-menu-item:active { ${paint(part.menuItem.hover, menuGround)} }
.popup-menu-item:insensitive { color: ${c.dim}; }
.popup-separator-menu-item { height: 1px; margin: 5px 8px; background-color: ${c.line}; }
.popup-sub-menu { background-color: ${c.window}; border-radius: ${part.menuItem.radius}px; }

/* Main menu */
.menu-favorites-box, .menu-applications-outer-box, .menu-categories-box { padding: 4px; }
.menu-favorites-box { background-color: ${c.window}; border-radius: ${part.menu.radius}px; }
.menu-category-button, .menu-application-button, .menu-favorites-button, .menu-places-button { ${box(part.row)} color: ${c.text}; }
.menu-category-button-hover, .menu-category-button:hover, .menu-favorites-button:hover, .menu-places-button:hover { ${paint(part.row.hover, menuGround)} }
.menu-category-button-selected, .menu-application-button-selected { ${box(part.row)} ${paint(chosen, menuGround)} }
#menu-search-entry, StEntry { ${box(part.field)} ${paint(part.field.rest, menuGround)} caret-color: ${c.accentText}; selection-background-color: ${c.highlight}; selected-color: ${c.onHighlight}; }
#menu-search-entry:focus, StEntry:focus { border: 1px solid ${c.focus}; }
StEntry StLabel.hint-text { color: ${c.dim}; }

/* Calendar */
.calendar { padding: 8px; }
.calendar-day-base { border-radius: ${part.check.radius * 4}px; color: ${c.text}; }
.calendar-day-base:hover { ${paint(part.flatButton.hover, menuGround)} }
.calendar-day-heading, .calendar-other-month-day { color: ${c.dim}; }
.calendar-today { ${paint({ bg: c.accent, fg: c.onAccent }, menuGround)} font-weight: bold; }

/* Dialogs and buttons */
.modal-dialog { padding: 24px; border: 1px solid ${c.line}; border-radius: ${t.windowRadius}px; background-color: ${c.dialog}; color: ${c.text}; }
.modal-dialog-button, .notification-button, .dialog-button { ${box(part.button)} transition-duration: ${t.motion.fast}ms; }
${look('.modal-dialog-button, .notification-button, .dialog-button', part.button, c.dialog)}
.modal-dialog-button:default { ${box(part.primaryButton)} }
${look('.modal-dialog-button:default', part.primaryButton, c.dialog)}
.modal-dialog-button:insensitive { color: ${c.dim}; }

/* Notifications, tooltips, on-screen messages */
#notification { padding: 12px; border: 1px solid ${c.line}; border-radius: ${t.windowRadius}px; background-color: ${c.raised}; color: ${c.text}; }
#notification .notification-body { color: ${c.dim}; }
.tooltip { ${box(part.tooltip)} ${paint(part.tooltip.rest, c.window)} }
.osd-window { padding: 16px; border-radius: ${t.windowRadius}px; background-color: ${c.raised}; color: ${c.text}; }
.osd-window .level { height: ${t.track}px; border-radius: ${t.track / 2}px; background-color: ${c.track}; }
.osd-window .level-bar { border-radius: ${t.track / 2}px; background-color: ${c.accent}; }

/* Alt+Tab and workspaces */
.switcher-list { padding: 12px; border: 1px solid ${c.line}; border-radius: ${t.windowRadius}px; background-color: ${c.raised}; color: ${c.text}; }
.switcher-list .item-box { padding: 8px; border-radius: ${part.row.radius}px; }
.switcher-list .item-box:selected { ${paint(chosen, c.raised)} }
.workspace-switcher .ws-switcher-box { margin: 3px 1px; border-radius: ${part.check.radius}px; background-color: ${c.track}; }
.workspace-switcher .ws-switcher-box:outlined { background-color: ${c.accent}; }

/* Scroll bars */
StScrollBar { padding: 2px; }
StScrollBar StBin#trough { border-radius: ${t.scroll.bar}px; background-color: transparent; }
StScrollBar StButton#vhandle, StScrollBar StButton#hhandle { border-radius: ${t.scroll.bar}px; background-color: ${c.outline}; }
StScrollBar StButton#vhandle:hover, StScrollBar StButton#hhandle:hover { background-color: ${c.dim}; }

/* Desklets */
.desklet { color: ${c.text}; }
.desklet-with-borders { padding: 12px; border: 1px solid ${c.line}; border-radius: ${t.windowRadius}px; background-color: ${c.raised}; }
.desklet-header { padding: 6px 12px; border-radius: ${t.windowRadius}px ${t.windowRadius}px 0 0; background-color: ${c.base}; }
`;
}
