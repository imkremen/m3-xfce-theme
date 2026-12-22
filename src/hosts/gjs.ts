/**
 * The generator on the user's computer: apply.sh runs it with gjs, the JavaScript of GNOME, which MX Linux has.
 * `npm run bundle` puts it into tools/generator.js.
 * gjs would take a leading "-" for an option of its own, so frames go without it.
 * Usage: gjs -m generator.js FILE.json dark|light FOLDER rounded|sharp [Picom|xhdpi|Picom-xhdpi]
 *        gjs -m generator.js preview    answers the Onecoat window, a line for a line (`answer` in src/generate.ts)
 * It prints the name of the theme that it made. Only the targets of use on the desktop are made (XDG_CURRENT_DESKTOP);
 * where the desktop is not known, all of them.
 */
import GdkPixbuf from 'gi://GdkPixbuf?version=2.0';
import GLib from 'gi://GLib?version=2.0';
import System from 'system';
import { readThemeFile } from '../core/theme-file.ts';
import { answer, folders, make } from '../generate.ts';
import { iconStyles } from '../targets/icons.ts';
import { targetsFor } from '../targets/index.ts';
import { useRenderer } from '../targets/images.ts';

useRenderer((svg, width) => {
  const loader = GdkPixbuf.PixbufLoader.new_with_type('svg');
  loader.connect('size-prepared', (_: unknown, w: number, h: number) => loader.set_size(width, Math.round((h * width) / w)));
  loader.write(new TextEncoder().encode(svg));
  loader.close();
  return loader.get_pixbuf().save_to_bufferv('png', [], [])[1];
});

const [choice, mode, target, style, frame] = System.programArgs;
if (choice === 'preview') {
  // Until the window closes the pipe. print() writes the whole line at once.
  const input = GLib.IOChannel.unix_new(0);
  input.set_encoding(null);
  for (;;) {
    const [status, line] = input.read_line();
    if (status !== GLib.IOStatus.NORMAL || line === null) break;
    print(answer(line));
  }
  System.exit(0);
}
try {
  const icons = iconStyles.find((one) => one === style);
  if (!choice || !target || !icons || (mode !== 'dark' && mode !== 'light')) throw new Error('usage: gjs -m generator.js FILE.json dark|light FOLDER rounded|sharp [Picom|xhdpi|Picom-xhdpi]');
  const made = make(readThemeFile(new TextDecoder().decode(GLib.file_get_contents(choice)[1])), mode);
  for (const line of made.warnings) printerr(`warning: ${line}`);
  for (const [folder, files] of Object.entries(folders(made, targetsFor(GLib.getenv('XDG_CURRENT_DESKTOP') ?? ''), { corners: [icons], frames: frame ? [`-${frame}`] : [] }))) {
    for (const [file, data] of Object.entries(files)) {
      const path = `${target}/${folder}/${file}`;
      GLib.mkdir_with_parents(GLib.path_get_dirname(path), 0o755);
      GLib.file_set_contents(path, data);
    }
  }
  print(made.theme.name);
} catch (error) {
  printerr(error instanceof Error ? error.message : String(error));
  System.exit(1);
}
