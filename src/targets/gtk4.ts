import { disabledText, menuLine, type PartName, type Surfaces, type Theme } from '../core/design.ts';
import { commonCss, defineColors, header, hoverText, namedColors } from './css.ts';
import { box, cellProgress, cssColor, errorFocus, focus, look, paint, square, windowButtons } from './emit.ts';
import { formsCss } from './forms.ts';

/** Colours read by libadwaita when this file is used as ~/.config/gtk-4.0/gtk.css. */
export function adwaitaColors(c: Surfaces): string {
  const pairs: Record<string, [string, string]> = {
    window: [c.window, c.text],
    view: [c.list, c.text],
    headerbar: [c.raised, c.text],
    sidebar: [c.window, c.text],
    secondary_sidebar: [c.window, c.text],
    card: [c.raised, c.text],
    dialog: [c.dialog, c.text],
    popover: [c.raised, c.text],
    thumbnail: [c.raised, c.text],
    accent: [c.accent, c.onAccent],
    destructive: [c.error, c.onError],
    error: [c.error, c.onError],
    success: [c.success, c.onSuccess],
    warning: [c.warning, c.onWarning],
  };
  const named: Record<string, string> = {
    accent_color: c.accentText,
    destructive_color: c.error,
    error_color: c.error,
    success_color: c.success,
    warning_color: c.warning,
    headerbar_backdrop_color: c.base,
    headerbar_border_color: c.line,
    sidebar_backdrop_color: c.base,
  };
  for (const [name, [bg, fg]] of Object.entries(pairs)) {
    named[`${name}_bg_color`] = bg;
    named[`${name}_fg_color`] = fg;
  }
  return defineColors(named);
}

