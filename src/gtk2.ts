import { colors, disabledText, opaque, parts, visibleFrom, type Paint, type Parts, type Theme } from './components.ts';
import { rc, rcColors } from './emit.ts';
import { sizes } from './tokens.ts';

/**
 * GTK 2 theme. On MX Linux the Qt 6 programs take their colours and widgets from it.
 * Selection is primary, not the container colour as in GTK 3: MX Tools also writes text in that colour.
 */
export function gtk2Rc(theme: Theme): string {
  const t = sizes(theme.density);
  const c = colors(theme);
  const part: Parts = parts(theme);
  const off = disabledText(theme, c.window);
  const disabled: Paint = { bg: c.window, fg: off };
  const chosen = part.primaryButton.rest;
  // Murrine paints empty and disabled checkboxes with shades of bg[NORMAL], not with border_colors.
  // It can only darken, so a dark theme starts from a brighter colour than the outline has to be.
  const light = theme.mode === 'light';
  const markBox = light ? c.track : visibleFrom(c.window, c.text, t.outlineContrast * 1.5);
  const scheme = Object.entries({
    bg_color: c.window,
    fg_color: c.text,
    base_color: c.list,
    text_color: c.text,
    selected_bg_color: c.accent,
    selected_fg_color: c.onAccent,
    tooltip_bg_color: c.tooltip,
    tooltip_fg_color: c.onTooltip,
    link_color: c.accent,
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
  return `# ${theme.name}: згенеровано з ${theme.seed}, режим ${theme.mode}, палітра ${theme.variant}. Не редагувати вручну.
gtk-color-scheme = "${scheme}"
gtk-auto-mnemonics = 1

style "default" {
  xthickness = 1
  ythickness = 1
  GtkButton::default-border = {0, 0, 0, 0}
  GtkButton::child-displacement-x = 0
  GtkButton::child-displacement-y = 0
  GtkWidget::focus-line-width = 1
  GtkWidget::link-color = "${c.accent}"
  GtkWidget::visited-link-color = "${theme.palette.t}"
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
${rcColors({ ...part.row, pressed: chosen, selected: part.primaryButton }, disabled, 'base')}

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
    focus_color = "${c.accent}"
    border_colors = {"${c.line}", "${c.line}"}`)}
}

style "button" {
${rc({ ...part.button, selected: undefined }, { bg: c.raised, fg: off })}
${engine(`roundness = ${part.button.radius}`)}
}

style "toolbutton" {
${rc({ ...part.barButton, padding: [2, 6, 6], pressed: part.barButton.selected!.rest, selected: undefined }, disabled)}
}

style "entry" {
${rc({ ...part.field, hover: {}, pressed: chosen }, disabled, 'base')}
}

style "check" {
  bg[NORMAL] = "${markBox}"
  bg[PRELIGHT] = "${c.window}"
  base[NORMAL] = "${c.window}"
  base[PRELIGHT] = "${opaque(part.checkRow.hover.bg!)}"
  text[NORMAL] = "${part.check.selected!.rest.bg}"
  text[PRELIGHT] = "${part.check.selected!.rest.bg}"
${engine(`roundness = ${part.check.radius}`, light ? 1 : 0.5)}
}

style "scrollbar" {
  bg[NORMAL] = "${part.scrollbar.rest.bg}"
  bg[PRELIGHT] = "${part.scrollbar.hover.bg}"
  bg[ACTIVE] = "${c.window}"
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
widget_class "*<GtkToolbar>*<GtkButton>" style "toolbutton"
widget_class "*<GtkTreeView>*<GtkButton>*" style "header"
widget "gtk-tooltip*" style "tooltip"
`;
}
