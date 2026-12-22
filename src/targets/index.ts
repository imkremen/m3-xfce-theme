import type { Theme } from '../core/design.ts';
import { header } from './css.ts';
import { gtk2Rc } from './gtk2.ts';
import { gtk3Css } from './gtk3.ts';
import { adwaitaColors, gtk4Css } from './gtk4.ts';
import { ownFolder, withoutCopies } from './icon-folder.ts';
import { iconFiles, iconStyles, type IconStyle } from './icons.ts';
import { gtkAssets, type Files } from './images.ts';
import { kvantumFiles } from './kvantum.ts';
import { xfwm4Files } from './xfwm4.ts';

/** What the user chose besides the look, or everything when nobody asks. */
export interface Context {
  corners: readonly IconStyle[];
  frames: readonly string[];
}

/**
 * What a theme can be made for. A target turns a design into folders, by their suffix after the name of the theme;
 * '' is the folder of the theme itself, which several targets fill. None of them needs another one.
 */
interface Target {
  folders(theme: Theme, context: Context): Record<string, Files>;
}

const under = (folder: string, files: Files): Files => Object.fromEntries(Object.entries(files).map(([file, data]) => [`${folder}/${file}`, data]));

/** Extra window frames. */
const frameShapes: Record<string, [square: boolean, scale: number]> = { '-Picom': [true, 1], '-xhdpi': [false, 2], '-Picom-xhdpi': [true, 2] };

export const targets = {
  /** GTK 2, 3, 4 and libadwaita. Qt programs follow GTK 2 where the system says so, as MX Linux does. */
  gtk: {
    folders: (theme) => ({
      '': {
        'gtk-2.0/gtkrc': gtk2Rc(theme),
        'gtk-3.0/gtk.css': gtk3Css(theme),
        'gtk-4.0/gtk.css': gtk4Css(theme),
        // libadwaita ignores themes; apply.sh copies this file to ~/.config/gtk-4.0/gtk.css.
        'gtk-4.0/libadwaita.css': header(theme) + adwaitaColors(theme.surfaces),
        ...under('gtk-3.0/assets', gtkAssets(theme)),
        ...under('gtk-4.0/assets', gtkAssets(theme)),
      },
    }),
  },
  /** Window frames of Xfce. */
  xfwm4: {
    folders: (theme, { frames }) => ({
      '': under('xfwm4', xfwm4Files(theme)),
      ...Object.fromEntries(frames.map((suffix) => [suffix, under('xfwm4', xfwm4Files(theme, ...frameShapes[suffix]!))])),
    }),
  },
  /** Qt 5 and Qt 6 programs through Kvantum, which also looks for themes in ~/.themes/NAME/Kvantum. */
  kvantum: { folders: (theme) => ({ '': under('Kvantum', kvantumFiles(theme)) }) },
  icons: {
    folders: (theme, { corners }) => Object.fromEntries(corners.map((style) => [style === 'sharp' ? '-Icons-Sharp' : '-Icons', ownFolder(withoutCopies(iconFiles(theme, style)))])),
  },
} satisfies Record<string, Target>;

export type TargetName = keyof typeof targets;
export const targetNames = Object.keys(targets) as TargetName[];
export const everything: Context = { corners: iconStyles, frames: Object.keys(frameShapes) };
