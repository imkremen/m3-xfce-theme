import { faded, haloOf, opaque, plainBorder, ringOf, sharedSelection, type Border, type Layer, type Look, type Paint, type Part, type Shadow, type Theme } from '../core/design.ts';
import { chevrons, gtkMarks, icon, upAndDown, windowSigns, type Files } from './images.ts';

/**
 * Theme for Kvantum, a style of Qt 5 and Qt 6. It takes sizes and text colours from NAME.kvconfig and every shape
 * from NAME.svg by its id: ELEMENT-STATE is the middle of a part, ELEMENT-STATE-top, -topleft and so on are its edges.
 * What a theme does not have, Kvantum takes from its own default theme, so parts that must not be seen are drawn empty
 * or get the name `nothing`, which no theme has.
 */

const nothing = 'nothing';
/** Edges of round parts in the layout. The corners themselves are larger: see `rounded`. */
const edge = 3;

interface Shape {
  radius: number;
  /** Empty space around, when a part has to look smaller than its area. */
  inset?: number;
  fill?: string | Layer;
  /** Lines from the edge inwards. */
  rings?: [color: string, width: number][];
  /** Line along the lower edge, over everything else. */
  below?: [color: string, width: number] | undefined;
}

/** Collects shapes with their ids. Kvantum looks at one shape at a time, so their places only must not overlap. */
function sheet() {
  const shapes: string[] = [];
  let next = 0;
  /** The empty square keeps the size of a shape that does not fill it. */
  const add = (id: string, width: number, height: number, draw: (x: number, y: number) => string): void => {
    const y = next;
    next += height + 2;
    shapes.push(`<g id="${id}"><rect x="0" y="${y}" width="${width}" height="${height}" fill="#000000" fill-opacity="0"/>${draw(0, y)}</g>`);
  };
  const paint = (color: string | Layer): string => (typeof color === 'string' ? `fill="${color}"` : `fill="${color.color}" fill-opacity="${color.alpha}"`);
  const rect = (x: number, y: number, width: number, height: number, color: string | Layer): string =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" ${paint(color)}/>`;

  /** The middle, four edges and four corners. Without a state the names have none either, as Kvantum wants for focus. */
  const box = (id: string, { radius, inset = 0, fill, rings = [], below }: Shape, middle = true): void => {
    const size = Math.max(radius + inset, 1);
    const long = 8;
    if (middle) add(id, long, long, (x, y) => (fill ? rect(x, y, long, long, fill) : ''));
    for (const side of ['top', 'bottom', 'left', 'right']) {
      const flat = side === 'top' || side === 'bottom';
      const first = side === 'top' || side === 'left';
      /** A band parallel to the edge, `from` pixels away from it. */
      const band = (x: number, y: number, from: number, thick: number, color: string | Layer): string => {
        const start = first ? from : size - from - thick;
        return flat ? rect(x, y + start, long, thick, color) : rect(x + start, y, thick, long, color);
      };
      add(`${id}-${side}`, flat ? long : size, flat ? size : long, (x, y) => {
        let from = inset;
        const lines = rings.map(([color, width]) => band(x, y, (from += width) - width, width, color));
        return (fill ? band(x, y, inset, size - inset, fill) : '') + lines.join('') + (below && side === 'bottom' ? band(x, y, 0, below[1], below[0]) : '');
      });
    }
    for (const [name, right, bottom] of [['topleft', 0, 0], ['topright', 1, 0], ['bottomleft', 0, 1], ['bottomright', 1, 1]] as const) {
      add(`${id}-${name}`, size, size, (x, y) => {
        // The centre of the arc is the inner corner of the shape.
        const [cx, cy] = [x + (right ? 0 : size), y + (bottom ? 0 : size)];
        const [dx, dy] = [right ? 1 : -1, bottom ? 1 : -1];
        const turn = dx === dy ? 1 : 0;
        const arc = (r: number, back: boolean): string => {
          const ends = [`${cx + dx * r} ${cy}`, `${cx} ${cy + dy * r}`];
          return back ? `${ends[1]}A${r} ${r} 0 0 ${1 - turn} ${ends[0]}` : `${ends[0]}A${r} ${r} 0 0 ${turn} ${ends[1]}`;
        };
        if (!radius) return [...(fill ? [fill] : []), ...rings.map(([color]) => color)].map((color) => rect(x, y, size, size, color)).join('');
        let outer = radius;
        const lines = rings.map(([color, width]) => `<path d="M${arc(outer, false)}L${arc((outer -= width), true)}Z" ${paint(color)}/>`);
        return (fill ? `<path d="M${cx} ${cy}L${arc(radius, false)}Z" ${paint(fill)}/>` : '') + lines.join('');
      });
    }
  };
  /** Lets Kvantum enlarge the corners of a part of any height to half of frame.expansion, which is then the radius. */
  const rounded = (id: string): void => add(`expand-${id}`, 8, 8, () => '');
  const svg = (): string => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="${next}" viewBox="0 0 64 ${next}">\n${shapes.join('\n')}\n</svg>\n`;
  return { add, box, rounded, rect, paint, svg };
}

export function kvantumFiles(theme: Theme): Files {
  const t = theme.metrics;
  const { surfaces: c, forms } = theme;
  const part = theme.parts;
  const art = sheet();
  const chosen = sharedSelection(theme);
  /**
   * Cells of one row touch, so they have square corners, as in GTK 3. Programs that draw the text of a cell themselves
   * take it from the common colours, so a selected cell has the common selection too,
   * also in a window without focus: MX Tools write labels in this colour, and grey ones would be hard to see.
   */
  const row: Part = { ...part.cell, radius: 0, pressed: chosen, selected: { rest: chosen, hover: {}, pressed: {} }, inactive: { rest: chosen, hover: {}, pressed: {} } };
  const edges = (border: Border | undefined, { bg }: Paint): [string, number][] => {
    const color = border && plainBorder(border, opaque(bg!));
    return color ? [[color, 1]] : [];
  };
  const line = (radius: number): Shape => ({ radius, rings: [[c.line, 1]] });

  /** One element in the states of Kvantum: focused is under the pointer, toggled is switched on or selected. */
  const states = (id: string, { radius, border, rest, hover, pressed, selected, inactive, marker, hint }: Part, skip: string[] = []): void => {
    const shape = (paint: Paint): Shape => ({ radius, fill: paint.bg ?? rest.bg, rings: edges(paint.border ?? rest.border ?? border, { bg: paint.bg ?? rest.bg! }) });
    const all: [string, Paint | undefined][] = [['normal', rest], ['focused', hover], ['pressed', pressed], ['toggled', selected?.rest ?? pressed], ['toggled-inactive', inactive?.rest]];
    for (const [state, paint] of all) {
      if (!paint || skip.includes(state)) continue;
      const below = state === 'toggled' ? marker : state === 'normal' ? undefined : hint;
      art.box(`${id}-${state}`, { ...shape(paint), below: below?.side === 'bottom' ? [below.color, below.thickness - 1] : undefined });
    }
    art.rounded(`${id}-normal`);
  };
  /** The dark line keeps the ring apart from a filled part of the same colour. */
  const ring = (id: string, radius: number): void => {
    art.box(id, { radius, rings: [[c.focus, t.focusWidth], [theme.focusInner ?? c.window, 1]] }, false);
    art.rounded(id);
  };

  states('button', part.button);
  ring('button-focus', part.button.radius);
  states('bar', part.barButton);
  ring('bar-focus', part.barButton.radius);
  states('combo', part.dropdown, ['pressed']);
  // For a drop-down list, pressed means the keyboard focus.
  art.box('combo-pressed', { radius: part.dropdown.radius, fill: part.dropdown.rest.bg!, rings: [[c.focus, t.focusWidth]] });
  const { field } = part;
  const resting = edges(field.rest.border ?? field.border, field.rest);
  art.box('field-normal', { radius: field.radius, fill: field.rest.bg!, rings: resting });
  const underline = field.focus === 'underline';
  art.box('field-focused', { radius: field.radius, fill: field.rest.bg!, rings: underline ? resting : [[c.focus, t.focusWidth]], below: underline ? [c.accent, t.focusWidth] : undefined });
  art.rounded('field-normal');
  // Kvantum draws nothing below a row of tabs, so without the tray a line keeps the open tab apart from the window.
  states('tab', forms.tray ? { ...part.tab, selected: { ...part.tab.selected!, rest: { ...part.tab.selected!.rest, border: c.line } } } : part.tab);
  ring('tab-focus', part.tab.radius);
  states('menubaritem', part.menubarItem);
  // As in the GTK 2 theme, the item under the pointer looks selected: MX programs count on that.
  states('menuitem', { ...part.menuItem, hover: part.menuItem.selected!.rest, pressed: part.menuItem.selected!.rest });
  // Pressed is the selected row of a list that has the keyboard focus.
  states('row', row);
  // Pressed is also the header of every column with a selected cell.
  states('header', { ...part.columnHeader, pressed: part.columnHeader.hover });
  // Kvantum draws this one 2 px wide and does not enlarge its corners.
  art.box('focus', { radius: t.focusWidth, rings: [[c.focus, t.focusWidth]] }, false);

  art.box('frame-normal', line(0));
  for (const [id, radius] of [['tabframe', t.menuRadius], ['group', t.buttonRadius]] as const) {
    art.box(`${id}-normal`, id === 'group' && forms.group ? { radius, fill: forms.group } : line(radius));
    art.rounded(`${id}-normal`);
  }
  // Kvantum does not enlarge the corners of a menu, so its radius cannot exceed its padding.
  const menu = t.menuPadding + 2;
  art.box('menu-normal', { radius: menu, fill: part.menu.rest.bg!, rings: edges(part.menu.border, part.menu.rest) });
  art.box('tooltip-normal', { radius: part.tooltip.radius, fill: part.tooltip.rest.bg! });

  const groove = t.track / 2;
  art.box('groove-normal', { radius: groove, fill: forms.rail ?? c.track });
  art.box('groove-toggled', { radius: groove, fill: c.accent });
  art.add('groove-tick-normal', 5, 1, (x, y) => art.rect(x, y, 5, 1, c.outline));
  for (const state of ['normal', 'disabled']) art.box(`fill-${state}`, { radius: forms.progress / 2, fill: c.accent });

  // Progress bars have a groove of their own where it does not look like that of sliders.
  const bar = forms.progress / 2;
  const ownBar = forms.progress !== t.track || forms.rail !== undefined;
  if (ownBar) art.box('progress-normal', { radius: bar, fill: c.track });

  // Marks sit in a larger square, so that their glow fits in.
  const glow = (shadow: Shadow | undefined, x: number, y: number, size: number, radius: number): string =>
    shadow ? `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${radius}" ${art.paint(shadow.color)}/>` : '';
  const marks = gtkMarks(theme);
  // An empty mark has the ground of a list, or it would be lost on a selected row.
  const mark = (id: string, { radius, rest, hover, selected }: Part, drawing?: string): void => {
    const scale = 16 / t.mark;
    for (const [state, on, over] of [['normal', false, false], ['focused', false, true], ['checked-normal', true, false], ['checked-focused', true, true]] as const) {
      const look: Look = on ? selected! : { rest, hover, pressed: {} };
      art.add(`${id}-${state}`, 16, 16, (x, y) => {
        const w = t.markOutline * scale;
        const ringColor = ringOf(look.rest)?.color as string | undefined;
        const body = ringColor
          ? `<rect x="${x + w / 2}" y="${y + w / 2}" width="${16 - w}" height="${16 - w}" rx="${radius * scale - w / 2}" ${art.paint(c.list)} stroke="${over ? c.accent : ringColor}" stroke-width="${w}"/>`
          : `<rect x="${x}" y="${y}" width="16" height="16" rx="${radius * scale}" ${art.paint(look.rest.bg!)}/>`;
        return `${over ? glow(haloOf(look.hover), x, y, 16, radius * scale) : ''}${body}${on && drawing ? `<g transform="translate(${x} ${y})">${drawing}</g>` : ''}`;
      });
    }
  };
  mark('checkbox', part.check, marks.check);
  for (const state of ['normal', 'focused']) {
    art.add(`checkbox-tristate-${state}`, 16, 16, (x, y) =>
      (forms.mixed === 'square'
        ? `<rect x="${x + 0.5}" y="${y + 0.5}" width="15" height="15" rx="${(part.check.radius * 16) / t.mark - 0.5}" ${art.paint(c.list)} stroke="${c.accentText}"/>`
        : `<rect x="${x}" y="${y}" width="16" height="16" rx="${(part.check.radius * 16) / t.mark}" ${art.paint(part.check.selected!.rest.bg!)}/>`) + `<g transform="translate(${x} ${y})">${marks.dash}</g>`);
  }
  mark('radio', part.radio, marks.radio);
  if (forms.menuMarks === 'plain') {
    // Kvantum prefers shapes with this prefix in a menu.
    for (const kind of ['checkbox', 'radio']) for (const [state, color] of [['normal', part.menuItem.rest.fg!], ['focused', part.menuItem.selected!.rest.fg!]] as const) {
      art.add(`menu-${kind}-${state}`, 16, 16, () => '');
      for (const [on, path] of [['checked', 'M5 12l5 5 9-10'], ['tristate', 'M6 12h12']] as const) {
        art.add(`menu-${kind}-${on}-${state}`, 16, 16, (x, y) => `<g transform="translate(${x} ${y})">${icon(path, 14, 16, color, forms.tick)}</g>`);
      }
    }
  }
  for (const [state, paint] of [['normal', part.slider.rest], ['focused', part.slider.hover], ['pressed', part.slider.pressed], ['disabled', { bg: faded(theme, c.window, opaque(part.slider.rest.bg!)) }]] as [string, Paint][]) {
    const all = t.mark + 2 * t.halo;
    const more = (forms.knob ?? t.mark) - t.mark;
    const halo = haloOf(paint) ?? haloOf(part.slider.rest);
    const core = ringOf(paint) ?? ringOf(part.slider.rest);
    art.add(`handle-${state}`, all + more, all, (x, y) => {
      const [cx, cy] = [x + all / 2, y + all / 2];
      const shape = (r: number, color: string | Layer): string =>
        more ? `<rect x="${cx - r}" y="${cy - r}" width="${2 * r + more}" height="${2 * r}" rx="${r}" ${art.paint(color)}/>` : `<circle cx="${cx}" cy="${cy}" r="${r}" ${art.paint(color)}/>`;
      return `${halo ? shape(t.mark / 2 + halo.spread!, halo.color) : ''}${core ? shape(t.mark / 2, core.color) : ''}${shape(t.mark / 2 - (core?.spread ?? 0), paint.bg ?? part.slider.rest.bg!)}`;
    });
  }
  const { bar: full, area } = t.scroll;
  for (const state of ['normal', 'focused', 'pressed'] as const) {
    const wide = state === 'normal' ? forms.scrollRest ?? full : full;
    const { bg } = part.scrollbar[state === 'normal' ? 'rest' : state === 'focused' ? 'hover' : 'pressed'];
    art.box(`thumb-${state}`, { radius: wide / 2, inset: (area - wide) / 2, fill: bg! });
  }

  /** Line drawings on the 24x24 grid of the icons. */
  const sign = (id: string, path: string, color: string, width = 2): void =>
    art.add(id, 24, 24, (x, y) => `<path transform="translate(${x} ${y})" d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`);
  const off = c.outline;
  const directions: Record<string, string> = { ...chevrons, plus: 'M12 5v14M5 12h14', minus: 'M5 12h14' };
  const arrows = (id: string, { rest, selected }: Look & { selected?: Look }, names: Record<string, string> = directions): void => {
    for (const [name, path] of Object.entries(names)) {
      for (const [state, color] of [['normal', rest.fg!], ['focused', rest.fg!], ['pressed', rest.fg!], ['toggled', selected?.rest.fg ?? rest.fg!], ['disabled', off]] as const) sign(`${id}-${name}-${state}`, path, color, 3);
    }
  };
  arrows('arrow', { ...part.barButton, selected: part.barButton.selected! });
  arrows('button-arrow', { ...part.button, selected: part.button.selected! });
  arrows('combo-arrow', part.dropdown, { down: forms.popupArrow === 'both' ? upAndDown : chevrons.down! });
  arrows('branch', { ...part.expander }, { plus: chevrons.right!, minus: chevrons.down! });
  for (const [name, path] of Object.entries(windowSigns)) {
    for (const [state, color] of [['normal', c.dim], ['focused', c.text], ['pressed', c.text], ['disabled', off]] as const) sign(`window-${name}-${state}`, path, color);
  }
  for (const [state, color] of [['normal', c.dim], ['focused', c.text], ['pressed', c.text], ['disabled', off], ['toggled', part.tab.selected!.rest.fg!]] as const) sign(`tab-close-${state}`, windowSigns.close!, color);
  art.add('tab-tear', 2, 24, (x, y) => art.rect(x, y, 1, 24, c.line));
  art.add('titlebar-normal', 8, 8, (x, y) => art.rect(x, y, 8, 8, c.base));
  art.add('titlebar-focused', 8, 8, (x, y) => art.rect(x, y, 8, 8, c.raised));
  // Lines: between columns, buttons of a toolbar, groups of a menu, halves of a window.
  art.add('header-separator', 2, 24, (x, y) => art.rect(x + 1, y + 4, 1, 16, c.line));
  art.add('toolbar-separator', 5, 24, (x, y) => art.rect(x + 2, y + 4, 1, 16, c.line));
  art.add('toolbar-handle', 8, 24, (x, y) => art.rect(x + 3, y + 4, 2, 16, c.line));
  const separator = 11;
  art.add('menuitem-separator', 24, separator, (x, y) => art.rect(x, y + 5, 24, 1, c.line));
  for (const state of ['normal', 'focused']) art.add(`menuitem-tearoff-${state}`, 20, 8, (x, y) => art.rect(x + 4, y + 3, 12, 1, c.outline));
  for (const state of ['normal', 'focused', 'pressed']) art.add(`splitter-${state}`, 7, 8, (x, y) => art.rect(x + 3, y, 1, 8, state === 'normal' ? c.line : c.accent));
  // These names are fixed. The main button is told apart by its bold text.
  art.add('button-default-indicator', 8, 8, () => '');
  art.add('dial', 48, 48, (x, y) => `<circle cx="${x + 24}" cy="${y + 24}" r="22" fill="${c.track}"/>`);
  art.add('dial-notches', 48, 48, () => '');
  art.add('dial-handle', 16, 16, (x, y) => `<circle cx="${x + 8}" cy="${y + 8}" r="6" fill="${c.accent}"/>`);
  art.add('dial-focus', 48, 48, (x, y) => `<circle cx="${x + 24}" cy="${y + 24}" r="22" fill="none" stroke="${c.accent}" stroke-width="${t.focusWidth}"/>`);

  type Value = string | number | boolean | undefined;
  const sections: [name: string, values: Record<string, Value>][] = [];
  const section = (name: string, values: Record<string, Value>): unknown => sections.push([name, values]);
  /** Edges in the order of CSS, narrower than the corners, which `rounded` enlarges. */
  const frame = (element: string, sides: number, radius = 0): Record<string, Value> => ({
    frame: true, 'frame.element': element, 'frame.top': sides, 'frame.bottom': sides, 'frame.left': sides, 'frame.right': sides, 'frame.expansion': 2 * radius,
  });
  const inside = (element: string): Record<string, Value> => ({ interior: true, 'interior.element': element });
  const margins = (y: number, x: number): Record<string, Value> => ({ 'text.margin': true, 'text.margin.top': y, 'text.margin.bottom': y, 'text.margin.left': x, 'text.margin.right': x });
  const text = ({ rest, hover, pressed, selected, inactive }: Part, over: Paint = hover): Record<string, Value> => ({
    'text.normal.color': rest.fg,
    'text.focus.color': over.fg ?? rest.fg,
    'text.press.color': pressed.fg ?? rest.fg,
    'text.toggle.color': selected?.rest.fg ?? rest.fg,
    'text.toggle.inactive.color': inactive?.rest.fg,
  });
  /** A button-like part: its padding counts from its edge, and Kvantum takes a pixel off the margins of buttons. */
  const control = (element: string, one: Part): Record<string, Value> => ({
    ...frame(element, edge, one.radius), ...inside(element), ...margins(1, one.padding[1] - edge + 1), ...text(one), min_height: one.height, 'text.shadow': 0, 'text.iconspacing': 6,
  });
  const bare = { frame: false, interior: false };

  section('%General', {
    comment: `${theme.style}, ${theme.origin}`,
    x11drag: 'none',
    alt_mnemonic: true,
    left_tabs: true,
    attach_active_tab: false,
    joined_inactive_tabs: false,
    group_toolbar_buttons: false,
    combo_as_lineedit: true,
    // Otherwise the list is a square window, and picom would cut its border at the corners.
    combo_menu: true,
    inline_spin_indicators: true,
    groupbox_top_label: true,
    composite: true,
    menu_shadow_depth: 0,
    tooltip_shadow_depth: 0,
    menu_separator_height: separator,
    spread_header: true,
    spread_progressbar: true,
    progressbar_thickness: forms.progress,
    splitter_width: 7,
    scroll_width: area,
    scroll_min_extent: t.scroll.length,
    scroll_arrows: false,
    slider_width: t.track,
    slider_handle_width: t.mark + 2 * t.halo,
    slider_handle_length: (forms.knob ?? t.mark) + 2 * t.halo,
    check_size: t.mark,
    dark_titlebar: theme.mode === 'dark',
  });
  section('GeneralColors', {
    'window.color': c.window,
    'base.color': c.list,
    'alt.base.color': c.list,
    'button.color': c.raised,
    'light.color': c.raised,
    'mid.light.color': c.raised,
    'mid.color': c.line,
    'dark.color': c.outline,
    'highlight.color': String(chosen.bg),
    'inactive.highlight.color': String(chosen.bg),
    'inactive.highlight.text.color': chosen.fg,
    'text.color': c.text,
    'window.text.color': c.text,
    'button.text.color': c.text,
    'disabled.text.color': c.outline,
    'highlight.text.color': chosen.fg,
    'tooltip.base.color': c.tooltip,
    'tooltip.text.color': c.onTooltip,
    'link.color': c.accentText,
    'link.visited.color': c.dim,
  });
  section('Hacks', { respect_darkness: true, no_selection_tint: true, transparent_ktitle_label: true });

  const button = { ...control('button', part.button), focusFrame: true, 'indicator.element': 'button-arrow', 'indicator.size': 12 };
  section('PanelButtonCommand', button);
  // The same look as in a toolbar, wherever a program puts them: a ground only under the pointer and when switched on.
  section('PanelButtonTool', { ...control('bar', part.barButton), ...margins(1, 4), focusFrame: true, 'indicator.element': 'arrow', 'indicator.size': 12 });
  section('ToolbarButton', { ...text(part.barButton), ...inside('bar'), 'frame.element': 'bar', 'indicator.element': 'arrow' });
  section('DropDownButton', { inherits: 'PanelButtonCommand', 'indicator.element': 'button-arrow-down' });
  section('IndicatorArrow', { 'indicator.element': 'arrow', 'indicator.size': 12 });
  section('ComboBox', { ...control('combo', part.dropdown), 'indicator.element': 'combo-arrow-down', 'indicator.size': 12 });
  section('LineEdit', { ...control('field', field), ...margins(1, field.padding[1] - edge) });
  section('IndicatorSpinBox', { ...frame('field', edge, field.radius), ...inside('field'), 'indicator.element': 'arrow', 'indicator.size': 12 });
  for (const [name, element] of [['CheckBox', 'checkbox'], ['RadioButton', 'radio']] as const) {
    section(name, { ...text(part.checkRow), frame: false, ...inside(element), ...margins(2, 4), min_height: part.checkRow.height, 'text.shadow': 0 });
  }
  section('Focus', { ...frame('focus', t.focusWidth), interior: false, 'frame.patternsize': 0 });

  section('GenericFrame', { ...frame('frame', 1), interior: false, 'text.shadow': 0 });
  section('GroupBox', { ...frame('group', 4, t.buttonRadius), ...(forms.group ? inside('group') : { interior: false }), ...margins(2, 2), 'text.normal.color': c.text, 'text.shadow': 0 });
  section('TabFrame', { ...frame('tabframe', 4, t.menuRadius), interior: false });
  section('TabBarFrame', { ...bare, 'text.shadow': 0 });
  section('Tab', { ...control('tab', part.tab), focusFrame: true, 'indicator.element': 'tab', 'indicator.size': 14 });
  section('ToolboxTab', text(part.tab));
  section('Dock', { ...bare, 'indicator.element': 'window' });
  section('DockTitle', { ...bare, ...margins(2, 4), 'text.normal.color': c.dim, 'text.focus.color': c.text });
  section('SizeGrip', { ...bare, 'indicator.element': nothing });
  section('StatusBar', bare);
  section('Window', { interior: false });

  section('ItemView', { ...frame('row', 2), ...inside('row'), ...margins(1, 4), ...text(row), min_height: t.control, 'text.shadow': 0, 'text.iconspacing': 6 });
  section('TreeExpander', { ...bare, 'indicator.element': 'branch', 'indicator.size': 12 });
  section('HeaderSection', { ...frame('header', 2), ...inside('header'), ...margins(2, part.columnHeader.padding[1] - 2), ...text(part.columnHeader), min_height: part.columnHeader.height, 'indicator.element': 'arrow', 'indicator.size': 12, 'text.shadow': 0 });
  section('Splitter', { frame: false, ...inside('splitter'), 'indicator.element': nothing, 'indicator.size': 0 });

  section('Toolbar', { ...bare, 'indicator.element': 'toolbar', 'indicator.size': 5, 'text.normal.color': c.text, 'text.shadow': 0 });
  section('MenuBar', { ...bare, 'text.normal.color': c.text, 'text.shadow': 0 });
  section('MenuBarItem', control('menubaritem', part.menubarItem));
  section('Menu', { ...frame('menu', menu), ...inside('menu'), 'text.shadow': 0 });
  section('MenuItem', { ...control('menuitem', part.menuItem), ...text(part.menuItem, part.menuItem.selected!.rest), 'indicator.element': 'menuitem', 'indicator.size': 12 });
  section('ToolTip', { ...frame('tooltip', part.tooltip.radius), ...inside('tooltip'), 'text.normal.color': c.onTooltip, 'text.shadow': 0, 'text.margin': 0 });
  section('TitleBar', { frame: false, ...inside('titlebar'), ...margins(2, 4), 'indicator.element': 'window', 'indicator.size': 16, 'text.normal.color': c.dim, 'text.focus.color': c.text, 'text.shadow': 0 });

  section('Slider', { ...frame('groove', groove), ...inside('groove') });
  section('SliderCursor', { frame: false, ...inside('handle') });
  section('Progressbar', { ...(ownBar ? { ...frame('progress', bar), ...inside('progress') } : { ...frame('groove', groove), ...inside('groove') }), ...margins(0, 4), 'text.normal.color': c.dim, 'text.focus.color': c.dim, 'text.press.color': c.dim, 'text.toggle.color': c.dim, 'text.bold': false, 'text.shadow': 0 });
  section('ProgressbarContents', { ...frame('fill', forms.progress / 2), ...inside('fill') });
  section('Scrollbar', { ...bare, 'indicator.element': nothing, 'indicator.size': 0 });
  section('ScrollbarGroove', { ...bare, 'interior.element': nothing });
  section('ScrollbarSlider', { ...frame('thumb', area / 2), ...inside('thumb'), 'indicator.element': nothing, 'indicator.size': 0 });

  const config = sections
    .map(([name, values]) => `[${name}]\n${Object.entries(values).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}=${value}\n`).join('')}`)
    .join('\n');
  return {
    [`${theme.name}.kvconfig`]: config,
    [`${theme.name}.svg`]: art.svg(),
  };
}

