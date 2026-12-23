import { contrast } from '../core/colour.ts';
import { disabledText, opaque, unfocusedSelection, type Surfaces, type Theme } from '../core/design.ts';
import { box, each, edge, fade, height, look, marker, paint, square } from './emit.ts';

export function header(theme: Theme): string {
  // apply.sh and restore.sh know our files by "NAME: generated from #" in this line.
  return `/* ${theme.name}: generated from ${theme.origin}. Changes made here are lost when the theme is made again. */\n`;
}

/** Named colours that applications look up. */
export function namedColors(theme: Theme): string {
  const c = theme.surfaces;
  const chosen = theme.parts.row.selected!.rest;
  const names: Record<string, string> = {
    theme_bg_color: c.window,
    theme_fg_color: c.text,
    theme_base_color: c.list,
    theme_text_color: c.text,
    theme_selected_bg_color: opaque(chosen.bg!),
    theme_selected_fg_color: chosen.fg!,
    theme_unfocused_bg_color: c.window,
    theme_unfocused_fg_color: c.text,
    theme_unfocused_base_color: c.list,
    theme_unfocused_text_color: c.text,
    theme_unfocused_selected_bg_color: unfocusedSelection(theme),
    theme_unfocused_selected_fg_color: c.text,
    insensitive_bg_color: c.window,
    insensitive_fg_color: disabledText(theme, c.window),
    insensitive_base_color: c.list,
    borders: c.line,
    unfocused_borders: c.line,
    link_color: c.accentText,
    warning_color: c.warning,
    error_color: c.error,
    success_color: c.success,
  };
  return defineColors(names);
}

export function defineColors(named: Record<string, string>): string {
  return `${Object.entries(named).map(([k, v]) => `@define-color ${k} ${v};`).join('\n')}\n`;
}

/** Outlines for controls that otherwise differ from the window only by their fill. */
function highContrastCss(c: Surfaces): string {
  return `
/* High contrast */
button.text-button:not(.flat), entry, spinbutton { box-shadow: inset 0 0 0 1px ${c.outline}; }
scale trough, progressbar trough, levelbar trough { box-shadow: 0 0 0 1px ${c.outline}; }
row:selected, notebook > header tab:checked { box-shadow: inset 0 0 0 1px ${c.outline}; }
`;
}

/** Where an item gets another text colour under the pointer, everything in it does. Usual pictures cannot change theirs. */
export function hoverText({ parts }: Theme, item: string): string {
  if (!parts.menuItem.hover.fg) return '';
  return `${each(item, ' accelerator')}, ${each(item, ' label')} { color: inherit; }\n${each(item, ' image')} { -gtk-icon-style: symbolic; color: inherit; }\n`;
}

