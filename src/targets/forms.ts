import { opaque, type Theme } from '../core/design.ts';
import { each, height, look, marker, paint, square } from './emit.ts';

/** Rules for the forms in which a style differs from the usual ones. Every rule comes after those that it changes. */
export function formsCss(toolkit: 3 | 4, theme: Theme): string {
  const { surfaces: c, metrics: t, parts: part, forms } = theme;
  const rules: string[] = [];

  if (forms.mixed === 'square') {
    const box = `${paint({ bg: opaque(part.check.rest.bg!), shadows: [{ inset: true, spread: t.markOutline, color: c.accentText }] })}`;
    const inList = ['check.view:indeterminate:selected', '.view check:indeterminate:selected'];
    rules.push(`/* A box that is ticked in part holds a square. */
check:indeterminate, check:indeterminate:hover, check:indeterminate:active, ${[...inList, ...inList.map((one) => `${one}:backdrop`)].join(', ')} { ${box} }`);
  }
  if (forms.menuMarks === 'plain') {
    const boxes = 'menuitem check, menuitem radio, modelbutton check, modelbutton radio';
    const states = ['', ':hover', ':active', ':checked', ':indeterminate', ':checked:hover', ':checked:active', ':indeterminate:hover', ':indeterminate:active'];
    rules.push(`/* In a menu only the tick itself. */
${states.map((state) => each(boxes, state)).join(', ')} { background-color: transparent; background-image: none; box-shadow: none; color: inherit; }
${each(boxes, ':checked')} { -gtk-icon-source: -gtk-icontheme("object-select-symbolic"); }
${each(boxes, ':indeterminate')} { -gtk-icon-source: -gtk-icontheme("list-remove-symbolic"); }`);
  }
  if (forms.popupArrow === 'both') {
    // A list with a field opens below it and keeps the usual arrow.
    const [list, field] = toolkit === 3 ? ['combobox arrow', 'combobox .linked > entry + button arrow'] : ['dropdown arrow, combobox arrow', 'combobox > box.linked > entry + button.combo arrow'];
    rules.push(`/* As a background: a picture as the icon would be stretched to the height of the button. */
${list} { -gtk-icon-source: none; background: -gtk-scaled(url("assets/both.png"), url("assets/both@2.png")) center / 16px 16px no-repeat; }
${field} { -gtk-icon-source: -gtk-icontheme("pan-down-symbolic"); background: none; }`);
  }
  if (forms.progress !== t.track) {
    const [wide, bars] = [forms.progress, ['progressbar', 'levelbar']];
    rules.push(`progressbar trough, progressbar progress, levelbar trough, levelbar block { border-radius: ${wide / 2}px; }
${bars.map((bar) => `${bar}.horizontal trough, ${bar}.horizontal ${bar === 'levelbar' ? 'block' : 'progress'}`).join(', ')} { min-height: ${wide}px; }
${bars.map((bar) => `${bar}.vertical trough, ${bar}.vertical ${bar === 'levelbar' ? 'block' : 'progress'}`).join(', ')} { min-width: ${wide}px; }`);
  }
  if (forms.rail) rules.push(`scale trough { background-color: ${forms.rail}; }`);
  if (forms.knob) rules.push(`scale.horizontal slider { min-width: ${forms.knob}px; }\nscale.vertical slider { min-height: ${forms.knob}px; }`);
  if (forms.scrollRest) {
    // The area for the mouse stays: what the bar loses, its transparent border gets.
    const side = (t.scroll.area - forms.scrollRest) / 2;
    const still = 'scrollbar:not(:hover)';
    rules.push(`/* The bar is a thin line until the pointer comes. */
${still}.vertical slider { min-width: ${forms.scrollRest}px; border-left-width: ${side}px; border-right-width: ${side}px; }
${still}.horizontal slider { min-height: ${forms.scrollRest}px; border-top-width: ${side}px; border-bottom-width: ${side}px; }
scrollbar.overlay-indicator:not(.hovering):not(.dragging) slider { border-width: 1px; }`);
  }
  if (part.tab.hint) rules.push(`notebook > header tab:hover:not(:checked) {${marker({ ...part.tab, marker: part.tab.hint })} }`);
  if (part.tab.marker) {
    const { thickness, length } = part.tab.marker;
    rules.push(`/* Tabs at the side have the line at their side, tabs at the bottom above. */
notebook > header.left tab, notebook > header.left tab:checked, notebook > header.left tab:hover:not(:checked) { background-position: 0 50%; background-size: ${thickness}px ${length}px; }
notebook > header.right tab, notebook > header.right tab:checked, notebook > header.right tab:hover:not(:checked) { background-position: 100% 50%; background-size: ${thickness}px ${length}px; }
notebook > header.bottom tab, notebook > header.bottom tab:checked, notebook > header.bottom tab:hover:not(:checked) { background-position: 50% 0; }`);
  }
  if (forms.tray) rules.push(`/* Tabs lie together in one tray. */
notebook > header > tabs { padding: 2px; border-radius: ${part.tab.radius + 2}px; background-color: ${forms.tray}; }`);
  if (forms.group) {
    const [group, never] = toolkit === 3 ? ['frame > border', 'frame > border.flat, statusbar frame > border, notebook.frame > stack > frame > border'] : ['frame', 'frame.flat, statusbar frame'];
    rules.push(`/* A group is a card without a line. */\n${group} { border-color: transparent; border-radius: ${t.buttonRadius}px; background-color: ${forms.group}; }\n${never} { background-color: transparent; }`);
  }
  if (part.field.focus === 'glow') {
    const state = toolkit === 3 ? ':focus' : ':focus-within';
    rules.push(`/* The button beside the field would cover a glow around it. */\ncombobox entry${state} { box-shadow: inset 0 0 0 ${t.focusWidth - 1}px ${c.focus}; }`);
  }
  if (forms.searchRadius !== undefined) rules.push(`entry.search { border-radius: ${forms.searchRadius}px; }`);
  if (forms.spinButton) {
    const button = forms.spinButton;
    const buttons = 'spinbutton button, spinbutton button.image-button';
    const inner = t.control - 2 * (part.field.border ? 1 : 0);
    rules.push(`/* Buttons in a number field */
${look(buttons, button)}
${buttons} { ${square(part.button, button.height)} margin: ${(inner - button.height) / 2}px; border-radius: ${button.radius}px; }
${each(buttons, '').replaceAll('spinbutton ', 'spinbutton.vertical ')} { ${height(t.control)} margin: 0; }`);
  }
  return rules.length ? `\n/* Forms of this style */\n${rules.join('\n')}\n` : '';
}
