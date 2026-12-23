import { minimum, overlay } from '../../core/colour.ts';
import { usualForms, type Design, type Metrics, type Mode, type Surfaces } from '../../core/design.ts';
import type { Values } from '../../core/options.ts';
import { bordered, clear, flatIcons, flatMetrics, flatOptions, flatParts, messages, onto, reach, readableAt, solid, toneOf } from '../flat.ts';
import type { Style } from '../style.ts';
import { terminalColours } from '../terminal.ts';

/**
 * After Fluent 2: small corners, a border that is darker below, a short line beside what is selected, a line under the
 * field that has the focus, a ring with a dot in a radio button, a thin progress bar. The greys, corners and durations are those of packages/tokens in
 * https://github.com/microsoft/fluentui (MIT License, Copyright (c) Microsoft Corporation).
 */

/** The number is the name of the step there. */
const grey = {
  8: '#141414', 12: '#1F1F1F', 14: '#242424', 16: '#292929', 22: '#383838', 24: '#3D3D3D', 32: '#525252', 38: '#616161', 40: '#666666',
  68: '#ADADAD', 82: '#D1D1D1', 84: '#D6D6D6', 88: '#E0E0E0', 92: '#EBEBEB', 96: '#F5F5F5', 98: '#FAFAFA',
} as const;
const touch: [number, number] = [0.06, 0.12];

