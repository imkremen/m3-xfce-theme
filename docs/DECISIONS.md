# Files, decisions and quirks of the toolkits

## Files
- `prototype/build.py`: the source of the mock-up. Palettes in `P`, roles in `K`, icons (SVG outlines 24x24) in `I`. Run: `python3 prototype/build.py`, it overwrites `*.dc.html` and `canvas.json`.
- `prototype/Main.dc.html`: the desktop, dark theme.
- `prototype/Menu.dc.html`: light theme, open menu.
- `prototype/Widgets.dc.html`: the states of widgets, the main reference for the GTK CSS.
- `.dc.html` files need `support.js` from the Claude Design canvas, so they do not show in a browser by themselves. Read them as a specification, edit `build.py`.

- Checking the code: `npm run typecheck` (TypeScript 7), `npm run lint` (oxlint, rules in `.oxlintrc.json`), `npm test`. There is no formatter on purpose: it would break up the long lines of CSS and the icon tables. TypeScript 7 on Windows fails with "lib.d.ts does not exist" if the path to it has 260 characters or more: then a folder with a shorter path is needed.
- Before 0.3.0 the project was called `m3-xfce-theme`. `tools/migrate.sh` moves the folder, the autostart entries, the line in `~/.xsessionrc` and the copies of settings; the old path stays as a link, because the watcher of the schedule and the picom of the current session were started from it. The names of themes `M3-…` do not change: that is the name of the style, not of the project.
- `packaging/`: the package. The version stands in `package.json` and in `packaging/changelog`, the build checks that they are the same. The scripts lie in `/usr/share/onecoat`; an `apply.sh` started from there makes no menu entry, because the package has it. Add a new file for `apply.sh` both to the list of copies in it and to `packaging/build_deb.py` (a test checks it).
- `tools/translations.json`: all texts of the window, names of colours and menu entries in 48 languages; the key is the English text. Add a new text in all languages at once (a test checks it). The languages are those that at least a third of the MX programs have; GLib finds shorter codes (`nl` for `nl_BE`). The window was opened in all languages in the VM, the widest is 1145 px (Macedonian). `fit` shortens long labels in the preview.
- `README.md` is in English, `README.uk.md` in Ukrainian: change them together.
- `docs/`: pictures for the README without the user's name in the frame: `dark.png` and `light.png` in English (the windows were started with `LANGUAGE=en`), `*.uk.png` in Ukrainian.

## Decisions on the design
- Source colours: 24 on the wheel, 15° apart (`src/styles/wheel.ts`), among them exactly violet #6750A4, green #3A6A20, blue #36618E; dark and light modes.
- The clickable area is at least 24x24 px (WCAG 2.2, 2.5.8, AA), made for a mouse.
- The panel and the title bar are 32 px, window buttons 24x24, the window radius 16 px.
- Fonts: Roboto 13 px, captions 12, the terminal Roboto Mono 12.
- States: hover 9% over the text colour, pressed 18%, focus 2 px primary with a gap of 2 px, disabled 38% opacity.