export function gtk4Css(theme: Theme): string {
  const t = theme.metrics;
  const c = theme.surfaces;
  const part = theme.parts;
  const mark = (selector: string, name: PartName): string => focus(4, selector, part[name], theme);
  const titled = (name: string): string => `headerbar windowcontrols > button.${name}`;
  return `${header(theme)}${namedColors(theme)}${adwaitaColors(c)}${commonCss(theme)}
/* Headings: in per cent, so that they grow with the system font */
${Object.entries(t.headings).map(([name, [size, weight]]) => `.${name} { font-size: ${Math.round((size / t.textSize) * 100)}%; font-weight: ${weight}; }`).join('\n')}

/* Focus */
${mark('button, link', 'button')}
${mark('checkbutton', 'checkRow')}
${mark('switch', 'switch')}
scale:focus-visible > trough > slider { outline: ${t.focusWidth}px solid ${c.focus}; outline-offset: ${part.slider.focus}px; }
checkbutton { border-radius: ${part.checkRow.radius}px; }
expander-widget { border-radius: ${part.expander.radius}px; }
${mark('expander-widget', 'expander')}
.linked > button:focus-visible { outline-offset: ${part.outlinedButton.focus}px; }
flowboxchild { border-radius: ${part.row.radius}px; }
${mark('row, gridview > child, flowboxchild, columnview row', 'row')}
${mark('notebook > header tab', 'tab')}
notebook:focus-visible > header tab:checked { outline: ${t.focusWidth}px solid ${c.focus}; outline-offset: ${part.tab.focus}px; }
${mark('modelbutton', 'menuItem')}
${mark('entry, spinbutton', 'field')}
${errorFocus(':focus-within', theme)}
check, radio { -gtk-icon-size: ${t.mark}px; }
switch > image { min-width: 0; min-height: 0; -gtk-icon-size: 1px; color: transparent; }
entry > text > placeholder, spinbutton > text > placeholder { color: ${c.dim}; }
spinbutton > text { min-width: 28px; background-color: transparent; }

/* Buttons with nested nodes */
menubutton, dropdown, splitbutton { padding: 0; border: none; background: none; }
${look('dropdown > button, combobox > box > button.combo', part.dropdown)}
dropdown > button, combobox > box > button.combo { ${box(part.dropdown)} }
dropdown arrow, menubutton arrow, combobox arrow { min-width: 16px; min-height: 16px; -gtk-icon-size: 16px; -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }

/* The chosen item inside the button is a row for GTK: it has no size and no states of its own. */
${['', ':hover', ':active', ':focus-visible', ':selected'].flatMap((state) => ['row', 'row.activatable'].map((one) => `dropdown > button > box > stack > ${one}${state}`)).join(', ')} { min-height: 0; padding: 0; outline: none; box-shadow: none; background: none; color: inherit; }

/* A list with a field: the field and the button look like one filled field. */
combobox > box.linked > entry { border-top-right-radius: 0; border-bottom-right-radius: 0; }
combobox > box.linked > entry + button.combo { ${box(part.fieldButton)} border-top-left-radius: 0; border-bottom-left-radius: 0; }
${look('combobox > box.linked > entry + button.combo', part.fieldButton)}

/* Menu and tooltip */
popover > contents { ${box(part.menu)} ${paint(part.menu.rest)} box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25); }
popover > arrow { border: 1px solid ${menuLine(part.menu)}; background-color: ${cssColor(part.menu.rest.bg!)}; }
popover.background { background-color: transparent; }
popover listview, popover list { background-color: transparent; }
${look('modelbutton, popover.menu modelbutton', part.menuItem)}
modelbutton { ${box(part.menuItem)} }
modelbutton:selected { ${paint(part.menuItem.hover)} }
modelbutton:disabled { opacity: ${t.disabled}; }
modelbutton arrow { min-width: 16px; min-height: 16px; }
modelbutton arrow.right { -gtk-icon-source: -gtk-icontheme("pan-end-symbolic"); }
modelbutton arrow.left { -gtk-icon-source: -gtk-icontheme("pan-start-symbolic"); }
modelbutton accelerator { font-size: ${t.captionSize}px; color: ${c.dim}; }
${hoverText(theme, 'modelbutton:hover, modelbutton:selected')}popover.menu separator { margin: 5px 8px; }
menubar { padding: 0 6px; background-color: ${c.window}; }
menubar > item { ${box(part.menubarItem)} }
menubar > item:hover, menubar > item:selected { ${paint(part.menubarItem.hover)} }
tooltip { ${box(part.tooltip)} font-size: ${t.captionSize}px; ${paint(part.tooltip.rest)} }
tooltip > contents, tooltip label { background-color: transparent; color: ${c.onTooltip}; }

/* Window */
window.csd { border-radius: ${t.windowRadius}px; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.32); outline: 1px solid ${c.line}; outline-offset: -1px; }
window.csd.maximized, window.csd.fullscreen, window.csd.tiled { border-radius: 0; box-shadow: none; outline: none; }
window.solid-csd { border-radius: 0; }
window.messagedialog { background-color: ${c.dialog}; }
windowcontrols { border-spacing: 0; }
windowcontrols > button { ${square(part.button, t.control)} padding: 0; }
${windowButtons(theme, 'headerbar windowcontrols > button', { close: titled('close'), minimize: titled('minimize'), maximize: titled('maximize') }, (t.bar - theme.windowButtons.height) / 2)}

/* The labels of the marks keep away from the handle, which is wider than the bar. */
scale.horizontal marks.top { margin-bottom: ${(t.mark - t.track) / 2}px; }
scale.horizontal marks.bottom { margin-top: ${(t.mark - t.track) / 2}px; }
scale.vertical marks.top { margin-right: ${(t.mark - t.track) / 2}px; }
scale.vertical marks.bottom { margin-left: ${(t.mark - t.track) / 2}px; }
scale.horizontal value { margin: 0 ${t.halo}px; }

/* Calendar */
calendar { padding: 4px; border: 1px solid ${c.line}; border-radius: ${part.cell.radius}px; background-color: ${c.list}; color: ${c.text}; }
calendar > header { border-bottom: none; }
${look('calendar > header > button, calendar > header > stack > button', part.barButton)}
calendar > header > button { ${square(part.button, 24)} border-color: transparent; }
calendar > grid > label { border-radius: ${part.cell.radius}px; }
calendar > grid > label.day-name, calendar > grid > label.week-number { color: ${c.dim}; font-size: ${t.captionSize}px; }
calendar > grid > label.other-month { color: ${disabledText(theme, c.list)}; }
calendar > grid > label.today { box-shadow: inset 0 0 0 1px ${c.accent}; }
calendar > grid > label.day-number:selected { box-shadow: none; ${paint(part.cell.selected!.rest)} }

/* Tables */
${cellProgress(theme)}
columnview { background-color: ${c.list}; color: ${c.text}; }
columnview > header { background-color: ${c.window}; }
columnview > header > button, treeview.view > header > button { ${box(part.columnHeader)} font-size: ${t.captionSize}px; }
${look('columnview > header > button, treeview.view > header > button', part.columnHeader)}
columnview > listview > row { padding: 0; }
columnview > listview > row > cell { padding: 3px ${t.itemPadding}px; }
gridview { background-color: ${c.list}; color: ${c.text}; }
gridview > child { padding: 4px; border-radius: ${t.buttonRadius}px; }
gridview > child:hover { ${paint(part.row.hover)} }
gridview > child:selected, flowboxchild:selected { ${paint(part.row.selected!.rest)} }
gridview > child:selected:backdrop, flowboxchild:selected:backdrop { ${paint(part.row.inactive!.rest)} }
treeexpander { border-spacing: 4px; }
treeexpander expander, expander-widget expander { min-width: 16px; min-height: 16px; -gtk-icon-size: 16px; -gtk-icon-source: -gtk-icontheme("pan-end-symbolic"); }
treeexpander expander:checked, expander-widget expander:checked { -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); }
${formsCss(4, theme)}`;
}
