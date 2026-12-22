import type { Design, Mode } from '../core/design.ts';
import type { Option, Values } from '../core/options.ts';

export interface Style {
  id: string;
  /** Name for the user. */
  title: string;
  options: Option[];
  /** Takes a value for every option, see `complete`. */
  design(values: Values, mode: Mode): Design;
}
