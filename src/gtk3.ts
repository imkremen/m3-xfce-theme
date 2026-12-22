import { colors, disabledOpacity, disabledText, parts, type Parts, type Theme } from './components.ts';
import { commonCss, header, namedColors } from './css.ts';
import { box, focus, height, look, paint } from './emit.ts';
import { sizes, tokens } from './tokens.ts';

export function gtk3Css(theme: Theme): string {
  const t = sizes(theme.density);
  const c = colors(theme);
  const part: Parts = parts(theme);
  const mark = (selector: string, name: keyof Parts): string => focus(3, selector, part[name], c.accent);
  const chosen = part.cell.selected!;
  const grey = part.cell.inactive!;
  // Thunar multiplies icons by the background colour, so the visible colour is an image.
  const flood = (color: unknown): string => `background-color: #FFFFFF; background-image: linear-gradient(${color}, ${color});`;
  // Mark of a window button: below it, on a vertical panel beside it. The clear part keeps it off the rounded edge, which would cut it.
  const indicator = (color: unknown, length: number, vertical = false): string => {
    const inset = t.indicator.inset;
    const depth = inset + t.indicator.thickness;
    return `background-image: linear-gradient(to ${vertical ? 'right' : 'top'}, transparent ${inset}px, ${color} ${inset}px); background-repeat: no-repeat; ` +
      `background-position: ${vertical ? '0 50%' : '50% 100%'}; background-size: ${vertical ? `${depth}px ${length}px` : `${length}px ${depth}px`};`;
  };
  return `${header(theme)}${namedColors(theme)}
/* GTK 3 малює контур лише під час керування з клавіатури. */
* {
  outline-color: ${c.accent};
  outline-style: solid;
  outline-width: ${t.focusWidth}px;
  outline-offset: ${t.focusOffset}px;
  -gtk-outline-radius: ${t.fieldRadius}px;
  -gtk-secondary-caret-color: ${c.accent};
}
${commonCss(theme)}
/* Фокус */
${mark('button', 'button')}
/* Рядок заголовка буває не вищий за кнопку й обрізає контур зовні. */
${focus(3, 'headerbar button', { ...part.barButton, focus: -t.focusWidth }, c.accent)}
${mark('checkbutton, radiobutton', 'checkRow')}
/* GTK малює фокус тумблера навколо кружка, а фокус повзунка навколо доріжки. */
${mark('switch slider', 'switchHandle')}
/* Число поруч не торкається кружка: відступів самого числа GTK 3 не враховує. */
scale.horizontal trough { margin: ${(t.control - t.track) / 2}px ${t.mark / 2 + t.halo}px; }
switch:checked slider { outline-color: ${c.onAccent}; }
scale trough { outline-offset: 4px; -gtk-outline-radius: 8px; }
${mark('expander title', 'expander')}
${mark('.linked > button', 'outlinedButton')}
/* Середні кнопки ряду мають прямі кути, окрема кнопка в .linked має фокус зовні. */
.linked:not(.vertical) > button:not(:first-child) { -gtk-outline-top-left-radius: 3px; -gtk-outline-bottom-left-radius: 3px; }
.linked:not(.vertical) > button:not(:last-child) { -gtk-outline-top-right-radius: 3px; -gtk-outline-bottom-right-radius: 3px; }
${mark('.linked > button:only-child', 'button')}
/* Стрілки прокрутки по краях адресного рядка (Thunar і вибір файлів): програма дає їм сталу вузьку ширину. */
.path-bar > button.location-button:first-child, .path-bar > button.location-button:last-child, .path-bar > button.slider-button { padding-left: 0; padding-right: 0; }
${mark('row, flowboxchild', 'row')}
${mark('notebook > header tab', 'tab')}
${mark('menuitem', 'menubarItem')}
${mark('menu menuitem, .menu menuitem, modelbutton.flat', 'menuItem')}
${mark('treeview, iconview, .view', 'cell')}
${mark('entry, spinbutton', 'field')}
spinbutton entry:focus { box-shadow: none; }

/* Випадний список: контурна кнопка */
${look('combobox button, filechooserbutton button', part.dropdown)}
combobox button, filechooserbutton button { ${box(part.dropdown)} }
combobox entry { border-top-right-radius: 0; border-bottom-right-radius: 0; }
combobox entry + button, combobox .linked > button:not(:first-child) { border-top-left-radius: 0; border-bottom-left-radius: 0; }
/* Список із полем: поле й кнопка мають вигляд одного заповненого поля. */
combobox .linked > entry + button { ${box(part.fieldButton)} border-top-left-radius: 0; border-bottom-left-radius: 0; }
${look('combobox .linked > entry + button', part.fieldButton)}
combobox arrow { min-width: 16px; min-height: 16px; -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }
spinbutton.vertical { padding: 0; }
spinbutton.vertical entry { min-height: ${t.control}px; }

/* Меню */
menubar, .menubar { padding: 0 6px; background-color: ${c.window}; color: ${c.text}; }
menubar > menuitem { ${box(part.menubarItem)} }
menubar > menuitem:hover { ${paint(part.menubarItem.hover)} }
menu, .menu, .context-menu { ${box(part.menu)} ${paint(part.menu.rest)} }
menu menuitem, .menu menuitem { ${box(part.menuItem)} min-width: ${t.control}px; }
menu menuitem:hover, .menu menuitem:hover { ${paint(part.menuItem.hover)} }
menu menuitem:active, .menu menuitem:active { ${paint(part.menuItem.pressed)} }
menuitem:disabled { opacity: ${disabledOpacity(theme)}; }
menu separator, .menu separator { min-height: 1px; margin: 5px 8px; background-color: ${c.line}; }
menuitem accelerator { font-size: ${t.captionSize}px; color: ${c.dim}; }
menuitem check, menuitem radio { margin: 0 8px 0 0; }
menuitem arrow { min-width: 16px; min-height: 16px; -gtk-icon-source: -gtk-icontheme("pan-end-symbolic"); }
menuitem arrow:dir(rtl) { -gtk-icon-source: -gtk-icontheme("pan-end-symbolic-rtl"); }
menu > arrow { min-height: 16px; background-color: ${c.raised}; }
menu > arrow.top { -gtk-icon-source: -gtk-icontheme("pan-up-symbolic"); }
menu > arrow.bottom { -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }

/* Підказка, спливне вікно, діалог */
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

/* Рамка вікон із власним заголовком */
/* Тло вікна меню видно в кутах поза заокругленням, тому воно прозоре. */
.csd.popup, window.popup.csd { background-color: transparent; }
decoration { border-radius: ${t.windowRadius}px ${t.windowRadius}px 0 0; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.32); margin: 12px; }
.solid-csd decoration, .maximized decoration, .fullscreen decoration, .tiled decoration { border-radius: 0; margin: 0; box-shadow: none; }
.csd.popup decoration, tooltip.csd decoration { border-radius: ${t.menuRadius}px; margin: 4px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.25); }
.csd headerbar:first-child, .csd .titlebar:not(headerbar) { border-radius: ${t.windowRadius}px ${t.windowRadius}px 0 0; }
.background.csd:not(.popup) { border-radius: ${t.windowRadius}px ${t.windowRadius}px 0 0; }
.background.csd.maximized, .background.csd.fullscreen, .background.csd.tiled, .background.solid-csd { border-radius: 0; }
.maximized headerbar:first-child, .fullscreen headerbar, .tiled headerbar { border-radius: 0; }
button.titlebutton { min-width: ${t.control}px; ${height(t.control)} padding: 0; }
${look('headerbar button.titlebutton.close, .titlebar button.titlebutton.close', part.closeButton)}

/* Таблиці й вкладки */
treeview.view { border-color: ${c.line}; -GtkTreeView-vertical-separator: 6; }
treeview.view header button { ${box(part.columnHeader)} font-size: ${t.captionSize}px; }
${look('treeview.view header button', part.columnHeader)}
treeview.view.expander { -gtk-icon-source: -gtk-icontheme("pan-end-symbolic"); color: ${c.dim}; }
treeview.view.expander:checked { -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }
treeview.view.progressbar { border-radius: 2px; background-color: ${c.accent}; color: ${c.onAccent}; }
treeview.view.trough { border-radius: 2px; background-color: ${c.track}; }
expander arrow { min-width: 16px; min-height: 16px; -gtk-icon-source: -gtk-icontheme("pan-end-symbolic"); }
expander arrow:checked { -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }
/* Календар: вибраний день, назви днів, дні сусідніх місяців */
calendar { padding: 4px; border: 1px solid ${c.line}; border-radius: ${part.cell.radius}px; background-color: ${c.list}; color: ${c.text}; }
calendar:selected { border-radius: ${part.cell.radius}px; ${paint(part.cell.selected!.rest)} }
calendar.header { border: none; border-radius: 0; background-color: transparent; }
calendar.button { background-color: transparent; color: ${c.dim}; }
calendar.button:hover { color: ${c.text}; }
calendar.highlight { background-color: transparent; color: ${c.dim}; }
calendar:indeterminate { color: ${disabledText(theme, c.list)}; }
notebook > stack:not(:only-child) { background-color: ${c.window}; }

/* GTK сам додає рамку до viewport усередині смуг прокрутки, і контур подвоюється. */
viewport.frame { border: none; border-radius: 0; }
frame > notebook { background-color: transparent; }
notebook.frame > stack > .frame, notebook.frame > stack > frame > border { border: none; border-radius: 0; }

/* Смуга прокрутки без кнопок на кінцях */
scrollbar {
  -GtkScrollbar-has-backward-stepper: false;
  -GtkScrollbar-has-forward-stepper: false;
}
/* Щоб нижній заокруглений кут вікна не зрізав повзунок */
scrollbar.vertical { padding: 2px 0 8px; }
statusbar frame > border, statusbar .frame, statusbar.frame { border: none; }
/* GTK 3 малює на роздільнику крапки; вміст списків перекриває заокруглені кути рамки */
paned > separator { -gtk-icon-source: none; }
scrolledwindow.frame { border-radius: 0; }

/* Thunar множить виділений значок на background-color (без фокуса на колір стану :active),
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

/* Панель XFCE. Зовнішні плагіни живуть у власних вікнах з тим самим класом,
   тому рамка чи заокруглення панелі з'явилися б навколо кожного з них. */
.xfce4-panel.background { border: none; border-radius: 0; background-color: ${c.raised}; color: ${c.text}; }
${look('.xfce4-panel button, .xfce4-panel button.flat', part.barButton)}
.xfce4-panel button { min-width: ${tokens.control}px; ${height(tokens.control)} padding: 0 4px; border: none; border-radius: ${tokens.buttonRadius}px; }
${look('.xfce4-panel button:checked, .xfce4-panel .tasklist button:checked', part.barButton.selected!)}
.xfce4-panel .tasklist button { padding: 0 10px; }
/* docklike дає своїм кнопкам ці класи; власні позначки плагіна робить прозорими apply.sh --panel. */
.xfce4-panel .tasklist button, #docklike-plugin button.open_group { ${indicator(c.dim, t.indicator.running)} }
.xfce4-panel .tasklist button:checked, #docklike-plugin button.active_group { ${indicator(c.accent, t.indicator.active)} }
#docklike-plugin.vertical button.open_group { ${indicator(c.dim, t.indicator.running, true)} }
#docklike-plugin.vertical button.active_group { ${indicator(c.accent, t.indicator.active, true)} }
${look('.xfce4-panel button#whiskermenu-button, .xfce4-panel button#applicationmenu-button', part.menuButton)}
${look('.xfce4-panel button#whiskermenu-button:checked, .xfce4-panel button#applicationmenu-button:checked', part.menuButton.selected!)}
.xfce4-panel button#whiskermenu-button { padding: 0 8px; }

/* Перемикач робочих столів малює мініатюри цими кольорами */
wnck-pager { background-color: ${c.track}; color: ${c.text}; }
wnck-pager:selected { ${paint(chosen.rest)} }

/* Whisker Menu. Його вікно непрозоре: заокруглення в CSS дало б чорні кути, тому кути робить picom. */
#whiskermenu-window { padding: 12px; border: none; border-radius: 0; background-color: ${c.raised}; }
#whiskermenu-window entry { ${height(t.bar, 2)} border-radius: ${t.bar / 2}px; }
#whiskermenu-window treeview.view, #whiskermenu-window iconview, #whiskermenu-window scrolledwindow { background-color: ${c.window}; }
#whiskermenu-window treeview.view:selected, #whiskermenu-window iconview:selected { ${paint(chosen.rest)} }

#whiskermenu-window scrolledwindow, #whiskermenu-window .frame, #whiskermenu-window frame > border { border: none; }
${look('#whiskermenu-window button', part.barButton)}
${look('#whiskermenu-window button:checked', part.barButton.selected!)}

/* Робочий стіл, сповіщення */
XfdesktopIconView.view { background-color: transparent; color: #FFFFFF; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8); border-radius: ${t.fieldRadius}px; }
/* Стільниця майже завжди без фокуса, тож сірий колір вікон без фокуса їй не підходить. */
XfdesktopIconView.view:selected, XfdesktopIconView.view:active, XfdesktopIconView.view:selected:backdrop { ${flood(chosen.rest.bg)} color: ${chosen.rest.fg}; text-shadow: none; }
#XfceNotifyWindow { padding: 12px; border: 1px solid ${c.line}; border-radius: ${t.windowRadius}px; background-color: ${c.raised}; color: ${c.text}; }
#XfceNotifyWindow label#summary { font-weight: 500; }
`;
}
