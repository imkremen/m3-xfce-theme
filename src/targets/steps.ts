/**
 * What a target changes in the system, as data. The target only says it, in `theme.json`; tools/steps.py carries it out
 * and tools/journal.py writes down what was there before, so nothing here needs a way back of its own.
 *
 * In a value `{theme}` stands for the name of the theme, `{frame}` for the suffix of the chosen window frames, `{icons}`
 * for the icon theme in use (ours, or a set of the system that the user chose) and `{arch}` for the processor.
 * Places begin with `config:` (~/.config) or `data:` (~/.local/share). steps.py has the list of what may be changed at
 * all, because a theme can come from someone else: a new channel, schema or folder has to be added there too.
 */
interface Common {
  /** Desktops where the step is of use, as XDG_CURRENT_DESKTOP names them. Without it those of the target. */
  desktops?: readonly string[];
}
interface Setting {
  value: string;
  /** Toolkits read a theme again only when its name changes, so a theme that is already on gives way to this one for a moment. */
  reread?: string;
}
export type Step = Common & (
  | ({ do: 'xfconf'; channel: string; property: string } & Setting)
  /** Skipped where the system does not know the schema or the key. */
  | ({ do: 'gsettings'; schema: string; key: string } & Setting)
  /** A copy of a file of the theme. A file of someone else stays. */
  | { do: 'file'; from: string; to: string }
  /** The same for a folder, only where the command `needs` exists. */
  | { do: 'folder'; from: string; to: string; needs?: string }
  /** A style sheet of the user. If they have one of their own, ours goes next to it as `beside`, and theirs gets one @import. */
  | { do: 'css'; from: string; to: string; beside: string }
  /** What is not a simple record: a script that steps.py knows by this name. */
  | { do: 'adapter'; name: 'kvantum' | 'corners'; values: readonly string[] }
);

export const XFCE = ['XFCE'] as const;
export const CINNAMON = ['X-CINNAMON'] as const;
