import { minimum, visibleFrom } from '../core/colour.ts';
import { disabledText, opaque, sharedSelection, type Look, type Paint, type Theme } from '../core/design.ts';
import { rc, rcBorder, rcColors } from './emit.ts';

/**
 * GTK 2 theme. On MX Linux the Qt 6 programs take their colours and widgets from it.
 * Styles for paths that begin with GtkWindow.GtkFixed are only for Qt: it keeps its hidden samples of
 * GTK widgets there. Qt has one background for lists, text areas and fields and one selection colour.
 */
export function gtk2Rc(theme: Theme): string {
  const t = theme.metrics;
  const c = theme.surfaces;
  const part = theme.parts;
  const off = disabledText(theme, c.window);
  const disabled: Paint = { bg: c.window, fg: off };
  const chosen = sharedSelection(theme);
  const selection: Look = { rest: chosen, hover: {}, pressed: {} };
  // Murrine paints empty and disabled checkboxes with shades of bg[NORMAL], not with border_colors.
  // It can only darken, so a dark theme starts from a brighter colour than the outline has to be.
  const light = theme.mode === 'light';
  const markBox = light ? c.track : visibleFrom(c.window, c.text, minimum.outline * 1.5);
  const scheme = Object.entries({
    bg_color: c.window,
    fg_color: c.text,
    base_color: c.list,
    text_color: c.text,
    selected_bg_color: c.accent,
    selected_fg_color: c.onAccent,
    tooltip_bg_color: c.tooltip,
    tooltip_fg_color: c.onTooltip,
    link_color: c.accentText,
  }).map(([name, value]) => `${name}:${value}`).join('\\n');
  const engine = (body: string, contrast = 0) => `  engine "murrine" {
    animation = FALSE
    contrast = ${contrast.toFixed(1)}
    glazestyle = 0
    glowstyle = 0
    gradient_shades = {1.0, 1.0, 1.0, 1.0}
    highlight_shade = 1.0
    lightborder_shade = 1.0
    lightborderstyle = 0
    reliefstyle = 0
    shadow_shades = {1.0, 1.0}
    trough_shades = {1.0, 1.0}
    ${body}
  }`;
  return `# ${theme.name}: generated from ${theme.origin}. Changes made here are lost when the theme is made again.
gtk-color-scheme = "${scheme}"
gtk-auto-mnemonics = 1

style "default" {
  xthickness = 1
  ythickness = 1
  GtkButton::default-border = {0, 0, 0, 0}
  GtkButton::child-displacement-x = 0
  GtkButton::child-displacement-y = 0
  GtkWidget::focus-line-width = 1
  GtkWidget::link-color = "${c.accentText}"
  GtkWidget::visited-link-color = "${c.visited}"
  GtkCheckButton::indicator-size = ${t.mark}
  GtkCheckMenuItem::indicator-size = 14
  GtkScrollbar::has-backward-stepper = 0
  GtkScrollbar::has-forward-stepper = 0
  GtkScrollbar::slider-width = ${t.scroll.area}
  GtkScrollbar::min-slider-length = ${t.scroll.length}
  GtkScrollbar::trough-border = 1
  GtkMenuBar::internal-padding = 0
  GtkMenuBar::shadow-type = GTK_SHADOW_NONE
  GtkToolbar::shadow-type = GTK_SHADOW_NONE
  GtkStatusbar::shadow-type = GTK_SHADOW_NONE
  GtkTreeView::even-row-color = "${c.list}"
  GtkTreeView::odd-row-color = "${c.list}"

${rcColors({ ...part.menubarItem, pressed: { bg: c.raised }, selected: part.primaryButton }, disabled)}
${rcColors({ ...part.row, pressed: chosen, selected: selection }, disabled, 'base')}

${engine(`roundness = ${part.field.radius}
    border_shades = {1.0, 1.0}
    focusstyle = 2
    menubarstyle = 0
    menubaritemstyle = 0
    menuitemstyle = 0
    menustyle = 0
    scrollbarstyle = 0
    separatorstyle = 0
    toolbarstyle = 0
    focus_color = "${c.focus}"
    border_colors = {"${c.line}", "${c.line}"}`)}
}

/* Qt draws the focus of a label and the ground of the default button with the sample of a window: the shape has to match the button. */
style "window" {
${engine(`roundness = ${part.button.radius}`)}
}

/* The focus outline of a button in Qt has to go around it, not as a second outline inside. */
style "qtbutton" {
  GtkWidget::interior-focus = 0
  GtkWidget::focus-line-width = 1
  GtkWidget::focus-padding = 0
}

/* The double arrow of a list is 3 px high otherwise. */
style "combo" {
${engine('arrowstyle = 2')}
}

style "button" {
${rc({ ...part.button, selected: undefined }, { bg: c.raised, fg: off })}
${engine(`roundness = ${part.button.radius}${rcBorder(part.button)}`)}
}

style "toolbutton" {
${rc({ ...part.barButton, padding: [2, 6, 6], pressed: part.barButton.selected!.rest, selected: undefined }, disabled)}
}

style "entry" {
  GtkWidget::interior-focus = 0
  GtkWidget::focus-line-width = ${t.focusWidth}
  GtkWidget::focus-line-pattern = ""
${rc({ ...part.field, hover: {}, pressed: chosen }, disabled, 'base')}
}

style "check" {
  bg[NORMAL] = "${markBox}"
  bg[PRELIGHT] = "${c.window}"
  base[NORMAL] = "${c.window}"
  base[PRELIGHT] = "${opaque(part.checkRow.hover.bg!)}"
  text[NORMAL] = "${part.check.selected!.rest.fg}"
  text[PRELIGHT] = "${part.check.selected!.rest.fg}"
${engine(`roundness = ${part.check.radius}`, light ? 1 : 0.5)}
}

style "scrollbar" {
  bg[NORMAL] = "${c.window}"
  bg[PRELIGHT] = "${c.window}"
  bg[ACTIVE] = "${c.window}"
  bg[INSENSITIVE] = "${c.window}"
  bg[SELECTED] = "${part.scrollbar.rest.bg}"
${engine(`colorize_scrollbar = TRUE
    roundness = ${part.scrollbar.radius}
    border_colors = {"${c.window}", "${c.window}"}`)}
}

/* The selected row of a list, as in GTK 3. */
style "list" {
${rcColors({ ...part.row, rest: { bg: c.list, fg: c.text }, pressed: part.row.inactive!.rest }, disabled, 'base')}
}

/* The focus of a field in Qt is only inside: it draws an outer one unevenly and covers the cursor with it. */
/* The samples of Qt: lists, texts and fields have one background there, and programs also write in the colour of the selection. */
style "qt" {
  GtkWidget::interior-focus = 1
${rcColors({ ...part.row, rest: { bg: c.list, fg: c.text }, hover: {}, pressed: chosen, selected: selection }, { bg: c.window, fg: off }, 'base')}
}

style "range" {
  bg[NORMAL] = "${part.slider.rest.bg}"
  bg[PRELIGHT] = "${part.slider.rest.bg}"
  bg[ACTIVE] = "${c.track}"
  bg[SELECTED] = "${c.accent}"
  bg[INSENSITIVE] = "${off}"
  fg[PRELIGHT] = "${c.onAccent}"
  fg[SELECTED] = "${c.onAccent}"
}

style "notebook" {
  xthickness = 4
  ythickness = 4
  bg[ACTIVE] = "${c.raised}"
}

style "menu" {
  xthickness = 1
  ythickness = 4
  bg[NORMAL] = "${part.menu.rest.bg}"
  bg[INSENSITIVE] = "${part.menu.rest.bg}"
}

style "menuitem" {
${rc({ ...part.menuItem, hover: part.menuItem.selected!.rest }, { bg: c.raised })}
${engine(`roundness = ${part.menuItem.radius}`)}
}

/* murrine draws the line of a separator in a shade of the background of the item. */
style "separator" {
  bg[NORMAL] = "${c.line}"
}

style "header" {
${rc({ ...part.columnHeader, rest: { bg: c.raised, fg: c.dim } }, { bg: c.raised })}
}

style "tooltip" {
${rc(part.tooltip, {})}
}

class "GtkWidget" style "default"
class "GtkButton" style "button"
class "GtkEntry" style "entry"
class "GtkSpinButton" style "entry"
class "GtkCheckButton" style "check"
class "GtkRadioButton" style "check"
class "GtkScrollbar" style "scrollbar"
class "GtkScale" style "range"
class "GtkProgressBar" style "range"
class "GtkNotebook" style "notebook"
widget_class "*<GtkMenu>*" style "menu"
widget_class "*<GtkMenuItem>*" style "menuitem"
widget_class "*<GtkSeparatorMenuItem>*" style "separator"
widget_class "*<GtkToolbar>*<GtkButton>" style "toolbutton"
widget_class "*<GtkTreeView>*<GtkButton>*" style "header"
widget_class "GtkWindow" style "window"
widget_class "GtkWindow.GtkFixed.GtkButton" style "qtbutton"
widget_class "*<GtkComboBox>*" style "combo"
widget_class "*<GtkTreeView>" style "list"
${['GtkEntry', 'GtkSpinButton', 'GtkTreeView'].map((name) => `widget_class "GtkWindow.GtkFixed.${name}" style "qt"`).join('\n')}
widget "gtk-tooltip*" style "tooltip"
`;
}
