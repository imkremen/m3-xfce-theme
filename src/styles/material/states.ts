import type { Palette, Role } from './palette.ts';
import { contrast, minimum as limits, overlay } from '../../core/colour.ts';
import { tokens } from './tokens.ts';

interface Kind {
  title: string;
  /** Text colours that appear on the surfaces; the first one tints the state layer. */
  text: [Role, ...Role[]];
  surfaces: Role[];
  interactive: boolean;
}

/** Every text and surface combination the theme uses. */
export const kinds = {
  primary: { title: 'Main button', text: ['op'], surfaces: ['p'], interactive: true },
  tonal: { title: 'Tonal button, selection', text: ['osc'], surfaces: ['sc'], interactive: true },
  danger: { title: 'Dangerous button', text: ['bg'], surfaces: ['err'], interactive: true },
  accent: { title: 'Text and outlined button', text: ['p'], surfaces: ['lowest', 'bg', 'low', 'con', 'high'], interactive: true },
  item: { title: 'Item of a menu, list or panel', text: ['on', 'ov'], surfaces: ['lowest', 'bg', 'low', 'con', 'high'], interactive: true },
  field: { title: 'Field', text: ['on', 'ov'], surfaces: ['hst'], interactive: true },
  inactiveTitle: { title: 'Inactive title bar', text: ['ov'], surfaces: ['bg'], interactive: true },
  dangerText: { title: 'Error text', text: ['err'], surfaces: ['lowest', 'bg', 'low', 'con', 'high'], interactive: false },
  tooltip: { title: 'Tooltip', text: ['bg'], surfaces: ['on'], interactive: false },
  selection: { title: 'Selected text', text: ['opc'], surfaces: ['pc'], interactive: false },
  warning: { title: 'Warning bar', text: ['owrc'], surfaces: ['wrc'], interactive: false },
  statusText: { title: 'Success and warning text', text: ['ok', 'wr'], surfaces: ['lowest', 'bg', 'low', 'con', 'high'], interactive: false },
  statusFill: { title: 'Text on success and warning', text: ['bg'], surfaces: ['ok', 'wr'], interactive: false },
} satisfies Record<string, Kind>;
export type KindName = keyof typeof kinds;

export interface State {
  hover: number;
  pressed: number;
}
export interface Report {
  states: Record<KindName, State>;
  /** Lowest contrast found for each kind, at rest and in each state. */
  rows: { kind: KindName; title: string; rest: number; hover: number; pressed: number; state: State }[];
  /** State layers that had to be weaker than the design asks for. */
  reduced: string[];
}

/** Check all text pairs. Throws when a pair is unreadable at rest; weakens state layers that break contrast. */
export function checkContrast(palette: Palette, minimum: number = limits.text): Report {
  const failures: string[] = [];
  const reduced: string[] = [];
  const rows: Report['rows'] = [];
  const states = {} as Report['states'];

  for (const [name, kind] of Object.entries(kinds) as [KindName, Kind][]) {
    const worst = (opacity: number) =>
      Math.min(
        ...kind.surfaces.flatMap((surface) =>
          kind.text.map((text) =>
            contrast(palette[text], overlay(palette[surface], palette[kind.text[0]], opacity)),
          ),
        ),
      );
    const rest = worst(0);
    if (rest < minimum) {
      failures.push(`${kind.title}: ${rest.toFixed(2)}:1`);
      continue;
    }
    const fit = (wanted: number) => {
      let percent = Math.round(wanted * 100);
      while (percent > 0 && worst(percent / 100) < minimum) percent--;
      return percent / 100;
    };
    const state = { hover: 0, pressed: 0 };
    if (kind.interactive) {
      state.pressed = fit(tokens.pressed);
      // Keep hover visibly weaker than pressed when contrast limits the latter.
      state.hover = Math.min(fit(tokens.hover), Math.floor((state.pressed * 100 * 2) / 3) / 100);
      const percent = (value: number) => `${Math.round(value * 100)}%`;
      if (state.pressed < tokens.pressed) {
        reduced.push(
          `${kind.title}, pressed: ${percent(tokens.pressed)} gives ${worst(tokens.pressed).toFixed(2)}:1, used ${percent(state.pressed)}`,
        );
      }
      if (state.hover < tokens.hover) {
        reduced.push(`${kind.title}, hover: ${percent(state.hover)} instead of ${percent(tokens.hover)}, to differ from pressed`);
      }
    }
    states[name] = state;
    rows.push({ kind: name, title: kind.title, rest, hover: worst(state.hover), pressed: worst(state.pressed), state });
  }
  if (failures.length) {
    throw new Error(`text contrast is below ${minimum}:1\n  ${failures.join('\n  ')}`);
  }
  return { states, rows, reduced };
}
