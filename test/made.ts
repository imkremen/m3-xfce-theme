import '../src/hosts/node.ts';
import type { Theme } from '../src/core/design.ts';
import { folders, themeOf, type Options } from '../src/generate.ts';
import { iconFiles } from '../src/targets/icons.ts';
import type { Files } from '../src/targets/images.ts';

/** A theme with the contents of its folders. The icons are as they are drawn, before copies become links. */
export function generate(options: Options): { theme: Theme; files: Files; icons: Files; frames: Record<string, Files> } {
  const made = themeOf(options);
  const { name } = made.theme;
  const { [name]: files, ...frames } = folders(made, ['gtk', 'xfwm4', 'kvantum', 'colours']);
  return { theme: made.theme, files: files!, icons: iconFiles(made.theme), frames: Object.fromEntries(Object.entries(frames).map(([folder, all]) => [folder.slice(name.length), all!])) };
}
