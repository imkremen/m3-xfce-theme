<img src="tools/onecoat.svg" width="96" alt="">

# Onecoat

English | [Українська](README.uk.md)

A theme generator for Xfce with several styles. You give it one colour, a style and light or dark mode; it makes a matching GTK 2, GTK 3, GTK 4, xfwm4 and Kvantum (Qt) theme and an icon set.

![The dark theme and the Onecoat window](docs/dark.png)

![The same theme, light](docs/light.png)

## How it works

There are no ready-made themes in the project: `apply.sh` makes the one you chose on your computer in a few seconds (it needs `gjs`, which MX Linux has). There are four styles:

- **Material 2025**, after Material 3: round buttons, backgrounds with a touch of the colour. The default.
- **Material 2026**: the same shapes with the newest colours of Material, where the accent is the chosen colour itself and tints the backgrounds too.
- **Facet**, after Fluent 2: small corners, thin borders, a short line beside what is selected.
- **Pearl**, after macOS: capsules, the accent under what is selected, round window buttons on the left.

Facet and Pearl only follow these systems in shapes and colours; they are not made or approved by Microsoft or Apple and contain none of their fonts, icons or files. Blurred and see-through backgrounds are not reproduced.

The easiest way to choose is the Onecoat window (below). The choice is kept in a small theme file, which you can also write yourself, share, and give to `apply.sh`:

```json
{ "format": 1, "style": "pearl", "options": { "seed": "#36618E", "contrast": "high" }, "mode": "light" }
```

`seed` is the colour. All styles have `density` (`compact`, `comfortable`) and `contrast` (`standard`, `high`); both of Material also have the `contrast` `medium`, and `material` the `variant` (`tonal`, `vibrant`, `neutral`) and `tint` (`0` to `3`). An unknown option gets its default and a warning. `"overrides": { "parts.button.radius": 6 }` changes single places of the look; a theme file is only data, so it is safe to open one from someone else. The theme gets a name such as `Blue-Light-46307d`, and its folder has the file as `theme.json`.

For Material there is also a short form, a name:

`M3-<Colour>-<Dark|Light>[-Vibrant][-Contrast][-Tint0|2|3][-Comfortable]`

- `<Colour>`: one of the 24 on the wheel (the names are in `tools/wheel.json`, for example `Violet`, `Green`, `Lagoon`) or your own `RRGGBB` code.
- `-Vibrant`: stronger colours. `-Contrast`: text of at least 7:1.
- `-Tint`: how much colour the backgrounds have. `0` is grey, no mark is the usual Material 3 look, `2` and `3` follow the Material 3 Expressive specification (2025), where the Expressive and Vibrant schemes have such backgrounds. In a light theme, `3` also makes the background one tone darker.
- `-Comfortable`: buttons, fields and rows of 32 px instead of 24, and a title bar of 40 px. Meant for touch screens. The panel stays the same: its height is set in its own preferences.

When you choose another theme, `apply.sh` removes the previous one that it made.

## Package for MX Linux and Debian

