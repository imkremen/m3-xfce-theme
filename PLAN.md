# Plan
1. Done: small fixes of the look; beyond the plan, outline icons, the "M3 Theme" window, making themes on the system itself.
2. Automation:
   - done: day and night (decided 2026-12-22): optional, off by default. Two ways: "By the sun" and "By the clock". The coordinates come from the time zone of the system (`zone.tab`), without the internet or geolocation. Both themes are made in advance, only light or dark changes;
   - done: colour from the wallpaper, the nearest on the wheel (a button in the window);
   - done: a roomier mode (`--density comfortable`, `-Comfortable` in the name).
3. Done: checking what was listed under "Not checked", except a HiDPI screen. The black rectangle around the Conky clock is fixed.
4. Release: done locally are git, the `.deb` (`packaging/`, `npm run deb`), pictures (`docs/`), the licence GPL-3.0-or-later (Arcticons CC BY-SA 4.0, Google's library Apache-2.0), the author without a mail address. Published 2026-12-22 with permission: https://github.com/imkremen/onecoat, latest release 0.3.0. New releases and posts only with permission. `gh` exists only in WSL Ubuntu.

Next (decided 2026-12-22). The goal: a generator of one theme for different distributions and desktops, with different styles (Material is only the first), everything set in the window. Styles come before new desktops, so that Cinnamon is not written for Material and then redone.

1. Done: release 0.3.0 with Kvantum (2026-12-23). Done: `--qt system` and `restore.sh` with Kvantum in the VM, the light and the dark theme in real programs of MX; fixes from the review (logos in the window, `apply.sh` without a setting that exists, dependencies, our own files known by the line "generated from", errors in English); updating the theme and the scripts at login after an update of the package (`apply.sh --update`), checked in the VM. Left:
   - done: the name Onecoat (`tools/migrate.sh`, moving from the old package);
   - once, after several restarts of the panel in a row (`restore`, then `--panel`), Clipman and Notes quit in the VM; one restart did not reproduce it, the reason is unknown;
   - done: checking the `.deb` on Xubuntu 26.04 (`docs/CHECKS.md`), the list of changes.
2. Protection from mistakes:
   - done: comparing pictures (`npm run test:pictures`, `test/pictures/`): elements of GTK 2, GTK 3, GTK 4 and Qt (Kvantum) in their states, three themes, the previous version of the generator against the new one. There are no reference pictures in the repository: they would depend on the versions of the libraries. GitHub shows only a table of the differences, the pictures are not uploaded anywhere;
   - done: `test/test_*.py` (`npm run test:python`): `apply.sh` and `restore.sh` in an empty home folder with stand-ins for the Xfce commands, the schedule, the window; the checks on GitHub (`.github/workflows/checks.yml`) pass;
   - done: tests of `fill-icons.py` apart from `apply.sh`, with a small sample of Papirus.
3. Done, not released yet: a style as data (`docs/ARCHITECTURE.md`): the theme file, the styles Material, Facet (after Fluent) and Pearl (after macOS), the icon set apart from the style. The Material themes stayed the same to the byte. Put off: gradients and raised borders (only a new style needs them), a broad check of Facet and Pearl in programs.
4. The window. Done: settings from the list that the style declares. Done in PR #1, not yet checked in the VM: the generator describes the preview (`src/targets/preview.ts`), the window asks a running `gjs` and shows exactly the choice, with one's own colour and `overrides`, and without `gjs` takes the same steps from `wheel.json`; individual parts in the window (corners of buttons, fields, menus and windows, `src/core/tweaks.ts`). To check in the VM: the look of the preview (it should match the previous one), the speed under the pointer on the wheel, the opened "Individual parts" on a 768 px screen, the translations of the five new strings.
5. Targets that apply themselves. Done in PR #1, not yet checked in the VM:
   - a target says on which desktops it is of use (`desktops`) and where its folders go (`place`); `generator.js` makes only the targets of the current desktop (`XDG_CURRENT_DESKTOP`); `theme.json` lists the folders, and `apply.sh` and `restore.sh` copy and remove by it, not by the suffixes of frames and icons;
   - a journal of changes (`tools/journal.py`): `apply.sh` sets every xfconf and gsettings setting through it, `restore.sh` undoes by the journal; the notes of old versions (`before`, `buttons`) are taken over;
   - the window opens without Xfce (theme and wallpaper from the gsettings of GNOME or Cinnamon);
   - a file of colours, `colours.json`, for other programs (the target `colours`, a copy in `~/.local/share/onecoat/colours.json`).

   Done in the PR after it, not yet checked in the VM:
   - the steps of applying as data of the target (`steps` in `src/targets/index.ts`, carried out by `tools/steps.py`): `apply.sh` and `restore.sh` no longer know xfwm4, Kvantum and libadwaita. A target answers: am I needed here (`desktops`), which files do I write (`folders`), what do I change (`steps`), how is it shown live (`reread`); undo follows from the journal;
   - undo for each target (`steps.py undo TARGET`); the journal also keeps placed files, folders and added lines, and an interrupted undo is finished next time;
   - files are prepared in a temporary folder and moved; the same theme once more changes nothing. Someone else's active theme stays: the update and the schedule touch only ours;
   - steps for Cinnamon (theme, icons, side of the buttons, shell), tested only with stand-ins for its commands.

   To check in the VM: applying, `--picom`, the schedule and `restore.sh` after an update from 0.3.0 (taking over `before`); the window on GNOME or Cinnamon. Left:
   - adapters for the panel, picom and the tray, root rights as a separate step;
   - done: the names of the Material roles, as matugen has them, in `colours.json`, and `base16.yaml` next to it. Not tried with matugen itself.

   Small fixes to make before Cinnamon:
   - done in PR #1, not checked in the VM: `accent_color`, `accent_bg_color`, `accent_fg_color` in GTK 3 for Firefox and the Xfce portal;
   - done, not checked in the VM: the xapp portal, `color-scheme` where the schema `org.x.apps.portal` exists. `accent-rgb` is not needed: the portal reads it only when the GTK 3 theme has no `accent_color`;
   - the schedule of Xfce 4.22 (release expected in early February 2027): done, ours waits while `/Xfce/ThemeSchedule/Enabled` is on. Left until the release: writing our two themes into it. It has only fixed times, so "by the sun" stays ours, and it switches only the GTK theme, the icons and `color-scheme`, so Kvantum and libadwaita need our `apply.sh --switch` as its command;
   - done, not checked in the VM: someone else's `~/.config/gtk-4.0/gtk.css` gets one `@import` line for our `onecoat.css`, and loses it with `restore.sh`;
   - libadwaita 1.9 and newer: if `@define-color` does not work in the VM, add the same colours as variables (`--window-bg-color` and so on);
   - done, not checked in the VM: Flatpak without the permission for `~/.themes`, through `~/.local/share/flatpak/extension/org.gtk.Gtk3theme.<name>/<architecture>/3.22`. libadwaita still needs the permission for `xdg-config/gtk-4.0`;
   - Firefox looks for the light pair of a dark theme by removing `-Dark` from the name (`Cobalt-a1b2c3`): try a link with that name. Our names must not start with `adw`, `Breeze` or `Yaru`.
6. Cinnamon (Linux Mint): a target `cinnamon` from the description of the style. First version in PR #1, not seen in the VM: `src/targets/cinnamon.ts` writes `cinnamon/cinnamon.css` (panels, applets, window list, menus, main menu, calendar, dialogs, notifications, tooltips, OSD, Alt+Tab, workspaces, scroll bars, desklets), made only on Cinnamon; `apply.sh` does not switch Cinnamon to it yet. Its class names follow Cinnamon's default theme and still have to be checked against oomox-gtk-theme and in the VM.
   - Frames: muffin draws them from the CSS of the current GTK 3 theme and does not read `metacity-1`, so no separate target is needed. Done, not checked in the VM: rules for `.ssd decoration`, so that the shadow is not drawn twice and a maximized window has no round corners; the title bar and the buttons were right as they were. `test/pictures/cinnamon.py` draws the frames the way muffin does. To check in the VM: the height of the title bar, the corners, the line around the window.
   - Panel, menu and the rest: `cinnamon/cinnamon.css`. Check the list of elements against `src/cinnamon/scss` in oomox-gtk-theme (GPL-3.0, compatible with ours) and Cinnamon's standard theme. The panel has four sides and three zones, its border can have only one colour. SVG where a shape is needed, no raster pictures.
   - Applying: `org.cinnamon.theme name`; the D-Bus method `ReloadTheme` reads it again without a new name, but does not help the frames.
   - A style set for Mint's "Themes": a JSON description in `/usr/share/cinnamon/styles.d` from the package (whether it appears there is not checked).
   - Pictures in the VM for the current and the previous version of Mint, and separately the transparency of Nemo's dialogs.
7. Then desktops in this order (the size is a rough estimate). A new target comes only with automatic pictures, and is not switched on without asking after an update of the package:
   - `openbox-3/themerc`, one file for Openbox, labwc, LXQt and Budgie: done, with automatic pictures from a real Openbox, seen once in labwc 0.7.1, not checked on the desktops themselves. The user chooses the theme by hand. Left: an adapter that writes the name into `rc.xml` (`lxqt-rc.xml`, `lxde-rc.xml`), so that the theme follows the schedule;
   - LXQt, small: the panel in `~/.local/share/lxqt/themes/<name>/lxqt-panel.qss`, chosen in `lxqt.conf`, picked up live; Kvantum already exists;
   - MATE, medium: `metacity-1/metacity-theme-3.xml` with colours through `gtk:custom(name, fallback)`, one XML for all colours; the panel through GTK 3; `marco-message reload-theme` reads it again;
   - Plasma, medium: the colour scheme, then frames (Aurorae only for another shape, because Breeze colours the frame from the scheme) and a global theme. Plasma does not apply a scheme with the same name again; the hash in our names already solves that. The kde-gtk-config service writes `gtk.css` itself, so the `@import` of item 5 is needed;
   - COSMIC, small: one `.ron` file to import in the settings;
   - GNOME, small, the very last: only the nearest of nine accents and `gtk.css`, no shell theme;
   - Hyprland, niri, sway, Waybar: only the file of colours, no whole theme. Skip Pantheon and Enlightenment.
8. Colours and Material. Done, the window not checked in the VM:
   - a medium contrast level, 0.5 (`--contrast medium`, "Higher" in the window);
   - the Material rules of 2025, since 2026-12-23 the only ones;
   - colour from the wallpaper: up to four found colours next to the button, and for grey pictures the new palette `neutral`;
   - done: the CMF scheme of the 2026 rules with one colour (`src/styles/material/cmf.ts`). Left: its second colour, and the library's own code once npm has it (0.4.0 does not);
   - done: the 16 terminal colours through HCT (`src/styles/terminal.ts`).
9. Terminals and editors. Done, seen in Xfce Terminal 1.1.3 and Mousepad 0.6.1 under Xvfb, not checked in the VM: schemes for Xfce Terminal, kitty, Alacritty and GtkSourceView among the presets of the programs, and `--programs on` lets Xfce Terminal, kitty and Mousepad follow the theme. kitty and Alacritty were not run. The same choice is a tick in the window. Left: other programs through the files of item 5.
10. Accessibility, cursors, paths:
   - GTK 4.20 and newer: `transition` only without `prefers-reduced-motion`, high contrast also by `prefers-contrast`. Tried and put off: GTK 4.14 calls `@media` an unknown rule, so every program would print a warning; come back to it when the oldest supported system has GTK 4.20. Do not call our theme `HighContrast`: that is the name of the system one;
   - WCAG 2.2 stays, do not move to APCA;
   - try the xfwm4 frame as a single SVG instead of the raster copies `-xhdpi`;
   - a coloured cursor: a separate target of low priority, XCursor and `cursors_scalable` (SVG) for Plasma;
   - move the themes to `~/.local/share/themes` and leave a link in `~/.themes` for GTK 2: GTK 4 calls `~/.themes` deprecated;
   - done: after applying the window says that open Qt and GTK 4 programs change after a restart.

To check in the VM first (everything from the research was read only in code and documentation):
1. The colours of `gtk.css` in libadwaita 1.9 and newer.
2. Cinnamon's frames: with the theme of 0.3.0 and with the two new rules.
3. Whether open GTK 4 programs (4.22 and newer) update their colours when "reduce motion" is switched for 100 ms, as DankMaterialShell does.
4. The theme as a Flatpak extension, hyphens in the name included.
5. The themes in xfwl4 of Xfce 4.22 Pre1.
6. An xfwm4 frame as a single SVG at normal and double scale.

Later: packages other than Debian's (AUR with a PKGBUILD, the Open Build Service for `.rpm`; the Kvantum path in `qt.sh` is Debian's; on NixOS `apply.sh` must not break on read-only files; no Flatpak for the window), Wayland (`~/.xsessionrc` and `day_night.py` are made for X11, a systemd service is needed; xfwm4 frames will work there too, because xfwl4 reads the same `themerc` and XPM), a system monitor and quick settings (Conky or eww), a real HiDPI screen, theme sites (xfce-look with a set of ready colours) and a post on the MX forum (the user publishes it).