## One system
- Change the look of an element only in its style (`src/styles/`), the numbers of Material in `src/styles/material/tokens.ts`. Targets in `src/targets/` have no colours or states of their own and take nothing from `styles/` (a test checks it). Do not write an exception for one style in a target: extend the model (`src/core/design.ts`).
- The files of the Material themes are compared with `test/reference.json`. After an intended change of their look: `npm run reference`.
- What Facet and Pearl share lies in `src/styles/flat.ts`. The numbers of Facet come from `microsoft/fluentui` (MIT), those of Pearl are our own.
- The sidebar has a part of its own, `sidebarRow`: Thunar draws dark outline icons there, and they are hard to see on Pearl's solid accent.
- A row with a line (`marker`) has no line in GTK 3 tables: `treeview` draws every cell separately, and the line would be in each.
- picom gets the corners from the theme (`picom.sh corners`, from `window.corners` in `theme.json`).
- Do not fix small things one by one: if a mistake is possible in several places, change the description or the rule and add a test.
- All icon tiles look alike, whatever the thing is: a device, a program or a setting. Only folders are darker, and only errors and warnings have colours of their own (a test checks it).
- New icon drawings go to `src/targets/icon-extras.ts`; `'@name'` repeats an existing drawing. Names that the set lacks are brought to our style by `tools/fill-icons.py` during installation; it takes the rules from `fill.json`, which the generator writes.
- In `dist` every drawing is written once, the other names are in `links.json`; `fill-icons.py` makes the links, without it the set is incomplete.
- At login `fill-icons.py --login` completes the current theme with icons of new programs (`apply.sh` makes the autostart entry `onecoat-icons.desktop`; do not overwrite `Hidden=true` in it). Running it again only adds; only `apply.sh` updates existing drawings.
- The Onecoat window (`tools/settings.py`, GTK 3) only gathers the choice and runs `apply.sh` and `picom.sh`; a new setting first becomes a parameter of `apply.sh`. The window takes themes and scripts from the copy in `~/.local/share/onecoat`, which `apply.sh` updates only when it is started from another folder. The window takes the colours of the wheel from `tools/wheel.json`.
- There are no ready themes: `apply.sh` makes a theme by its name through `gjs` and `tools/generator.js`. It accepts a theme file or an old name `M3-…`, which only `tools/theme_file.py` turns into a file. The choice lies in the `theme.json` of the theme. `src/generate.ts` may not import anything from Node: in Node the pictures are drawn by `src/hosts/node.ts`, in gjs by `src/hosts/gjs.ts`. After changes in `src/` run `npm run bundle` (a test checks it).
- `apply.sh` writes the theme it made into `made` and removes it after the next choice. Do not touch folders with other names.
- gjs takes arguments that start with `-` for itself, so frames are passed without it (`Picom`).
- Tints 2 and 3 are the backgrounds of the Expressive and Vibrant schemes from the `2025` specification of the library (the `2026` specification only adds the CMF scheme and does not change these numbers); the other roles stay from the usual scheme. In high contrast light backgrounds do not get darker.
- The generator describes the preview in the window (`src/targets/preview.ts`): steps of drawing with shapes from the design and colours by their names; `settings.py` only draws them on the user's wallpaper and has no geometry of its own. The window keeps a running `gjs -m generator.js preview` (a line of JSON for a line) and gets the preview of exactly that choice, with `overrides` and one's own colour. Without `gjs`, or when it does not answer, the window takes the tables from `wheel.json` (`looks`, `scenes`), which the same code writes. Add a new visible part of the theme to `scene`; the words of the preview to `previewWords` and `translations.json` (a test checks it).
- Individual parts in the window: `tweaks` in `src/core/tweaks.ts`, one number for several places of the design that should be the same (all buttons together). They become `overrides` of the theme file, so neither styles nor targets know about them. Add a new setting there, with its name in `translations.json` in all languages (a test checks it).
- The window opens without Xfce too: commands that do not exist give an empty answer (`output`), and it takes the name of the theme and the wallpaper from the gsettings of GNOME or Cinnamon. Applying works only for Xfce so far (`apply.sh`).
- On the wheel, hovering only shows the colour in the preview (`pointed`), a click chooses it. Do not add `has_tooltip`: it switches on motion events by itself.
- A black background of Conky means that no compositor is running. That is why picom is started by `picom.sh watch`, which brings back the compositor of xfwm4 when picom ends; `on` and `off` first stop this watcher.
- Only the compositor of xfwm4 draws thumbnails in Alt+Tab; with picom there are blue placeholders instead. So `picom.sh` switches `cycle_preview` off and remembers the previous value in `previews`.
- In Flatpak the host's `/usr/share` is not available, so the icon theme has no links to the outside. Only the user gives access to `~/.themes` (README).
- Do not remove the rule `.m3-none :hover` in `src/targets/css.ts`: without any selector of the kind `.x :state` GTK 3 does not notice that a `spinner` was switched on after the window was shown.
- Take sizes that depend on the density from `sizes(theme.density)`, not from `tokens`. The panel stays normal on purpose.
- Day and night: `apply.sh --schedule` writes `~/.local/share/onecoat/schedule`; `day_night.py` in the session compares the time and calls `apply.sh --switch`. MX does not have systemd as its init, so systemd timers do not fit. The watcher keeps a connection to X and ends with the session, and when its file is updated it starts itself again. `apply.sh` itself picks the name after `flock`: otherwise the watcher could bring back a theme that was just changed.
- Clipman and MX Updater draw their tray icon once, changing the icon theme again does not help. `tray.sh` makes them draw again: it changes the `icon-size` of the tray for a second (clipman) and writes `icon_look` again through D-Bus (MX Updater). The bell of notifications (`notification-plugin`) is also drawn once: for it the `icon-size` of its panel changes for a second. A grey middle tone was rejected: it looks uneven. Do not restart the programs: clipman holds the user's clipboard.
- `restore.sh` undoes everything that `apply.sh` did. `apply.sh` changes xfconf and gsettings settings only through `tools/journal.py set` (`put`): the journal (`journal.json`) writes down the previous value before the first change, and what we write with each. The note comes before the change, so one that stops halfway can still be undone. If someone changed a setting after us, the next change writes down their value as the previous one, and `journal.py undo` leaves it alone. So do not add a new setting to `restore.sh`. The notes of versions before 0.4 (`before`, `buttons`) are taken over by `journal.py migrate` under the old rules. The panel stays separate: `remember` into `before-panel` (once). Recognise our own theme by the file `gtk-4.0/libadwaita.css`.
- xfwm4 tries only once to become the compositor, so `picom.sh` first waits until picom has ended.
- In `apply.sh` and `restore.sh` write every `rm -rf` through `${variable:?}` (a test checks it): an empty variable must not delete anything.
- `fill-icons.py` treats an icon name with a tray ending (`org.xfce.notes.tray`) as the icon of the program itself (`TRAY`).
- An installed program without an outline of its own takes the drawing of its purpose (`PURPOSES` in `fill-icons.py`, by the `Categories` of the menu entry), otherwise its small logo comes out grey and stands out. With `--logos color` this concerns only the small size.
- `docklike` enlarges its icons together with the panel (over 38 px of panel they are 32 px), and they become tiles. Do not raise the limit of 24 px in the theme: desktop icons are 32 px. So `apply.sh --panel` sets `forceIconSize` and `iconSize=24` and restarts the panel, because the plugin reads the file only at start.
- `docklike` looks for a menu entry by the class of the window. If they differ and there is no `StartupWMClass` (`gnome-calculator` and `org.gnome.Calculator`), the panel shows a generic icon; the theme cannot change that.
- The Sharp style is a transformation of the same drawings (`sharpen` in `src/targets/icons.ts`), do not draw it separately.
- GTK mixes icon themes of the same name from `~/.local/share/icons` and `/usr/share/icons` folder by folder. So the icons of each build lie in a folder `v<hash>` (`ownFolder` in `src/generate.ts`), and an old system copy cannot mix in. Do not bring back fixed folder names there.
- Small program logos: outlines from `tools/arcticons.json` (Arcticons, CC BY-SA 4.0, made by `tools/import-arcticons.py`), colour and width from `line` in `fill.json`. Draw what is missing there in `programOutlines` (`src/targets/icon-extras.ts`).
- Large logos: `--logos mono` (the default) or `color`; the choice lies in `~/.local/share/onecoat/logos`, the look of `mono` in `fill.json`.
- `xfsm-logout` has two drawings: up to 24 px a power sign (panel, Whisker Menu), larger a door (the logout window).
- The colour `dialog` is only for GTK 4 message windows (`messagedialog`). In GTK 3 xfwm4 draws the frame around them in the window colour, so another background would look like a second frame. The windows of the XFCE Settings are dialogs too, but embed a window of another program, and another background would look like a second frame.
- Murrine draws the outline of an empty check box in a shade of `bg[NORMAL]` and does not read `border_colors` for it; `contrast` only darkens.
- A check box in a tree cell has the class `.view`, so the rules of `.view:selected` have to be overridden for it.