function design(values: Values, mode: Mode): Design {
  const { seed, density, contrast } = values as { seed: string; density: string; contrast: string };
  const dark = mode === 'dark';
  const highContrast = contrast === 'high';
  const readable = readableAt(highContrast);
  const text = highContrast ? (dark ? '#FFFFFF' : '#000000') : dark ? '#FFFFFF' : grey[14];
  const ink = dark ? '#FFFFFF' : '#000000';
  const [window, list, raised, dialog, card] = dark ? [grey[12], grey[8], grey[12], grey[16], grey[16]] : [grey[96], '#FFFFFF', grey[96], '#FFFFFF', '#FFFFFF'];
  const grounds = [window, list, raised, dialog, card];
  const line = highContrast ? (dark ? grey[68] : grey[38]) : dark ? grey[32] : grey[82];
  const onAccent = dark ? '#000000' : '#FFFFFF';
  const accent = reach(toneOf(seed, dark ? 75 : 40, 48), [onAccent], readable, ink);
  const accentText = reach(accent, grounds, readable, ink);
  const dim = reach(dark ? grey[68] : grey[38], grounds, readable, ink);
  const surfaces: Surfaces = {
    window, list, raised, dialog, base: window,
    track: dark ? grey[40] : grey[82], text, dim, line, outline: reach(dark ? grey[68] : grey[38], grounds, minimum.outline, ink),
    accent, onAccent, accentText, visited: dim, focus: ink,
    tooltip: card, onTooltip: text, highlight: accent, onHighlight: onAccent,
    ...messages(dark ? { error: '#F1707B', success: '#54B054', warning: '#FAA06B' } : { error: '#B10E1C', success: '#0E700E', warning: '#8A3707' }, grounds, readable, ink),
    warningBand: dark ? '#4A1E04' : '#FDF6F3', onWarningBand: text,
  };
  const metrics: Metrics = {
    ...flatMetrics(density, highContrast, touch),
    windowRadius: 8, buttonRadius: 4, fieldRadius: 4, menuRadius: 8, menuPadding: 4,
    switch: { height: 20, handle: 12, margin: 4, grown: 14 },
    panel: { control: 24, radius: 4 },
    searchRadius: 4,
    headings: { 'large-title': [28, 600], 'title-1': [24, 600], 'title-2': [20, 600], 'title-3': [17, 600], 'title-4': [15, 600], heading: [13, 600], 'caption-heading': [12, 600] },
    motion: { fast: 100, normal: 200 },
    focusWidth: 2, focusOffset: 1,
    indicator: { active: 16, running: 6, thickness: 3, inset: 1 },
  };
  // Light falls from above: the lower side of a border is the strongest in the light theme, the upper one in the dark theme.
  const strong = dark ? grey[40] : '#B3B3B3';
  const border: [string, string, string, string] = highContrast ? [surfaces.outline, surfaces.outline, surfaces.outline, surfaces.outline] : dark ? [strong, line, line, line] : [line, line, strong, line];
  const under: typeof border = [border[0], border[1], surfaces.outline, border[3]];
  // A selected row is only a little darker than one under the pointer: the line beside it says that it is selected.
  const chosen = solid(dark ? grey[22] : grey[92], text, readable, [0.04, 0.08]);
  const quiet = bordered(chosen, 'transparent');
  const parts = flatParts({
    surfaces, metrics, readable, touch,
    button: bordered(solid(card, text, readable), border),
    primary: bordered(solid(accent, onAccent, readable, [0.1, 0.2], window), 'transparent'),
    danger: bordered(solid(surfaces.error, surfaces.onError, readable, [0.1, 0.2], surfaces.onError), 'transparent'),
    field: bordered(solid(card, text, readable, [0.03, 0.03]), under),
    chosen, unfocused: chosen, toggled: quiet,
    menuGround: card, border, focus: metrics.focusOffset, fieldFocus: 'underline',
  });
  const mark = { side: 'left', color: accentText, thickness: 3, length: 16 } as const;
  const ring = { inset: true, spread: metrics.markOutline, color: accentText };
  const quietTab = { bg: clear(window, text, text, readable, touch).rest.bg! };
  const close = reach('#C42B1C', ['#FFFFFF'], readable, '#000000');
  const closing = { hover: { bg: close, fg: '#FFFFFF' }, pressed: { bg: overlay(close, '#000000', 0.15), fg: '#FFFFFF' } };
  return {
    style: 'Facet', origin: `${seed}, ${mode}, ${density}${highContrast ? ', high contrast' : ''}`, mode, highContrast, surfaces, metrics, readable,
    parts: {
      ...parts,
      closeButton: { ...parts.closeButton, ...closing },
      row: { ...parts.row, marker: mark },
      check: { ...parts.check, radius: 2 },
      radio: { ...parts.radio, selected: { rest: { bg: list, fg: accentText, shadows: [ring] }, hover: {}, pressed: {} } },
      // Tabs have no ground at all: a grey line follows the pointer, a coloured one shows the open tab.
      tab: { ...parts.tab, hover: quietTab, pressed: quietTab, selected: clear(window, text, text, readable, touch), marker: { ...mark, side: 'bottom' }, hint: { ...mark, side: 'bottom', color: line } },
      slider: {
        ...parts.slider,
        rest: { bg: accent, shadows: [{ inset: true, spread: 4, color: card }, { spread: 1, color: line }] },
        hover: { shadows: [{ inset: true, spread: 3, color: card }, { spread: 1, color: line }] },
        pressed: { shadows: [{ inset: true, spread: 5, color: card }, { spread: 1, color: line }] },
      },
    },
    windowButtons: { side: 'right', title: 'left', width: 46, height: metrics.bar, radius: 0, gap: 0, offset: 0, signs: 'always' },
    forms: {
      ...usualForms, dot: 10, mixed: 'square', menuMarks: 'plain', progress: highContrast ? 4 : density === 'comfortable' ? 4 : 2, rail: surfaces.outline, scrollRest: 2,
      spinButton: { ...bordered(clear(card, dim, text, readable, touch), 'transparent'), height: metrics.control - 2, radius: 3 },
    },
    icons: flatIcons(surfaces, seed, mode),
    terminal: terminalColours(surfaces, mode, readable),
    focusInner: onto(ink),
  };
}

export const facet: Style = { id: 'facet', title: 'Facet', options: flatOptions, design };
