/** What a style lets the user choose. The settings window and the reader of theme files know only these kinds. */
interface Common {
  key: string;
  /** In English; tools/translations.json has it in other languages. */
  title: string;
  /** Left out of the tables that the window uses where the generator does not run: each option multiplies them. */
  live?: true;
}
export interface ColourOption extends Common {
  type: 'colour';
  default: string;
}
export interface ChoiceOption extends Common {
  type: 'choice';
  values: { value: string; title: string }[];
  default: string;
  /** It changes no colours, only sizes. */
  sizes?: true;
}
export interface SwitchOption extends Common {
  type: 'switch';
  off: string;
  on: string;
  default: string;
}
export type Option = ColourOption | ChoiceOption | SwitchOption;
export type Values = Record<string, string>;

export function normalizeSeed(seed: string): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(seed.trim());
  if (!match) throw new Error(`bad colour "${seed}": use #RRGGBB`);
  return `#${match[1]!.toUpperCase()}`;
}

export const valuesOf = (option: ChoiceOption | SwitchOption): string[] => (option.type === 'switch' ? [option.off, option.on] : option.values.map((one) => one.value));

/** Every option with a value: what is missing or wrong gets the default, and `warn` hears about the wrong ones. */
export function complete(options: readonly Option[], given: Record<string, unknown>, warn: (text: string) => void = () => {}): Values {
  for (const key of Object.keys(given)) if (!options.some((option) => option.key === key)) warn(`unknown option "${key}"`);
  return Object.fromEntries(options.map((option) => {
    const value = given[option.key];
    if (value === undefined) return [option.key, option.default];
    const good = option.type === 'colour' ? /^#?[0-9a-f]{6}$/i.test(String(value)) : valuesOf(option).includes(String(value));
    if (!good) warn(`${option.key} cannot be "${String(value)}", used ${option.default}`);
    return [option.key, !good ? option.default : option.type === 'colour' ? normalizeSeed(String(value)) : String(value)];
  }));
}