## The generator in TypeScript
Input: one seed colour and a mode. Palette: `@material/material-color-utilities`.
Output (`npm run build` writes it to `dist/<name>/`): `index.theme`, `gtk-3.0/gtk.css`, `gtk-4.0/gtk.css`, `xfwm4/themerc` and the pictures of buttons. Icons (`src/targets/icons.ts`) in `dist/<name>-Icons/` and `dist/<name>-Icons-Sharp/`, they inherit Papirus-Dark or Papirus-Light.
- MX Linux sets `QT_QPA_PLATFORMTHEME=gtk2`, so Qt 6 programs take their look from `gtk-2.0/gtkrc` (`src/targets/gtk2.ts`). The selection for Qt is a middle tone of the accent (`sharedSelection`): MX Tools writes text in this colour, and MX Conky puts plain text and icons on it; `base[ACTIVE]` is the selection in a window without focus.
- Targets of the generator: `targets` in `src/targets/index.ts` (`gtk`, `xfwm4`, `kvantum`, `icons`, `colours`), chosen with `--target`. A new desktop or toolkit: a line there and a file next to `gtk3.ts`, without colours of its own. A target says on which desktops it is of use (`desktops`, the names of `XDG_CURRENT_DESKTOP`; empty means everywhere) and where its folders go (`place`). `generator.js` makes only the targets of the current desktop, and an unknown desktop gets all of them.
- `theme.json` lists the folders of the theme with the place of each (`folders`). `apply.sh` copies what is there, and `restore.sh` and the removal of old themes delete what is there and also the names of old versions (`theme_file.py --folders`). Do not add new suffixes to the scripts.
- `colours.json` in the folder of the theme: the colours of surfaces by the names of the design, for programs that read no themes. `apply.sh` puts a copy of the current theme in `~/.local/share/onecoat/colours.json`.
- Kvantum (`src/targets/kvantum.ts`): `NAME.kvconfig` and `NAME.svg` in `~/.themes/NAME/Kvantum`. An element that the SVG lacks Kvantum takes from its default theme, so elements we do not want have to be drawn empty. The corner radius equals half of `frame.expansion` if there is `expand-ELEMENT-normal`. States: `focused` is hover, `toggled` is selected, `pressed` for a list row is selected with focus, for a combo box focus itself.
- Kvantum switches on by itself (decided 2026-12-22), the window has no switch on purpose. `tools/qt.sh` always prepares the theme and a line in `~/.xsessionrc`, and the line itself checks at login whether Kvantum is installed. The line has to stay in the form `if … fi`: `Xsession` runs with `set -e`, and a failed check at the end of the file would break the login. To opt out: `--qt system`. QML programs look for a module with the name of the style and do not start without it (MX Tools: `module "kvantum" is not installed`), so `qt.sh` makes a module `kvantum` that passes on to Fusion.
- The samples of Qt widgets have the path `GtkWindow.GtkFixed.<widget>`, so a `widget_class` with that beginning works only on Qt programs. Lists, texts and fields in Qt have one background (`base[NORMAL]` of the field), so it equals the background of a list. Qt draws the ground of the default button and the focus with the style of `GtkWindow` itself: its rounding has to match the button (a test checks it).
- murrine draws the line of a menu separator in a shade of `bg[NORMAL]` of the style of `GtkSeparatorMenuItem`. The focus outline of a Qt button goes around it only with `interior-focus = 0`; for a field the other way round, `1`, because the outer outline covers the cursor.
- Catfish makes the `background-color` of cells in `.sidebar` transparent with its own CSS; a checked check box there is drawn by `background-image`.
- The colour of the scroll bar in murrine comes from `bg[SELECTED]` with `colorize_scrollbar = TRUE`.
- Rules for GTK 2 are quick to try without a build: `GTK2_RC_FILES=<gtkrc of the theme>:<file with rules> program`.
- GTK 3 ignores the `margin` of the number and the marks of a slider, `trough` gives the gap; in GTK 4 the `margin` of the number itself works.
- GTK 3 too has `accent_color`, `accent_bg_color` and `accent_fg_color` with the same values as in GTK 4 (a test checks it): Firefox takes the accent from the last two, the Xfce portal from the first. The widgets of GTK 3 themselves do not use them.
- libadwaita reads no themes: `apply.sh` copies `gtk-4.0/libadwaita.css` to `~/.config/gtk-4.0/gtk.css` and switches `color-scheme`.
- Symbolic icons are PNG (`*-symbolic.symbolic.png`): in an SVG GTK 3 recolours only the fill, and outlines get spoiled.
- GTK 3 chooses the folder of icons by `Size`, not only by `MinSize` and `MaxSize`.
- Thunar multiplies a selected icon by `background-color`, so a gradient draws the selection and the background colour is white. Only for `.standard-view` and `.sidebar`: LibreOffice takes the colour of the selection from the background of `.view:selected`.
- In a window without focus the selection is grey (`hst`). In Thunar the program itself draws the cell with a half transparent `theme_unfocused_selected_bg_color`, so this colour is twice as far from the background of the list (`unfocusedSelection`), and the background of the label in the CSS is transparent.
- Transitions only for the `background-color` and `color` of buttons, tabs, the check box and the switch; rows and menu items have none.
- The radius of a menu item is 6 px (12 minus the padding of 6); in the mock-up it is still 8.
- An icon of our own theme wins over Papirus at any size, so every name has both an outline and a tile.
- GTK does not read again a theme with the same name: `tools/apply.sh` first switches to another.
- In GTK `min-height` does not include the padding and the border.
- xfwm4 buttons are pictures (XPM/PNG), not CSS.
- The colours come from the library (`SchemeTonalSpot`, with `--variant vibrant` `SchemeVibrant`). The palettes of the mock-up were typed in by hand and differ: `npm run compare`.
- A text contrast below 4.5:1 stops the build. Hover and pressed states that would break it are weakened, and the build says so. Hover is never stronger than 2/3 of pressed.
- `--contrast high`: at least 7:1. `sc` and `osc` there are not from the library: its tone is inverted, and many programs draw icons on buttons in the colour of plain text.
- `ok`, `wr`, `wrc`, `owrc` have a fixed hue (green 145, amber 80) for any seed.
- `notebook.frame` draws the background itself, and its `header` and `stack` are transparent: otherwise the rectangular content covers the rounded corners of the frame.
- Programs ask for a frame without an outline with the class `.flat` on the node `border` (Mugshot): otherwise a second outline appears around a field.
- Under the window buttons on the panel there is an indicator, as in ChromeOS: 12x2 px for the active window, 6x2 for the others. It is 2 px away from the edge, because the rounding of the button would cut it; on a vertical panel it stands at the left edge.
- MX Linux shows windows with the plugin `docklike`, not `tasklist`. It draws its own marks in fixed colours from `~/.config/xfce4/panel/docklike-*.rc`; `apply.sh --panel` makes them transparent, and the theme draws by the classes `open_group` and `active_group`. The plugin's setting "colour from the theme" does not fit: it takes the colour of menu text, the same for all windows.
- External panel plugins are separate windows with the class `.xfce4-panel.background`. A border or rounding for this class appears around every plugin, so the panel is rectangular and has no border (it is rounded in the mock-up).
- The panel is styled through GTK 3 CSS; smooth corners of windows and soft shadows need picom.
- The background of a GTK 3 menu window (`.csd.popup`) is transparent: otherwise square corners show behind the rounding.
- For picom there are separate frames `dist/<name>-Picom`: square corners, no outline, because picom cuts the whole window and an outline would break off at the corners. The radius of 16 px is set in `tools/picom.conf`.
- The menu button on the panel (`menuButton`) has an outline in the primary colour and no background. In the mock-up it is solid; rejected 2026-12-22: on a narrow vertical panel such a tile takes the whole width.
- The Whisker Menu window is opaque and has the type `menu`: rounding in CSS gives black corners, so picom rounds it, and in CSS it is rectangular.
- The calendar, system monitor and quick settings are not part of the theme (Conky or eww, a separate stage).
- The cloud session has no XFCE desktop: do the final check in MX Linux.
