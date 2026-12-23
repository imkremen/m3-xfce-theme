import type { Theme } from '../core/design.ts';
import { header } from './css.ts';
import { gtk2Rc } from './gtk2.ts';
import { gtk3Css } from './gtk3.ts';
import { adwaitaColors, gtk4Css } from './gtk4.ts';
import { ownFolder, withoutCopies } from './icon-folder.ts';
import { iconFiles, iconStyles, type IconStyle } from './icons.ts';
import { gtkAssets, type Files } from './images.ts';
import { cinnamonCss } from './cinnamon.ts';
import { base16, coloursJson } from './colours.ts';
import { sourceView } from './editor.ts';
import { kvantumFiles } from './kvantum.ts';
import { openboxFiles } from './openbox.ts';
import { CINNAMON, OPENBOX, XFCE, type Step } from './steps.ts';
import { alacritty, kitty, xfceTerminal, xfceTerminalSettings } from './terminal.ts';
import { xfwm4Files } from './xfwm4.ts';

/** What the user chose besides the look, or everything when nobody asks. */
export interface Context {
  corners: readonly IconStyle[];
  frames: readonly string[];
}

/** Where a folder of a theme goes: ~/.themes or ~/.local/share/icons. */
export type Place = 'themes' | 'icons';

/**
 * What a theme can be made for. A target turns a design into folders, by their suffix after the name of the theme;
 * '' is the folder of the theme itself, which several targets fill. None of them needs another one.
 * A target also says where it is of use, so that a desktop gets only its own, where its folders go, and what has to
 * change in the system (src/targets/steps.ts), so that apply.sh and restore.sh do all of it without knowing the targets.
 */
interface Target {
  /** Desktops where it is of use, as XDG_CURRENT_DESKTOP names them; none for every desktop. */
  desktops: readonly string[];
  place: Place;
  folders(theme: Theme, context: Context): Record<string, Files>;
  steps(theme: Theme): Step[];
}

const under = (folder: string, files: Files): Files => Object.fromEntries(Object.entries(files).map(([file, data]) => [`${folder}/${file}`, data]));

/** Extra window frames. */
const frameShapes: Record<string, [square: boolean, scale: number]> = { '-Picom': [true, 1], '-xhdpi': [false, 2], '-Picom-xhdpi': [true, 2] };

