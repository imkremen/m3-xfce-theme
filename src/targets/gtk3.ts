import { disabledText, type PartName, type Theme } from '../core/design.ts';
import { commonCss, defineColors, header, hoverText, namedColors } from './css.ts';
import { gtk3Programs } from './gtk3-programs.ts';
import { gtk3Xfce } from './gtk3-xfce.ts';
import { box, cellProgress, cssColor, errorFocus, focus, look, paint, square, windowButtons } from './emit.ts';
import { formsCss } from './forms.ts';

export function gtk3Css(theme: Theme): string {
  const t = theme.metrics;
  const c = theme.surfaces;
  const part = theme.parts;
  const mark = (selector: string, name: PartName): string => focus(3, selector, part[name], theme);
  const titled = (name: string): string => `headerbar button.titlebutton.${name}, .titlebar button.titlebutton.${name}`;
  // The names of libadwaita, as GTK 4 has them: Firefox takes the accent from the last two, the portal of Xfce from the first.
  const accents = defineColors({ accent_color: c.accentText, accent_bg_color: c.accent, accent_fg_color: c.onAccent });
  return `${header(theme)}${namedColors(theme)}${accents}
/* GTK 3 draws the outline only when the keyboard is used. */
* {
  outline-color: ${c.focus};
  outline-style: solid;
  outline-width: ${t.focusWidth}px;
  outline-offset: ${t.focusOffset}px;
  -gtk-outline-radius: ${t.fieldRadius}px;
  -gtk-secondary-caret-color: ${c.accentText};
}
${commonCss(theme)}
/* Focus */
${mark('button', 'button')}
/* The title bar can be no higher than a button and cuts an outline outside it. */
${focus(3, 'headerbar button', { ...part.barButton, focus: -t.focusWidth }, theme)}
${mark('checkbutton, radiobutton', 'checkRow')}
/* GTK draws the focus of a switch around the handle, and the focus of a slider around the track. */
${mark('switch slider', 'switchHandle')}
/* The number next to it does not touch the handle: GTK 3 ignores the margins of the number itself. */
scale.horizontal trough { margin: ${(t.control - t.track) / 2}px ${t.mark / 2 + t.halo}px; }
switch:checked slider { outline-color: ${c.onAccent}; }
scale trough { outline-offset: 4px; -gtk-outline-radius: 8px; }
${mark('expander title', 'expander')}
${mark('.linked > button', 'outlinedButton')}
/* The middle buttons of a row have square corners, a single button in .linked has its focus outside. */
.linked:not(.vertical) > button:not(:first-child) { -gtk-outline-top-left-radius: 3px; -gtk-outline-bottom-left-radius: 3px; }
.linked:not(.vertical) > button:not(:last-child) { -gtk-outline-top-right-radius: 3px; -gtk-outline-bottom-right-radius: 3px; }
${mark('.linked > button:only-child', 'button')}
/* The scroll arrows at the ends of the address bar (Thunar and the file chooser): the program gives them a fixed narrow width. */
.path-bar > button.location-button:first-child, .path-bar > button.location-button:last-child, .path-bar > button.slider-button { padding-left: 0; padding-right: 0; }
${mark('row, flowboxchild', 'row')}
${mark('notebook > header tab', 'tab')}
${mark('menuitem', 'menubarItem')}
${mark('menu menuitem, .menu menuitem, modelbutton.flat', 'menuItem')}
${mark('treeview, iconview, .view', 'cell')}
${mark('entry, spinbutton', 'field')}
${errorFocus(':focus', theme)}
spinbutton entry:focus { box-shadow: none; }

/* Drop-down list: an outlined button */
${look('combobox button, filechooserbutton button', part.dropdown)}
combobox button, filechooserbutton button { ${box(part.dropdown)} }
combobox entry { border-top-right-radius: 0; border-bottom-right-radius: 0; }
combobox entry + button, combobox .linked > button:not(:first-child) { border-top-left-radius: 0; border-bottom-left-radius: 0; }
/* A list with a field: the field and the button look like one filled field. */
combobox .linked > entry + button { ${box(part.fieldButton)} border-top-left-radius: 0; border-bottom-left-radius: 0; }
${look('combobox .linked > entry + button', part.fieldButton)}
combobox arrow { min-width: 16px; min-height: 16px; -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }
spinbutton.vertical { padding: 0; }
spinbutton.vertical entry { min-height: ${t.control}px; }

/* Menu */
menubar, .menubar { padding: 0 6px; background-color: ${c.window}; color: ${c.text}; }
menubar > menuitem { ${box(part.menubarItem)} }
menubar > menuitem:hover { ${paint(part.menubarItem.hover)} }
menu, .menu, .context-menu { ${box(part.menu)} ${paint(part.menu.rest)} }
menu menuitem, .menu menuitem { ${box(part.menuItem)} min-width: ${t.control}px; }
menu menuitem:hover, .menu menuitem:hover { ${paint(part.menuItem.hover)} }
menu menuitem:active, .menu menuitem:active { ${paint(part.menuItem.pressed)} }
menuitem:disabled { opacity: ${t.disabled}; }
${hoverText(theme, 'menu menuitem:hover, .menu menuitem:hover')}menu separator, .menu separator { min-height: 1px; margin: 5px 8px; background-color: ${c.line}; }
menuitem accelerator { font-size: ${t.captionSize}px; color: ${c.dim}; }
menuitem check, menuitem radio { margin: 0 8px 0 0; }
menuitem arrow { min-width: 16px; min-height: 16px; -gtk-icon-source: -gtk-icontheme("pan-end-symbolic"); }
menuitem arrow:dir(rtl) { -gtk-icon-source: -gtk-icontheme("pan-end-symbolic-rtl"); }
menu > arrow { min-height: 16px; background-color: ${cssColor(part.menu.rest.bg!)}; }
/* GTK leaves room for the arrows at the very edge, so they go over the padding of the menu and not over an item. */
menu > arrow.top { margin-top: -${t.menuPadding}px; -gtk-icon-source: -gtk-icontheme("pan-up-symbolic"); }
menu > arrow.bottom { margin-bottom: -${t.menuPadding}px; -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }

/* Tooltip, popover, dialog */
tooltip { ${box(part.tooltip)} font-size: ${t.captionSize}px; }
tooltip.background { ${paint(part.tooltip.rest)} }
tooltip.background.csd { background-color: transparent; }
tooltip.csd > decoration { border-radius: ${part.tooltip.radius}px; background-color: ${c.tooltip}; }
tooltip * { background-color: transparent; color: ${c.onTooltip}; }
popover, popover.background { ${box(part.menu)} ${paint(part.menu.rest)} }
${look('modelbutton.flat', part.menuItem)}
modelbutton.flat { ${box(part.menuItem)} }
.dialog-action-area { padding: 12px; }

placessidebar .sidebar-icon:dir(ltr) { padding-right: 8px; }
placessidebar .sidebar-icon:dir(rtl) { padding-left: 8px; }

/* The frame of windows with their own title bar */
/* The background of a menu window shows at the corners outside the rounding, so it is transparent. */
.csd.popup, window.popup.csd { background-color: transparent; }
decoration { border-radius: ${t.windowRadius}px ${t.windowRadius}px 0 0; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.32); margin: 12px; }
.solid-csd decoration, .maximized decoration, .fullscreen decoration, .tiled decoration { border-radius: 0; margin: 0; box-shadow: none; }
.csd.popup decoration, tooltip.csd decoration { border-radius: ${t.menuRadius}px; margin: 4px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.25); }
.csd .titlebar { border-radius: ${t.windowRadius}px ${t.windowRadius}px 0 0; }
/* GTK draws the background of a window below its title bar, so rounding would cut two notches there. Only libhandy puts the title bar inside. */
.background.csd.unified { border-radius: ${t.windowRadius}px ${t.windowRadius}px 0 0; }
/* A title bar of several parts is one surface: the outer one draws it with its round corners. */
.titlebar headerbar { border-radius: 0; border-color: transparent; background-color: transparent; background-image: none; }
.background.csd.maximized, .background.csd.fullscreen, .background.csd.tiled, .background.solid-csd { border-radius: 0; }
.maximized .titlebar, .fullscreen .titlebar, .tiled .titlebar { border-radius: 0; }
/* The frames that Cinnamon draws: it adds a shadow itself, and puts the state on the node, where the rules above do not see it. */
.ssd decoration { margin: 0; box-shadow: 0 0 0 1px ${c.line}; }
.ssd decoration.maximized, .ssd decoration.tiled { border-radius: 0; box-shadow: none; }
button.titlebutton { ${square(part.button, t.control)} padding: 0; }
${windowButtons(theme, 'headerbar button.titlebutton, .titlebar button.titlebutton', { close: titled('close'), minimize: titled('minimize'), maximize: titled('maximize') })}

/* Tables and tabs */
treeview.view { border-color: ${c.line}; -GtkTreeView-vertical-separator: 6; }
treeview.view header button { ${box(part.columnHeader)} font-size: ${t.captionSize}px; }
${look('treeview.view header button', part.columnHeader)}
treeview.view.expander { -gtk-icon-source: -gtk-icontheme("pan-end-symbolic"); color: ${c.dim}; }
treeview.view.expander:checked { -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }
${cellProgress(theme)}
expander arrow { min-width: 16px; min-height: 16px; -gtk-icon-source: -gtk-icontheme("pan-end-symbolic"); }
expander arrow:checked { -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }
/* Calendar: the selected day, the names of days, the days of neighbouring months */
calendar { padding: 4px; border: 1px solid ${c.line}; border-radius: ${part.cell.radius}px; background-color: ${c.list}; color: ${c.text}; }
/* GTK writes the day at the top of its cell, so the ground ends below it earlier. */
calendar:selected { border-style: solid; border-color: transparent; border-width: 0 0 6px; background-clip: padding-box; border-radius: ${part.cell.radius}px / ${part.cell.radius}px ${part.cell.radius}px ${part.cell.radius + 6}px ${part.cell.radius + 6}px; ${paint(part.cell.selected!.rest)} }
calendar.header { border: none; border-radius: 0; background-color: transparent; }
calendar.button { background-color: transparent; color: ${c.dim}; }
calendar.button:hover { color: ${c.text}; }
calendar.highlight { background-color: transparent; color: ${c.dim}; }
calendar:indeterminate { color: ${disabledText(theme, c.list)}; }
notebook > stack:not(:only-child) { background-color: ${c.window}; }

/* GTK itself adds a border to a viewport inside scroll bars, and the outline doubles. */
viewport.frame { border: none; border-radius: 0; }
frame > notebook { background-color: transparent; }
notebook.frame > stack > .frame, notebook.frame > stack > frame > border { border: none; border-radius: 0; }

/* A scroll bar without buttons at its ends */
scrollbar {
  -GtkScrollbar-has-backward-stepper: false;
  -GtkScrollbar-has-forward-stepper: false;
}
/* So that the rounded bottom corner of the window does not cut the slider */
scrollbar.vertical { padding: 2px 0 8px; }
statusbar frame > border, statusbar .frame, statusbar.frame { border: none; }
/* GTK 3 draws dots on a separator; the content of lists covers the rounded corners of the frame */
paned > separator { -gtk-icon-source: none; }
scrolledwindow.frame { border-radius: 0; }

${formsCss(3, theme)}${gtk3Programs(theme)}${gtk3Xfce(theme)}`;
}