Risks:
- two schedules in Xfce 4.22: check `/Xfce/ThemeSchedule/Enabled`;
- libadwaita drops `@define-color`: repeat the colours as CSS variables;
- someone else's `gtk.css` outside Xfce (KDE, COSMIC, other generators): one `@import`;
- new classes in every version of Cinnamon: pictures for each version and general fallback rules;
- too many targets: one person cannot check them all, so only with automatic pictures.

Rules from similar projects (code read 2026-12-22 and 23; the report with links to the code, complaints and a table of licences is `docs/RESEARCH.md`):
- Do not move to replacing colours in ready files (`%BG%`, `{color0}`): there every state is described in every toolkit separately, and we have one description.
- Models: Noctalia (undo for every target), DankMaterialShell (a target knows whether it is needed), Oomox (the list of Cinnamon elements), Colloid (GNOME Shell styles by version, that is, what not to do).
- Licences: matugen is GPL-2.0-or-later, so its code is compatible with ours, as are GPL-3.0, MIT, Apache-2.0 and LGPL (name the source). Code that is "GPL-3.0 only" stays under GPL-3.0; take care with Breeze and kde-gtk-config. Ideas only, no code: labwc, wpgtk, Material-GTK-Themes.
- Make no GNOME Shell theme: the styles depend on every version (Gradience kept separate ones for 42 to 45, the project is closed).
- Do not change Chromium's policies or anything else that needs root without asking separately.
