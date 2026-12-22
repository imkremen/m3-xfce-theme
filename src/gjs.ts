/**
 * The generator on the user's computer: apply.sh runs it with gjs, the JavaScript of GNOME, which MX Linux has.
 * `npm run bundle` puts it into tools/generator.js.
 * gjs would take a leading "-" for an option of its own, so frames go without it.
 * Usage: gjs -m generator.js THEME FOLDER rounded|sharp [Picom|xhdpi|Picom-xhdpi]
 */
import GdkPixbuf from 'gi://GdkPixbuf?version=2.0';
import GLib from 'gi://GLib?version=2.0';
import System from 'system';
import { folders, themeOf } from './generate.ts';
import { iconStyles } from './icons.ts';
import { useRenderer } from './images.ts';
import { parseName } from './wheel.ts';

useRenderer((svg, width) => {
  const loader = GdkPixbuf.PixbufLoader.new_with_type('svg');
  loader.connect('size-prepared', (_: unknown, w: number, h: number) => loader.set_size(width, Math.round((h * width) / w)));
  loader.write(new TextEncoder().encode(svg));
  loader.close();
  return loader.get_pixbuf().save_to_bufferv('png', [], [])[1];
});

const [name = '', target, style, frame] = System.programArgs;
try {
  const icons = iconStyles.find((one) => one === style);
  if (!target || !icons) throw new Error('usage: gjs -m generator.js THEME FOLDER rounded|sharp [Picom|xhdpi|Picom-xhdpi]');
  const { theme } = themeOf({ ...parseName(name), name });
  for (const [folder, files] of Object.entries(folders(theme, { styles: [icons], frames: frame ? [`-${frame}`] : [] }))) {
    for (const [file, data] of Object.entries(files)) {
      const path = `${target}/${folder}/${file}`;
      GLib.mkdir_with_parents(GLib.path_get_dirname(path), 0o755);
      GLib.file_set_contents(path, data);
    }
  }
} catch (error) {
  printerr(error instanceof Error ? error.message : String(error));
  System.exit(1);
}