export const targets = {
  /** GTK 2, 3, 4 and libadwaita. Qt programs follow GTK 2 where the system says so, as MX Linux does. */
  gtk: {
    desktops: [],
    place: 'themes',
    folders: (theme) => ({
      '': {
        'gtk-2.0/gtkrc': gtk2Rc(theme),
        'gtk-3.0/gtk.css': gtk3Css(theme),
        // Programs of libhandy take a dark theme only if it has this file; without it they fall back to Adwaita.
        ...(theme.mode === 'dark' ? { 'gtk-3.0/gtk-dark.css': '@import url("gtk.css");\n' } : {}),
        'gtk-4.0/gtk.css': gtk4Css(theme),
        // For ~/.config/gtk-4.0, see the steps.
        'gtk-4.0/libadwaita.css': header(theme) + adwaitaColors(theme.surfaces),
        ...under('gtk-3.0/assets', gtkAssets(theme)),
        ...under('gtk-4.0/assets', gtkAssets(theme)),
      },
    }),
    steps: ({ mode, windowButtons: { side } }) => {
      const scheme = mode === 'dark' ? 'prefer-dark' : 'default';
      const left = 'close,minimize,maximize:';
      return [
        { do: 'xfconf', channel: 'xsettings', property: '/Net/ThemeName', value: '{theme}', reread: 'Adwaita', desktops: XFCE },
        { do: 'gsettings', schema: 'org.cinnamon.desktop.interface', key: 'gtk-theme', value: '{theme}', reread: 'Adwaita', desktops: CINNAMON },
        // Without this step the side is the one that the user had before.
        ...(side === 'left' ? [
          { do: 'xfconf', channel: 'xsettings', property: '/Gtk/DecorationLayout', value: left, desktops: XFCE },
          { do: 'gsettings', schema: 'org.cinnamon.desktop.wm.preferences', key: 'button-layout', value: left, desktops: CINNAMON },
        ] satisfies Step[] : []),
        // libadwaita ignores themes: it follows the system light or dark mode and the style sheet of the user.
        { do: 'gsettings', schema: 'org.gnome.desktop.interface', key: 'color-scheme', value: scheme },
        // The portal of Xfce and Cinnamon has its own. The accent it takes from accent_color of the GTK 3 theme.
        { do: 'gsettings', schema: 'org.x.apps.portal', key: 'color-scheme', value: scheme },
        { do: 'css', from: 'gtk-4.0/libadwaita.css', to: 'config:gtk-4.0/gtk.css', beside: 'onecoat.css' },
        // Programs from Flatpak see a theme as an extension, without a permission for ~/.themes.
        { do: 'folder', from: 'gtk-3.0', to: 'data:flatpak/extension/org.gtk.Gtk3theme.{theme}/{arch}/3.22', needs: ['flatpak'] },
      ];
    },
  },
  /** Window frames of Xfce. */
  xfwm4: {
    desktops: XFCE,
    place: 'themes',
    folders: (theme, { frames }) => ({
      '': under('xfwm4', xfwm4Files(theme)),
      ...Object.fromEntries(frames.map((suffix) => [suffix, under('xfwm4', xfwm4Files(theme, ...frameShapes[suffix]!))])),
    }),
    steps: ({ windowButtons: { side, title }, metrics, parts }) => [
      { do: 'xfconf', channel: 'xfwm4', property: '/general/theme', value: '{theme}{frame}', reread: 'Default' },
      { do: 'xfconf', channel: 'xfwm4', property: '/general/title_alignment', value: title },
      ...(side === 'left' ? [{ do: 'xfconf', channel: 'xfwm4', property: '/general/button_layout', value: 'CHM|' }] satisfies Step[] : []),
      // picom rounds windows, menus and tooltips as the theme does.
      { do: 'adapter', name: 'corners', values: [metrics.windowRadius, metrics.menuRadius, parts.tooltip.radius].map(String) },
    ],
  },
  /** Qt 5 and Qt 6 programs through Kvantum, which also looks for themes in ~/.themes/NAME/Kvantum. */
  kvantum: {
    desktops: [],
    place: 'themes',
    folders: (theme) => ({ '': under('Kvantum', kvantumFiles(theme)) }),
    steps: () => [{ do: 'adapter', name: 'kvantum', values: ['{theme}'] }],
  },
  icons: {
    desktops: [],
    place: 'icons',
    folders: (theme, { corners }) => Object.fromEntries(corners.map((style) => [style === 'sharp' ? '-Icons-Sharp' : '-Icons', ownFolder(withoutCopies(iconFiles(theme, style)))])),
    steps: () => [
      { do: 'xfconf', channel: 'xsettings', property: '/Net/IconThemeName', value: '{icons}', reread: 'Papirus', desktops: XFCE },
      { do: 'gsettings', schema: 'org.cinnamon.desktop.interface', key: 'icon-theme', value: '{icons}', reread: 'Adwaita', desktops: CINNAMON },
    ],
  },
  /** The shell of Cinnamon: panel, menus, notifications. Its window frames come from the GTK 3 theme. */
  cinnamon: {
    desktops: CINNAMON,
    place: 'themes',
    folders: (theme) => ({ '': { 'cinnamon/cinnamon.css': cinnamonCss(theme) } }),
    steps: () => [{ do: 'gsettings', schema: 'org.cinnamon.theme', key: 'name', value: '{theme}', reread: 'cinnamon' }],
  },
  /**
   * Window frames of Openbox and labwc, which LXQt, LXDE and Budgie use. Both keep the name of the theme in an XML file with
   * everything else that the user has set, so nothing here chooses the theme for them.
   */
  openbox: {
    desktops: OPENBOX,
    place: 'themes',
    folders: (theme) => ({ '': under('openbox-3', openboxFiles(theme)) }),
    steps: () => [],
  },
  /**
   * Colour schemes of terminals. Putting a scheme where the program lists it changes nothing by itself; that the program
   * uses it is a choice of the user, because people choose the colours of a terminal with care.
   */
  terminal: {
    desktops: [],
    place: 'themes',
    folders: (theme) => ({ '': under('terminal', { 'xfce4-terminal.theme': xfceTerminal(theme), 'kitty.conf': kitty(theme), 'alacritty.toml': alacritty(theme) }) }),
    steps: (theme) => [
      { do: 'file', from: 'terminal/xfce4-terminal.theme', to: 'data:xfce4/terminal/colorschemes/onecoat.theme', needs: ['xfce4-terminal'] },
      { do: 'file', from: 'terminal/kitty.conf', to: 'config:kitty/themes/onecoat.conf', needs: ['kitty'] },
      { do: 'file', from: 'terminal/alacritty.toml', to: 'config:alacritty/themes/onecoat.toml', needs: ['alacritty'] },
      ...xfceTerminalSettings(theme).map(([property, value, type]): Step => ({
        do: 'xfconf', channel: 'xfce4-terminal', property, value, ...(type === 'bool' ? { type } : {}), needs: ['xfce4-terminal'], choice: 'programs', desktops: XFCE,
      })),
      // kitty reads the first or the second one by the mode of the desktop, and the last where the desktop has none. For a
      // light theme we set none.
      ...[theme.mode, 'no-preference'].map((mode): Step => ({ do: 'file', from: 'terminal/kitty.conf', to: `config:kitty/${mode}-theme.auto.conf`, needs: ['kitty'], choice: 'programs' })),
    ],
  },
  /** Text editors with GtkSourceView: the same rule as for terminals. */
  editor: {
    desktops: [],
    place: 'themes',
    folders: (theme) => ({ '': { 'gtksourceview/onecoat.xml': sourceView(theme) } }),
    steps: () => [
      { do: 'file', from: 'gtksourceview/onecoat.xml', to: 'data:gtksourceview-4/styles/onecoat.xml', needs: ['mousepad', 'xed', 'gedit'] },
      { do: 'file', from: 'gtksourceview/onecoat.xml', to: 'data:gtksourceview-5/styles/onecoat.xml', needs: ['gnome-text-editor'] },
      { do: 'gsettings', schema: 'org.xfce.mousepad.preferences.view', key: 'color-scheme', value: 'onecoat', needs: ['mousepad'], choice: 'programs' },
    ],
  },
  /** The colours by their names, for programs that do not read any theme: a status bar, Conky, templates of others. */
  colours: {
    desktops: [],
    place: 'themes',
    folders: (theme) => ({ '': { 'colours.json': coloursJson(theme), 'base16.yaml': base16(theme) } }),
    steps: () => ['colours.json', 'base16.yaml'].map((file): Step => ({ do: 'file', from: file, to: `data:onecoat/${file}` })),
  },
} satisfies Record<string, Target>;

export type TargetName = keyof typeof targets;

/** The steps of some targets for theme.json. Each knows its target, so that one target can be undone without the others. */
export function stepsOf(theme: Theme, only: readonly TargetName[]): (Step & { target: TargetName })[] {
  return only.flatMap((name) => {
    const target: Target = targets[name];
    return target.steps(theme).map((step) => ({ target: name, ...step, desktops: step.desktops ?? target.desktops }));
  });
}

export const targetNames = Object.keys(targets) as TargetName[];
/**
 * The targets of use on a desktop. XDG_CURRENT_DESKTOP may list several names, such as "ubuntu:GNOME"; without any
 * the desktop is not known, and every target is made.
 */
export function targetsFor(desktop = ''): TargetName[] {
  const names = desktop.split(':').map((one) => one.trim().toUpperCase()).filter(Boolean);
  if (!names.length) return targetNames;
  return targetNames.filter((one) => !targets[one].desktops.length || targets[one].desktops.some((wanted) => names.includes(wanted)));
}
export const everything: Context = { corners: iconStyles, frames: Object.keys(frameShapes) };