/** Rules whose nodes and properties are identical in GTK 3 and GTK 4. */
export function commonCss(theme: Theme): string {
  const c = theme.surfaces;
  const part = theme.parts;
  const t = theme.metrics;
  const border = `1px solid ${c.line}`;
  const { side, offset } = theme.windowButtons;
  // The usual outline of a check mark can disappear on the colour of a selected row.
  const chosen = part.cell.selected!.rest;
  const lostMarks = contrast(c.outline, opaque(chosen.bg!)) < 2 && part.check.selected!.rest.bg === chosen.bg;
  return `
/* Surfaces */
.background { background-color: ${c.window}; color: ${c.text}; }
.view, textview text, iconview { background-color: ${c.list}; color: ${c.text}; }
.dim-label, .subtitle { color: ${c.dim}; }
.error { color: ${c.error}; }
.warning { color: ${c.warning}; }
.success { color: ${c.success}; }
.accent { color: ${c.accentText}; }
.title { font-weight: 500; }
.caption { font-size: ${t.captionSize}px; }
selection { background-color: ${c.highlight}; color: ${c.onHighlight}; }
separator { min-width: 1px; min-height: 1px; background-color: ${c.line}; }
frame > border, .frame { border: ${border}; border-radius: ${t.buttonRadius}px; }
/* A frame that a program wants without an outline: only the label and the content. */
frame > border.flat, .frame.flat, frame.flat { border: none; border-radius: 0; }
link, button.link { color: ${c.accentText}; }

/* Buttons */
button {
  ${box(part.button)}
  min-width: 0;
  background-image: none;
  box-shadow: none;
  text-shadow: none;
  font-weight: ${t.weight};
  ${fade(t.motion.fast, 'background-color', 'color')}
}
${look('button', part.button)}
${look('button:checked, button.suggested-action', part.primaryButton)}
${look('button.destructive-action', part.dangerButton)}
${look('button.flat', part.flatButton)}
${look('toolbar button, .toolbar button, headerbar button, .titlebar button, button.titlebutton', part.barButton)}
${look('.linked > button, .outlined', part.outlinedButton)}
${look('button.flat:checked, toolbar button:checked, .toolbar button:checked, headerbar button:checked, .titlebar button:checked, .linked > button:checked', part.barButton.selected!)}
${look('headerbar button.suggested-action, .titlebar button.suggested-action', part.primaryButton)}
${look('headerbar button.destructive-action, .titlebar button.destructive-action', part.dangerButton)}
/* A normal icon has the fixed colour of text and would vanish on such a button; a symbolic one takes the colour of the button. */
button:checked image, button.suggested-action image, button.destructive-action image { -gtk-icon-style: symbolic; }
button.image-button { ${square(part.button, t.control)} padding: 0; }
button.image-button.text-button { min-width: 0; ${height(t.control, 3, edge(part.button))} padding: 3px ${t.buttonPadding}px 3px ${t.itemPadding}px; }
.linked > button, .outlined { ${box(part.outlinedButton)} }
.linked:not(.vertical) > button:not(:first-child) { border-left-width: 0; border-top-left-radius: 0; border-bottom-left-radius: 0; }
.linked:not(.vertical) > button:not(:last-child) { border-top-right-radius: 0; border-bottom-right-radius: 0; }
.linked.vertical > button:not(:first-child) { border-top-width: 0; border-top-left-radius: 0; border-top-right-radius: 0; }
.linked.vertical > button:not(:last-child) { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
button:disabled { opacity: ${t.disabled}; }
button:disabled label, button:disabled image { opacity: 1; }

/* Fields */
entry, spinbutton { ${box(part.field)} background-image: none; caret-color: ${c.accentText}; box-shadow: none; }
${look('entry, spinbutton', part.field)}
/* A spin button has buttons inside, so pressing them does not change the whole field. */
spinbutton:active { ${paint(part.field.hover)} }
entry.error, spinbutton.error { box-shadow: inset 0 0 0 ${t.focusWidth}px ${c.error}; }
entry:disabled, spinbutton:disabled { opacity: ${t.disabled}; }
entry image { color: ${c.dim}; }
entry progress { background-color: transparent; border-bottom: 2px solid ${c.accent}; }
spinbutton { padding: 0 0 0 ${t.fieldPadding}px; ${height(t.control, 0, edge(part.field))} }
spinbutton entry, spinbutton entry:hover, spinbutton entry:active { padding: 0;${part.field.border ? ' border: none;' : ''} background-color: transparent; box-shadow: none; }
${look('spinbutton button', part.barButton)}
spinbutton button { ${square(part.button, t.control - 2 * edge(part.field))} padding: 0; border-radius: ${t.fieldRadius}px; }

/* Check box and radio button */
checkbutton, radiobutton { ${height(part.checkRow.height)} padding: 0 ${part.checkRow.padding[1]}px; }
check, radio { min-width: ${t.mark}px; ${height(t.mark)} margin: 4px; padding: 0; border: none; background-image: none; ${fade(t.motion.fast, 'background-color')} }
check { border-radius: ${part.check.radius}px; }
radio { border-radius: ${part.radio.radius}px; }
${look('check', part.check)}${look('radio', part.radio)}
check:checked, check:indeterminate { box-shadow: none; }
${look('check:checked, check:indeterminate', part.check.selected!)}${look('radio:checked, radio:indeterminate', part.radio.selected!)}
check:checked { -gtk-icon-source: -gtk-scaled(url("assets/check.png"), url("assets/check@2.png")); }
radio:checked { -gtk-icon-source: -gtk-scaled(url("assets/radio.png"), url("assets/radio@2.png")); }
check:indeterminate { -gtk-icon-source: -gtk-scaled(url("assets/dash.png"), url("assets/dash@2.png")); }
radio:indeterminate { -gtk-icon-source: -gtk-scaled(url("assets/dash-accent.png"), url("assets/dash-accent@2.png")); }
checkbutton:disabled, radiobutton:disabled { opacity: ${t.disabled}; }

/* Switch: two sliders of 16 + 2 * 3 px give a width of 44 px */
switch { border: none; border-radius: ${part.switch.radius}px; background-image: none; ${fade(t.motion.normal, 'background-color')} }
switch, switch image { color: transparent; }
switch slider { min-width: ${t.switch.handle}px; ${height(t.switch.handle)} margin: ${(t.switch.height - t.switch.handle) / 2}px ${t.switch.margin}px; border: none; border-radius: ${part.switchHandle.radius}px; background-image: none; box-shadow: none; ${fade(t.motion.normal, 'background-color')} }
${look('switch', part.switch)}
switch:checked { box-shadow: none; }
${look('switch:checked', part.switch.selected!)}${look('switch slider', part.switchHandle)}${look('switch:checked slider', part.switchHandle.selected!)}
${t.switch.grown ? `switch:hover slider { min-width: ${t.switch.grown}px; min-height: ${t.switch.grown}px; margin: ${(t.switch.height - t.switch.grown) / 2}px ${t.switch.margin - (t.switch.grown - t.switch.handle) / 2}px; border-radius: ${t.switch.grown / 2}px; }\n` : ''}switch:disabled { opacity: ${t.disabled}; }

/* Slider, progress, scrolling */
scale { ${height(t.control)} min-width: ${t.control}px; padding: 0; }
scale trough { min-height: ${t.track}px; min-width: ${t.track}px; border: none; border-radius: ${t.track / 2}px; background-image: none; background-color: ${c.track}; }
scale.horizontal trough { margin: ${(t.control - t.track) / 2}px ${t.mark / 2}px; }
scale.vertical trough { margin: ${t.mark / 2}px ${(t.control - t.track) / 2}px; }
scale highlight, scale fill { border: none; min-height: ${t.track}px; min-width: ${t.track}px; border-radius: ${t.track / 2}px; background-image: none; background-color: ${c.accent}; }
scale slider { min-width: ${t.mark}px; min-height: ${t.mark}px; margin: -${(t.mark - t.track) / 2}px; border: none; border-radius: ${part.slider.radius}px; background-image: none; box-shadow: none; }
${look('scale slider', part.slider)}
scale marks { color: ${c.dim}; font-size: ${t.captionSize}px; }
scale:disabled { opacity: ${t.disabled}; }
progressbar { font-size: ${t.captionSize}px; color: ${c.dim}; }
progressbar trough, progressbar progress { border: none; border-radius: ${t.track / 2}px; background-image: none; }
progressbar trough { background-color: ${c.track}; }
progressbar progress { background-color: ${c.accent}; }
progressbar.horizontal trough, progressbar.horizontal progress { min-height: ${t.track}px; }
progressbar.vertical trough, progressbar.vertical progress { min-width: ${t.track}px; }
levelbar trough { padding: 0; border: none; border-radius: ${t.track / 2}px; background-color: ${c.track}; }
levelbar block { min-width: ${t.track}px; min-height: ${t.track}px; border: none; border-radius: ${t.track / 2}px; background-color: ${c.accent}; }
levelbar block.empty { background-color: transparent; }
levelbar block.low { background-color: ${c.error}; }
scrollbar { background-color: transparent; border: none; }
/* ${t.scroll.bar} px are visible, and the transparent border of the slider widens the area for the mouse to ${t.scroll.area} px. */
scrollbar trough { border-radius: ${t.scroll.area / 2}px; background-color: transparent; }
scrollbar:hover trough { background-color: ${c.raised}; }
scrollbar slider { min-width: ${t.scroll.bar}px; min-height: ${t.scroll.bar}px; margin: 0; border: ${(t.scroll.area - t.scroll.bar) / 2}px solid transparent; border-radius: ${t.scroll.area / 2}px; background-clip: padding-box; }
${look('scrollbar slider', part.scrollbar)}
scrollbar.horizontal slider { min-width: ${t.scroll.length}px; }
scrollbar.vertical slider { min-height: ${t.scroll.length}px; }
scrollbar.overlay-indicator:not(.hovering) trough { background-color: transparent; }
scrollbar.overlay-indicator:not(.hovering):not(.dragging) slider { border-width: 1px; }

/* Title bar of a program window */
headerbar, .titlebar:not(headerbar) {
  min-height: ${t.bar}px;
  padding: 0 ${side === 'right' ? offset : 12}px 0 ${side === 'right' ? 12 : offset}px;
  border: none;
  background-image: none;
  background-color: ${c.raised};
  color: ${c.text};
  box-shadow: none;
}
headerbar:backdrop, .titlebar:not(headerbar):backdrop { background-color: ${c.base}; color: ${c.dim}; }

/* Tabs */
notebook { background-color: ${c.window}; }
notebook > header { padding: 2px 8px; border: none; background-color: ${c.window}; }
notebook > header tab { ${box(part.tab)} background-image: none; font-weight: ${t.weight}; ${fade(t.motion.fast, 'background-color', 'color')} }
notebook > header tab { ${paint(part.tab.rest)} }
notebook > header tab:hover { ${paint(part.tab.hover)} }
notebook > header tab:checked { ${paint(part.tab.selected!.rest)}${marker(part.tab)} }
/* Frame with tabs: the notebook itself draws the background, otherwise the rectangular content would cover the rounded corners. */
notebook.frame > header, notebook.frame > stack:not(:only-child) { background-color: transparent; }
stackswitcher > button { margin: 0; }

/* Lists */
list, listview, .rich-list { background-color: ${c.list}; color: ${c.text}; }
row { ${height(part.row.height)} border-radius: ${part.row.radius}px; }
row.activatable:hover, listview > row:hover { ${paint(part.row.hover)} }
row.activatable:active { ${paint(part.row.pressed)} }
row:selected, row.activatable:selected, listview > row:selected { ${paint(part.row.selected!.rest)}${marker(part.row)} }
row.activatable:selected:hover { ${paint(part.row.selected!.hover)} }
.view:selected, iconview:selected, treeview.view:selected { ${paint(part.cell.selected!.rest)} }
treeview.view:hover { ${paint(part.cell.hover)} }
treeview.view:selected:hover { ${paint(part.cell.selected!.hover)} }
/* A check box in a cell has the class .view, so the background of the selected row would cover its own. */
check.view:checked:selected, check.view:indeterminate:selected, .view check:checked:selected, .view check:indeterminate:selected,
check.view:checked:selected:backdrop, check.view:indeterminate:selected:backdrop, .view check:checked:selected:backdrop, .view check:indeterminate:selected:backdrop { ${paint(part.check.selected!.rest)} }
check.view:selected:not(:checked):not(:indeterminate), radio.view:selected { background-color: transparent; }
${lostMarks ? `check.view:selected, radio.view:selected { box-shadow: inset 0 0 0 ${t.markOutline}px ${chosen.fg}; }
/* In a window without focus the row is grey, and the marks are as usual. */
check.view:selected:backdrop, radio.view:selected:backdrop { ${paint(part.check.rest)} }
check.view:checked:selected:backdrop, check.view:indeterminate:selected:backdrop, radio.view:checked:selected:backdrop { ${paint({ ...part.radio.selected!.rest, shadows: [] })} }\n` : ''}/* What is disabled fades once: labels inside parts that are already faded have full opacity. */
label:disabled, image:disabled, progressbar:disabled, levelbar:disabled { opacity: ${t.disabled}; }
${['checkbutton', 'radiobutton', 'entry', 'spinbutton', 'scale', 'menuitem', 'modelbutton', 'switch', 'label', 'progressbar'].map((n) => `${n}:disabled label, ${n}:disabled image`).join(', ')} { opacity: 1; }
.view:disabled, treeview.view:disabled, textview text:disabled { color: ${disabledText(theme, c.list)}; }
rubberband, .rubberband { border: 1px solid ${c.accent}; background-color: alpha(${c.accent}, 0.2); }
/* A check box in a cell has the class .view too, but keeps its own background. */
.sidebar, placessidebar { background-color: ${c.window}; border: none; }
.sidebar list, .sidebar .view:not(check):not(radio), placessidebar list { background-color: ${c.window}; }
.sidebar .view:not(check):not(radio):selected { ${paint(part.sidebarRow.selected!.rest)} }
/* In a window without focus the selection is grey. The pair of colours is the same as in a field, so its contrast is checked. */
row:selected:backdrop, row.activatable:selected:backdrop, listview > row:selected:backdrop,
.view:selected:backdrop, iconview:selected:backdrop, treeview.view:selected:backdrop, .sidebar .view:not(check):not(radio):selected:backdrop { ${paint(part.cell.inactive!.rest)} }
row.activatable:selected:backdrop:hover, treeview.view:selected:backdrop:hover { ${paint(part.cell.inactive!.hover)} }
statusbar { font-size: ${t.captionSize}px; color: ${c.dim}; }
paned > separator { min-width: 1px; min-height: 1px; background-color: ${c.line}; background-image: none; }
toolbar { padding: 6px 8px; border: none; background-color: ${c.window}; }
expander { min-width: 16px; min-height: 16px; }
/* A stopped spinner is invisible. */
@keyframes m3-spin { to { -gtk-icon-transform: rotate(1turn); } }
/* The first rule draws nothing. Without any rule of the kind ".x :state" GTK 3 does not notice that a spinner was switched on later, and it stays invisible. */
.m3-none :hover { opacity: 1; }
spinner { opacity: 0; background: none; -gtk-icon-source: -gtk-icontheme("process-working-symbolic"); }
spinner:checked { opacity: 1; animation: m3-spin 1s linear infinite; }
spinner:checked:disabled { opacity: ${t.disabled}; }

/* Messages */
infobar { ${paint(part.barButton.selected!.rest)} }
infobar.warning { background-color: ${c.warningBand}; color: ${c.onWarningBand}; }
infobar.error { background-color: ${c.error}; color: ${c.onError}; }
infobar > revealer > box { padding: 6px 12px; background-color: transparent; color: inherit; }
/* Buttons on the bar take the colour of its text: their own colour could vanish on it. */
infobar button, infobar button.flat { ${part.button.border ? 'border-color: transparent; ' : ''}background-color: transparent; color: inherit; }
infobar button.text-button { box-shadow: inset 0 0 0 1px currentColor; }
infobar button:hover { background-color: alpha(currentColor, ${t.hover}); }
infobar button:active { background-color: alpha(currentColor, ${t.pressed}); }
.app-notification { padding: 12px; border: ${border}; border-radius: ${t.windowRadius}px; background-color: ${c.raised}; color: ${c.text}; }
${theme.highContrast ? highContrastCss(c) : ''}`;
}