Download the `.deb` from [Releases](https://github.com/imkremen/onecoat/releases), then:

```sh
sudo apt install ./onecoat_0.3.0_all.deb
onecoat --panel M3-Violet-Dark
```

Until version 0.2.1 the project was called `m3-xfce-theme`. The new package replaces the old one, and your theme and choices stay.

The package installs the generator, the Onecoat window in Settings and the `onecoat` command; it does not change the look of the system by itself. Without options the command opens the window; with options it does the same as `sh tools/apply.sh` below. `onecoat picom on` and `off` stand for `tools/picom.sh`, and `onecoat updater-icons` for `tools/mx-updater-icons.sh`.

### Upgrade

Install the newer `.deb` over the old one (`onecoat` replaces the package `m3-xfce-theme`, so `apt` asks to remove that one), then log out and in: shortly after the login the theme in use is made again with the new version, and the panel blinks for a second. The choices stay. Copies for administrator programs (`--system`) need the password, so apply the theme once more with that option. A theme that you no longer use is not turned on.

### Bring back the earlier look

```sh
onecoat restore
sudo apt remove onecoat
```

The first command (`sh tools/restore.sh` without the package) brings back the theme, icons, window frames and panel settings from before the first run, turns off picom and the schedule, and removes the themes and autostart entries it made. Programs pinned to the panel stay. It asks for the password only if something was copied to `/usr` (`--system` or `updater-icons`). If you have already chosen another theme yourself, the command leaves it alone. `picom` itself stays installed.

You can also remove the package without `restore`: the themes are in each user's home folder and keep working.

To build the package from the code, run `npm run deb`; the file appears in `dist/`. This does not need `dpkg`.

## Building for development

You need this only to change the generator itself. After changes in `src/`, run `npm run bundle`: it updates `tools/generator.js` and `tools/wheel.json`, which `apply.sh` uses.

```sh
npm install
npm run build -- --style material --seed "#6750A4" --mode dark --name Violet-Dark
```

`--style`: `material` (default), `material-2026`, `facet` or `pearl`. `--mode`: `light` or `dark`. The next options are those of the style. `--variant`: `tonal` (default), `vibrant`, a stronger palette, or `neutral`, an almost grey one. `--contrast`: `standard` (default), `medium` (only the two of Material) or `high`: text of at least 7:1 and visible borders on buttons and fields. `--tint`: `0`, `1` (default), `2` or `3`. `--density`: `compact` (default) or `comfortable`. `--target`: what to make, separated by commas: `gtk`, `xfwm4`, `kvantum`, `icons`, `cinnamon`, `openbox`, `terminal`, `editor`, `colours` (default: all of them). `--name` is optional. The result is `dist/<name>/`, `dist/<name>-Icons/` and `dist/<name>-Icons-Sharp/`, and window frames with the suffixes `-Picom`, `-xhdpi` and `-Picom-xhdpi`.

| Command | What it does |
|---|---|
| `npm test` | tests of the generator |
| `npm run test:python` | tests of `apply.sh`, `restore.sh`, the schedule and the window, in a temporary home folder |
| `npm run test:pictures` | draws the widgets of GTK 2, 3, 4 and Qt and the window frames of Cinnamon and Openbox with the published version and with yours, and lists what looks different |
| `npm run bundle` | the generator as one file for `apply.sh`, and the colour table for the window |
| `npm run typecheck` | type check |
| `npm run design-system` | design system files in `dist/design-system/project` |
| `npm run compare` | differences between the palettes of the mockup and of the library |
| `python3 tools/check_css.py 3 dist/<name>/gtk-3.0/gtk.css preview.png` | parses the CSS with the real GTK (Linux) and takes a picture of the widgets; for GTK 4 the first argument is `4`, without a picture |

## Installing on MX Linux from the code

```sh
sh tools/apply.sh --panel M3-Violet-Dark
xfconf-query -c xsettings -p /Gtk/FontName -s "Roboto 10"
xfconf-query -c xfwm4 -p /general/title_font -s "Roboto Medium 10"
```

10 pt at 96 dpi is about 13 px. The theme does not set the font, so that it does not override the system settings. The panel height of 32 px is also set in the panel's own preferences.

Smooth window corners (all four) and soft shadows come from picom:

```sh
sudo apt install picom
sh tools/picom.sh on
sh tools/apply.sh --picom M3-Violet-Dark
```

`picom.sh on` turns off the xfwm4 compositor, starts picom with `tools/picom.conf` and adds it to autostart. If picom ends by itself or is removed, the xfwm4 compositor turns on again: without any compositor the Conky clock has a black background. With picom, the Alt+Tab switcher shows large icons instead of window thumbnails, because only the xfwm4 compositor can draw thumbnails. `off` brings the thumbnails back. To turn off only picom, run `sh tools/picom.sh off`, then `apply.sh` without `--picom`. Window frames for picom have the suffix `-Picom`.

`apply.sh` makes the theme, puts it in `~/.themes` and the icons in `~/.local/share/icons`, and turns them on. It needs `python3` (MX Linux has it). For libadwaita programs it also switches the system dark or light mode and writes the colours to `~/.config/gtk-4.0/gtk.css`. If you or another program already have a file there, it stays: the colours go into `onecoat.css` next to it, your file gets one `@import` line, and `restore.sh` removes only that line.

On a screen with 2× window scaling, `apply.sh` chooses the `-xhdpi` frames by itself, and `picom.sh on` doubles the corner radius. After changing the scale, run both again.

`--panel` does three things:

- sets the panel icons to 24 px. This includes the program icons in `docklike`, which otherwise grow with the panel and turn into tiles. The theme draws the marks of open windows there; with another theme they are not visible until you run `restore`;
- removes the shrinking of the volume and battery icons to 80% that MX sets (a copy of the file is kept in `~/.config/gtk-3.0/xfce4-panel-tweaks.css.before-onecoat`);
- replaces the logo on the menu button.

Without it the panel is not changed.

### The Onecoat window

After the first run of `apply.sh` you can change all of this without commands: Settings → Onecoat. It has the styles, a wheel of 24 colours (click or use the arrow keys; pointing at a colour only shows it in the preview), dark or light theme, the options of the chosen style, the icon set, icon corners and logos, icons in menus, automatic icons for new programs, picom and a copy for administrator programs (the system asks for the password). The preview shows your choice on your own wallpaper at once, exactly as the theme will look; nothing in the system changes until you press Apply. Under Individual parts you can change the corners of buttons, fields, menus and windows of any style; they are saved as `overrides` in the theme file, and Default takes them away. The window only runs `apply.sh` and `picom.sh`.

It works from a copy of the generator and the scripts in `~/.local/share/onecoat` (less than 1 MB), so you can remove the project folder. After changes in the project, run `apply.sh` from there to update the copy. The window keeps your own colour until you choose another one, and the `overrides` of your theme file until you choose another style.

To install a theme with any name, built with `npm run build`, run `sh tools/apply.sh NAME dist`.

The Colour of the wallpaper button chooses the colour on the wheel that is closest to the main colour of your picture. If the picture has several, up to four appear next to the button. For a grey picture Material takes its muted palette.

### Languages

The window and the menu entries are in English and 48 other languages; the window follows the language of the system. All the texts are in `tools/translations.json`. Claude, an AI assistant, made the translations, and most of them have not been checked by native speakers, so corrections are welcome. Messages in the terminal are in English.

### Day and night

Off by default. In the Onecoat window you can choose, instead of Dark or Light:

- By the sun: a light theme from sunrise to sunset. The coordinates come from the time zone of the system (for Ukraine this is Kyiv), without the internet or location services, so the difference from your city can be up to half an hour;
- By the clock: you set from what time to what time the theme is light.

The same from the command line: `sh tools/apply.sh --schedule sun M3-Violet-Dark`, `--schedule 07:00-20:00`, `--schedule off`. Without the option the current choice stays.

`apply.sh` makes both themes at once, so switching does not wait for the generator. `day_night.py` in autostart watches the time: it checks the clock every 30 seconds, so the theme is also corrected after sleep. If you choose a completely different theme in the Xfce settings, the schedule leaves it alone. Xfce 4.22 will have a schedule of its own; while that one is on, ours waits.

With `--system`, both themes are copied to `/usr/share`, and administrator programs opened after the switch use the same one as the rest. The password is needed once, not every time.

### Flatpak programs

Most of them cannot see the home folder. Where Flatpak is installed, `apply.sh` also puts the theme where Flatpak looks for theme extensions (`~/.local/share/flatpak/extension`), so GTK 3 programs should find it by themselves; this has not been tried out yet. If they do not, and for GTK 4 and libadwaita programs, give them access to the theme (read-only) once:

```sh
flatpak override --user --filesystem=~/.themes:ro --filesystem=xdg-config/gtk-4.0:ro
```

The first permission is for GTK 3 and GTK 4 programs, the second for libadwaita. Flatpak shows the theme's icons by itself. To undo: `flatpak override --user --nofilesystem=~/.themes --nofilesystem=xdg-config/gtk-4.0`. Some programs (for example, GNOME Calculator) have a generic gear icon on the panel, although the icon in the menu is right: the panel plugin cannot match their window to the menu entry.

### Menus and administrator programs

`--no-menu-icons` removes icons from menus, `--menu-icons` brings them back. Without these options the setting is not changed. Newer programs may ignore it.

Programs with administrator rights do not see a theme in the home folder. `sh tools/apply.sh --picom --system M3-Violet-Dark` also copies the theme and icons to `/usr/share` (needs the sudo password). It removes the earlier system copies that `--system` made. Repeat this command after changing the theme, otherwise administrator programs keep the old look. An old system copy does not affect other programs: each build keeps its icons in a folder of its own.

MX programs are written in Qt 6 and take their look from the GTK 2 theme (`gtk-2.0/gtkrc`, the murrine engine).

### Qt programs with Kvantum

Kvantum knows more states than the GTK 2 theme and also draws Qt 5 programs. Where it is installed, it draws Qt programs with this theme by itself:

```sh
sudo apt install qt-style-kvantum
```

Then log out and in. It does not matter whether you install it before the theme or after: each login checks. Without Kvantum, Qt programs keep the look of the GTK 2 theme. After a theme change, restart open Qt programs.

`sh tools/apply.sh --qt system M3-Violet-Dark` never uses Kvantum and brings back its earlier theme, `--qt auto` returns to the usual behaviour. The check is a line in `~/.xsessionrc`, which Debian and MX Linux read at login; on other systems set `QT_STYLE_OVERRIDE=kvantum` yourself. If you already set this variable to another style, it stays.

### Terminals and text editors

`apply.sh` puts a colour scheme called Onecoat among the presets of Xfce Terminal, kitty, Alacritty and of editors with GtkSourceView (Mousepad, Xed, gedit, GNOME Text Editor), where these programs are installed. By itself this changes nothing: you choose the scheme in the program.

`sh tools/apply.sh --programs on M3-Violet-Dark` lets Xfce Terminal, kitty (0.38 and newer) and Mousepad take the colours at once and follow every change of the theme, day and night included; `--programs off` gives them their earlier colours back. In the Onecoat window this is the tick Terminal and text editor in the colours of the theme. For Alacritty add `"~/.config/alacritty/themes/onecoat.toml"` to `import` in your `alacritty.toml`; it reads a changed file again by itself.

On LXQt, LXDE, Budgie and with plain Openbox or labwc the theme also has window frames, a menu and a window switcher for Openbox (`openbox-3/themerc`). Onecoat does not switch them on, because these programs keep the name of the theme among other settings of yours: choose the theme in the settings of Openbox (`obconf`, `obconf-qt`), or write its name into `<theme><name>` in `~/.config/labwc/rc.xml`. New and not tried yet on these desktops; Openbox 3.6 and labwc 0.7 drew it right on a test screen.

All colours but "black" have at least the contrast of text on the background, in the light theme too.

### Colours for other programs

Programs that read no theme, such as a status bar or Conky, can take the colours of the theme in use from `~/.local/share/onecoat/colours.json`. Every change of the theme writes it again; `restore.sh` removes it.

```json
{ "format": 1, "name": "Violet-Dark-2bf77a", "mode": "dark", "highContrast": false,
  "colours": { "window": "#1D1B20", "text": "#E6E0E9", "accent": "#CFBDFE", "onAccent": "#36275D", "…": "…" },
  "terminal": ["#36343A", "…"], "colors": { "primary": { "dark": { "color": "#CFBDFE" }, "default": { "color": "#CFBDFE" } }, "…": {} } }
```

The names are those of the design (`surfaceNames` in `src/core/design.ts`): a new colour only adds a line, and `format` changes only when a line changes its meaning or goes away. `terminal` has the 16 colours of a terminal. `colors` has the same colours by the names of the Material roles, in the form of [matugen](https://github.com/InioX/matugen), so its templates can use them: `matugen --import-json`. Next to it lies `base16.yaml`, a scheme for templates of [tinted-theming](https://github.com/tinted-theming/home).

## Icons

The icon set does not depend on the style. Besides ours you can choose any set installed in the system, in the window or with `--icon-set Papirus`; if it has a dark and a light half, such as `Papirus-Dark` and `Papirus-Light`, the right one is used. `--icon-set own` goes back. The rest of this section is about our set.

Large program logos (desktop, window switcher, Thunar in icon view) have one colour by default: an outline on a tile or, where there is no outline, the logo itself in shades of one colour. `sh tools/apply.sh --logos color M3-Violet-Dark` keeps the logos' own colours, `--logos mono` goes back to one colour. Without the option the previous choice stays; it applies to all themes.

Icons up to 24 px are outlines, larger ones are tiles of one colour. Only folders are darker, and only error and warning signs have colours of their own. Files are pages with a sign of their type.

The generator draws every name for which Papirus has a symbolic icon, every item of the Settings window and the MX Linux tools. `tools/fill-icons.py` adds the other names during installation:

- a name that is a link in Papirus gets our drawing;
- an unknown file type gets a page by the `documentRules` in `src/targets/icon-extras.ts`;
- any other program keeps its logo on the common tile, as an outline from Arcticons or from `programOutlines` in `src/targets/icon-extras.ts`. If there is no outline, an installed program takes the drawing of its purpose from the `Categories` of its menu entry (editor, calculator, mail). If the purpose is unknown too, the logo is turned into one colour; the tray uses the one-colour Papirus icons.

Programs that Papirus knows are ready in advance and have the right icon as soon as you install them. If a new program comes with a picture of its own, its icon becomes the same style after the next login (Flatpak programs are included). For this, `apply.sh` adds the autostart entry M3 icons for new programs and copies `fill-icons.py` and `arcticons.json` to `~/.local/share/onecoat`. To turn it off, clear the tick in the Onecoat window or in Session and Startup (or use `--no-login-icons`): running `apply.sh` again does not turn it back on. If you do not want to wait for a login, run `apply.sh` again. Only `--system` updates the copy in `/usr/share` for administrator programs. Papirus must be installed (MX Linux has it).

`--icons sharp` turns on icons with square corners and sharp line ends, `--icons rounded` goes back to rounded ones (default). Without the option the current choice stays.

MX Updater does not read the icon theme. Instead of the green box it can show an arrow with a dot in the theme colour when there are updates, and a tick when there are none. `sh tools/mx-updater-icons.sh` sets these icons up once (needs the sudo password).

The program outlines in `tools/arcticons.json` were drawn by the [Arcticons](https://github.com/Arcticons-Team/Arcticons) project, licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); the theme changes their colour, thickness and line ends. If you share the theme, keep this link and the same licence for these drawings. The file is made by `python3 tools/import-arcticons.py <copy of Arcticons-Linux> <icons/white folder of Arcticons>`. `tools/arcticons-programs.txt` says which drawings of the main set belong to which program: the same name there does not always mean the same program, so check new lines by eye.

The log-out button on the panel and in Whisker Menu has a power sign, because it opens a window with all the actions. In the Log Out window itself there is a door: Xfce uses one name, `xfsm-logout`, for both, so the drawing depends on the size.

## One source for the look

A style (`src/styles/`) is a function that turns the options into a design: plain data about each element, its colours, sizes, corners and states (`src/core/design.ts`). Targets (`src/targets/`) only translate a design: `emit.ts` into CSS for GTK 3 and GTK 4 and into gtkrc for GTK 2 and Qt, `kvantum.ts`, `xfwm4.ts` and `icons.ts` into pictures. A style does not know about toolkits, and a target does not know which style it draws; tests check this, and also that every text of every style can be read. A new style is a folder in `src/styles/` and a word in `src/styles/index.ts`; the window shows its options by itself.

The files of the targets say which selector draws which element and work around the peculiarities of the libraries. They have no colours of their own.

State sheets for checking on Linux: `tools/states/gtk3.py` and `tools/states/qt.py` save a picture, `tools/states/gtk4.py` shows a window.

## Design system

`design-system/` describes the colours, sizes and components of the theme; the values come from `src/`. A comparison with macOS, Windows and Ubuntu and a list of improvements are in `design-system/COMPARISON.md`.

## Limits

- Version 0.3.0 was tested on MX Linux 25.4 in a virtual machine and, more briefly, in a live session of Xubuntu 26.04; not on a real HiDPI screen.
- The FeatherPad text area, the galculator display and the Geany editor take colours from their own settings. Firefox has its own look and follows only the dark or light mode.
- Programs that use libhandy (dconf Editor, Passwords and Keys, Print Settings, PDF Arranger, GNOME Help) always use Adwaita: the library does not read GTK 3 themes.
- VLC and luckyBackup are written in Qt 5 and stay light until `qt5-gtk2-platformtheme` is installed (`sudo apt install qt5-gtk2-platformtheme`). luckyBackup sets the colours of its labels itself, and some are hard to see on a dark background.
- Qt programs started from a terminal with `sudo` look different: `sudo` does not pass `QT_QPA_PLATFORMTHEME` to them. Started from the menu, they look right.
- In Qt programs the selected row has a medium tone of the accent, not the colour GTK programs have: MX Tools also write labels in the selection colour, while MX Conky and MX Network Assistant put plain text and icons on it. Both stay readable, but the contrast of that text and those icons is lower than elsewhere.
- nomacs, the Onboard on-screen keyboard, Xfce Notes, Strawberry and hardinfo2 have some colours of their own. The About window of VLC is white with white text.
- In Qt programs with a dark theme, the label of a button that is both switched on and disabled is almost invisible: GTK 2 has no separate state for this combination.
- With Kvantum, programs written in QML, such as MX Tools, take only its colours.
- Links in Qt 6 programs stay blue: the colour from the GTK 2 theme does not reach them.
- Clipman and MX Updater do not notice a theme change, so `apply.sh` makes them draw the icon again. Other tray programs may update it only after a restart. The icon for safe USB removal is built into MX, and the theme does not replace it.
- The `docklike` 0.4.3 panel plugin sometimes does not notice that a window lost focus when another one opens. Two windows are then marked as active until you switch between them.
- `docklike`, which MX Linux uses to show open windows, draws marks in its own fixed colours. The theme's marks appear there only after `--panel`.
- A program that gives a file instead of an icon name (luckyBackup, gxkb, the MX installer) keeps its own picture. LibreOffice, Firefox and Thunderbird have their own icons inside their windows.
- libadwaita programs do not read `~/.themes`: they take only the colours and the mode that `apply.sh` writes.
- Without picom only the top corners of the frame are rounded, and their edges are stepped: xfwm4 cuts out the window without partial transparency. Whisker Menu is then rectangular.
- With picom, windows have no outline: picom cuts the finished picture of the window, and the line would break at the corners. A shadow separates the window from the background.
- You resize a window by its side or bottom edge, which is 4 px wide; Alt with the right mouse button is easier.
- Window frames exist only for 1× and 2× scaling, not for fractional scales.
- Disabled elements (38%) do not reach 4.5:1. WCAG does not limit them.

## Licences

- Code, icon drawings and design: © 2026 Volodymyr Hrebnov, [GPL-3.0-or-later](LICENSE).
- Outlines of program logos in `tools/arcticons.json`: the [Arcticons](https://github.com/Arcticons-Team/Arcticons) project, [CC BY-SA 4.0](LICENSES/CC-BY-SA-4.0.txt). Colour, thickness and line ends were changed. The logos themselves are trademarks of their owners.
- The greys, corners and durations of the Facet style: [microsoft/fluentui](https://github.com/microsoft/fluentui), Microsoft Corporation, [MIT](LICENSES/MIT-fluentui.txt).
- `@material/material-color-utilities` (built into `tools/generator.js`): Google LLC, [Apache-2.0](LICENSES/Apache-2.0.txt).

The Papirus icons are not part of the project: the theme refers to the set installed in the system.
