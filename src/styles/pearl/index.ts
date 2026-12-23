import { minimum, overlay } from '../../core/colour.ts';
import { usualForms, type Design, type Metrics, type Mode, type Shadow, type Surfaces } from '../../core/design.ts';
import type { Values } from '../../core/options.ts';
import { clear, flatIcons, flatMetrics, flatOptions, flatParts, messages, reach, readableAt, solid, toneOf } from '../flat.ts';
import type { Style } from '../style.ts';
import { terminalColours } from '../terminal.ts';

/**
 * After macOS: capsules without borders, white handles with a soft shadow, the accent under what is selected, a soft ring
 * around what has the focus, round window buttons on the left, tabs together
 * in one tray, long handles of sliders, groups as cards. All numbers are our own; nothing is taken from Apple's files.
 */
const touch: [number, number] = [0.06, 0.12];

function design(values: Values, mode: Mode): Design {
  const { seed, density, contrast } = values as { seed: string; density: string; contrast: string };
  const dark = mode === 'dark';
  const highContrast = contrast === 'high';
  const readable = readableAt(highContrast);
  const ink = dark ? '#FFFFFF' : '#000000';
  const text = highContrast ? ink : dark ? '#ECECEE' : '#1E1E20';
  const [window, list, raised, base, menu, fill] = dark
    ? ['#252527', '#1C1C1E', '#2E2E31', '#29292B', '#323235', '#454549']
    : ['#F2F2F4', '#FFFFFF', '#E8E8EB', '#F0F0F2', '#F8F8FA', '#DFDFE4'];
  const grounds = [window, list, raised, base, menu] as string[];
  const line = highContrast ? (dark ? '#A0A0A6' : '#66666C') : dark ? '#48484C' : '#D2D2D7';
  // White on the accent in both modes; only high contrast on dark surfaces needs a light accent with black text.
  const light = dark && highContrast;
  const onAccent = light ? '#000000' : '#FFFFFF';
  const accent = reach(toneOf(seed, light ? 80 : 48, 60), [onAccent], readable, light ? '#FFFFFF' : '#000000');
  const surfaces: Surfaces = {
    window, list, raised, dialog: window, base,
    track: dark ? '#505055' : '#CDCDD3', text, dim: reach(dark ? '#A1A1A8' : '#6B6B72', grounds, readable, ink), line,
    outline: reach(dark ? '#808087' : '#8A8A91', grounds, minimum.outline, ink),
    accent, onAccent, accentText: reach(toneOf(seed, dark ? 70 : 45, 60), grounds, readable, ink), visited: reach('#8E6BA8', grounds, readable, ink), focus: accent,
    tooltip: menu, onTooltip: text, highlight: accent, onHighlight: onAccent,
    ...messages(dark ? { error: '#FF6B62', success: '#4CC26A', warning: '#F0B03A' } : { error: '#C9251C', success: '#1F7D36', warning: '#8F5B00' }, grounds, readable, ink),
    warningBand: dark ? '#4A3A12' : '#FBECC4', onWarningBand: text,
  };
  const basic = flatMetrics(density, highContrast, touch);
  const metrics: Metrics = {
    ...basic,
    windowRadius: 14, buttonRadius: basic.control / 2, fieldRadius: 6, menuRadius: 10, menuPadding: 5,
    switch: { height: 20, handle: 16, margin: 4 },
    panel: { control: 24, radius: 6 },
    searchRadius: basic.bar / 2,
    headings: { 'large-title': [26, 700], 'title-1': [22, 700], 'title-2': [17, 700], 'title-3': [15, 600], 'title-4': [14, 600], heading: [13, 600], 'caption-heading': [12, 600] },
    motion: { fast: 100, normal: 200 },
    focusWidth: 3, focusOffset: 0,
    indicator: { active: 4, running: 4, thickness: 4, inset: 1 },
  };
  const primary = solid(accent, onAccent, readable, [0.08, 0.18], '#000000');
  const grey = solid(fill!, text, readable);
  // Has to be seen inside a group of grey buttons too.
  const toggled = solid(reach(dark ? '#66666C' : '#C4C4CC', [text], readable, window!), text, readable);
  const parts = flatParts({
    surfaces, metrics, readable, touch,
    button: grey, primary, danger: solid(surfaces.error, surfaces.onError, readable, [0.08, 0.18], surfaces.onError === '#FFFFFF' ? '#000000' : '#FFFFFF'),
    field: solid(list!, text, readable, [0.03, 0.03]),
    chosen: primary, unfocused: grey, toggled, menuGround: menu!, focus: metrics.focusOffset, fieldFocus: 'glow',
  });
  const soft: Shadow[] = [{ spread: 1, color: { color: '#000000', alpha: 0.14, over: window! } }, { y: 1, blur: 3, color: { color: '#000000', alpha: 0.3, over: window! } }];
  // The open tab is a raised piece of the tray.
  const openTab = dark ? toggled : solid('#FFFFFF', text, readable);
  // The three lights. Their signs show only under the pointer.
  const lamp = (color: string) => {
    // High contrast needs lighter lights under their black signs.
    const bright = reach(color, ['#000000'], readable, '#FFFFFF');
    const fg = reach(overlay(bright, '#000000', 0.75), [bright], readable, '#000000');
    const quiet = solid(surfaces.track, text, readable);
    return { rest: { bg: bright, fg }, hover: { bg: bright }, pressed: { bg: overlay(bright, '#FFFFFF', 0.25) }, inactive: quiet };
  };
  return {
    style: 'Pearl', origin: `${seed}, ${mode}, ${density}${highContrast ? ', high contrast' : ''}`, mode, highContrast, surfaces, metrics, readable,
    parts: {
      ...parts,
      check: { ...parts.check, radius: 5 },
      tab: { ...parts.tab, ...clear(fill!, text, text, readable, touch), selected: { ...openTab, rest: { ...openTab.rest, shadows: highContrast ? [] : soft } } },
      field: { ...parts.field, border: line },
      fieldButton: { ...parts.fieldButton, border: line },
      outlinedButton: { ...parts.outlinedButton, border: fill! },
      dropdown: { ...parts.dropdown, border: fill! },
      closeButton: { ...parts.closeButton, ...lamp('#EE6A5F') },
      minimizeButton: { ...parts.minimizeButton, ...lamp('#F0B849') },
      maximizeButton: { ...parts.maximizeButton, ...lamp('#5DC466') },
      menuItem: { ...parts.menuItem, hover: { bg: accent, fg: onAccent }, pressed: { bg: primary.pressed.bg!, fg: onAccent }, selected: primary },
      menubarItem: { ...parts.menubarItem, hover: { bg: accent, fg: onAccent }, pressed: { bg: primary.pressed.bg!, fg: onAccent } },
      switch: { ...parts.switch, rest: { bg: surfaces.outline, shadows: [] }, hover: {}, pressed: {} },
      switchHandle: { ...parts.switchHandle, rest: { bg: '#FFFFFF', shadows: soft }, selected: { rest: { bg: light ? '#000000' : '#FFFFFF' }, hover: {}, pressed: {} } },
      slider: { ...parts.slider, rest: { bg: '#FFFFFF', shadows: soft }, hover: {}, pressed: { bg: '#F0F0F2' } },
    },
    windowButtons: { side: 'left', title: 'center', width: 16, height: 16, radius: 8, gap: 8, offset: 12, signs: 'hover' },
    forms: {
      ...usualForms, tick: 3, dot: 6, menuMarks: 'plain', popupArrow: 'both', progress: 6, knob: Math.round(metrics.mark * 1.5), tray: fill!,
      group: dark ? '#2B2B2E' : '#EAEAED', searchRadius: metrics.control / 2,
      spinButton: { ...grey, height: metrics.control - 6, radius: (metrics.control - 6) / 2 },
    },
    icons: flatIcons(surfaces, seed, mode),
    terminal: terminalColours(surfaces, mode, readable),
  };
}

export const pearl: Style = { id: 'pearl', title: 'Pearl', options: flatOptions, design };
