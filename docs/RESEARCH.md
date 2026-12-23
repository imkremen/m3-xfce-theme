# Onecoat: how similar projects and desktops do themes

Read on 22 and 23 December 2026. The steps that follow from it are in [PLAN.md](../PLAN.md), under "Next". Where the text speaks of Onecoat, it means the `main` branch at ddcbb49, unless it says otherwise.

## In short: the main findings

Nothing was run in programs or virtual machines, so everything about how things look on the screen still has to be checked.

1. **Cinnamon takes its window frames from the GTK 3 theme.** It needs no `metacity-1` target. This settles the question that was open in item 6 of the plan.
2. **Xfce 4.22 will have its own day and night schedule.** The stable release is expected in early February 2027. Our schedule has to give way to the built-in one, or both will switch the theme at the same time.
3. **xfwm4 frames will work on Wayland too.** The new compositor, xfwl4, reads the same `themerc` and XPM files and does not start without xfwm4 themes.
4. **The GTK 3 theme lacked three colour names:** `accent_color`, `accent_bg_color`, `accent_fg_color`. The Xfce portal reads the first, Firefox the other two. Added in PR #1 (fe8c5d3), not yet checked in the VM.
5. **The best model for "targets that apply themselves" is now Noctalia**, not matugen: every target there has an undo command, and an unfinished undo survives a restart.
6. **The Material generator has moved on.** Google's library has the 2021, 2025 and 2026 versions of the rules. npm has only the first two, so the two-colour scheme of 2026 is not in the package yet.
7. **matugen is licensed under GPL-2.0-or-later**, not GPL-2.0. Its code is compatible with our licence.
8. **Suggested order of new targets:** Cinnamon, then one shared target for Openbox and labwc together with LXQt, then MATE, Plasma, COSMIC, and GNOME last.

Marks in the text:

- **[code]** read in the code; the link leads to the file at a fixed commit.
- **[docs]** only in documentation, an article or a description.
- **[complaint]** as told by users in an issue tracker.
- **[not checked]** an assumption, or something to be seen on a live system.

## Table of similar projects

The second column is the date of the last commit as of 22 December 2026.

| Project | Last commit | Colour model | What it themes | Licence | What to take |
| --- | --- | --- | --- | --- | --- |
| [matugen](https://github.com/InioX/matugen/blob/6c697b8ca0c6/README.md) | 2026-11 | Material 2021, 9 schemes, scheme chosen by the picture | anything, by templates | GPL-2.0-or-later | automatic choice of scheme, JSON import |
| [DankMaterialShell](https://github.com/AvengeMedia/DankMaterialShell/blob/3975356d2919/core/internal/matugen/matugen.go) | 2026-12 | matugen and its own generator by the 2025 rules | about 26 targets, Chromium, Firefox, KDE, Qt | MIT | targets that detect themselves, live update of GTK 4 |
| [Noctalia](https://github.com/noctalia-dev/noctalia-shell/blob/454e206ebf03/assets/templates/builtin.toml) | 2026-12 | Material in C++ and ready palettes | GTK, KDE, terminals, programs | MIT | undo for every target |
| [Caelestia](https://github.com/caelestia-dots/shell/blob/5eed782b5e25/README.md) | 2026-12 | Material, several variants | a Quickshell desktop, terminals, programs | GPL-3.0 | the "black" variant for OLED |
| [end-4](https://github.com/end-4/dots-hyprland) | 2026-12 | matugen and materialyoucolor (Python) | Hyprland, KDE, terminals | GPL-3.0 | terminal colours tied to Material roles |
| [kde-material-you-colors](https://github.com/luisbocanegra/kde-material-you-colors/blob/254d779816ee/README.md) | 2026-11 | materialyoucolor (Python) | Plasma and Konsole only | GPL-3.0 | two scheme names for Plasma |
| [wallust](https://github.com/explosion-mental/wallust/blob/4ac85e0cfa06/README.md) | 2026-01 | 16 colours, several ways to sample | templates, terminals | MIT | contrast check of the 16 colours |
| [pywal16](https://github.com/eylles/pywal16/blob/fe5865da5160/README.md) | 2026-12 | 16 colours | templates, terminals | MIT | the file format only |
| [hellwal](https://github.com/danihek/hellwal/blob/eef1cfae975b/README.md) | 2026-12 | 16 colours, OKLab | templates, terminals | MIT | nothing new |
| [wpgtk](https://github.com/deviantfero/wpgtk/blob/42853aa79876/README.md) | 2026-05 | pywal | GTK, Openbox, tint2, icons | GPL-2.0 | nothing: replaces `{color0}` in ready files |
| [Themix (Oomox)](https://github.com/themix-project/themix-gui/blob/e733949a267a/README.md) | 2026-10 | a set of named colours | GTK 2/3, xfwm4, Cinnamon, Openbox, icons | GPL-3.0 | the list of Cinnamon elements |
| [Stylix](https://github.com/danth/stylix/blob/e58bc9045048/README.md) | 2026-12 | base16, over 100 modules | everything in NixOS | MIT | the list of programs and their files |
| [tinty](https://github.com/tinted-theming/tinty/blob/4bc5de05519e/README.md) | 2026-12 | base16, base24, tinted8 | templates | GPL-3.0 | preparing in a temporary folder |
| [adw-gtk3](https://github.com/lassekongo83/adw-gtk3/blob/47922ed96562/README.md) | 2026-05 | libadwaita colours | GTK 3 and 4 | LGPL-2.1 | colour names that others expect |
| [Colloid](https://github.com/vinceliuice/Colloid-gtk-theme/blob/fe11342f37f1/README.md) | 2026-08 | Sass, ready palettes | GTK, GNOME Shell, Cinnamon, xfwm4, labwc | GPL-3.0 | GNOME Shell styles by version |
| [Orchis](https://github.com/vinceliuice/Orchis-theme/blob/a4c48a425e63/README.md), [WhiteSur](https://github.com/vinceliuice/WhiteSur-gtk-theme/blob/d5782652d412/README.md) | 2026-09 | Sass | as Colloid | GPL-3.0, MIT | shapes for similar styles |
| [Kvantum](https://github.com/tsujan/Kvantum) | 2026-12 | SVG and `.kvconfig` | Qt 5 and 6 | GPL-3.0 | already in use |

**No longer developed:** Gradience (last commit in July 2024), Catppuccin for GTK (archived, June 2024), pywal (September 2021). qt6ct has not been updated since March 2024 but is still in use.

## The Material generator and its modern counterparts

### How Google's library works

Code: [material-color-utilities](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/README.md), Apache-2.0. The way from a picture to the colour of a button has six steps. [code]

1. **Sampling.** The picture is reduced to a limited number of colours, 128 by default. First [Wu's method](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/typescript/quantize/quantizer_wu.ts) divides RGB space into boxes, then a [weighted k-means](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/typescript/quantize/quantizer_wsmeans.ts) refines the centres in Lab space.
2. **Scoring.** [Score](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/typescript/score/score.ts#L60) looks for colours near chroma 48 and counts how much of the picture a hue takes (weight 0.7). It drops the almost grey (chroma up to 5) and the rare (up to 1%). It returns up to four colours of different hues, and the blue `#4285F4` when there is nothing to choose from.
3. **HCT space.** Hue and chroma come from the CAM16 model of vision, and tone equals L\* of Lab. So the contrast of two colours depends only on the difference of their tones and can be guaranteed without knowing the colours.
4. **Six palettes.** Primary, secondary, tertiary, neutral, neutral variant and error. Each keeps a hue and a chroma; the tone from 0 to 100 is set later.
5. **Roles.** Each role (`primary`, `onSurface` and so on) is described by a palette, a tone, a background, a [contrast curve](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/typescript/dynamiccolor/contrast_curve.ts) and the distance it needs from its neighbour.
6. **Contrast.** The curve has four points, for the levels −1, 0, 0.5 and 1. If a tone does not give enough contrast, [foregroundTone](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/typescript/dynamiccolor/dynamic_color.ts#L334) shifts it. Light text is chosen on backgrounds with a tone below 60, and the library avoids tones from 50 to 59, because any text reads badly there.

### Three versions of the rules

| Version | Where it applies | Main difference |
| --- | --- | --- |
| [2021](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/typescript/dynamiccolor/color_spec_2021.ts) | the default, all schemes | one chroma for light and dark: 36 for the primary palette of TonalSpot |
| [2025](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/typescript/dynamiccolor/color_spec_2025.ts) | TonalSpot, Vibrant, Expressive, Neutral | different chroma: 26 dark and 32 light in TonalSpot, more expressive backgrounds, new `*Dim` roles |
| [2026](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/typescript/dynamiccolor/color_spec_2026.ts#L124) | only the new [CMF](https://github.com/material-foundation/material-color-utilities/blob/e7dd2e6b54aa/typescript/scheme/scheme_cmf.ts#L27) scheme | two source colours: the second becomes the tertiary palette, and the hue of the error colour is picked so that it does not merge with them |

The npm package 0.4.0 has the 2021 and 2025 versions but not 2026, as the contents of the archive show. Onecoat takes TonalSpot and Vibrant by the 2021 rules, and the backgrounds of tint levels 2 and 3 from the Expressive and Vibrant palettes of 2025.

### Who computes with what

- **matugen** uses a separate Rust library and knows only 2021. The interesting part is its [choice of scheme by the picture](https://github.com/InioX/matugen/blob/6c697b8ca0c6/src/smart_scheme.rs#L16): colourfulness below 6 gives a grey scheme, below 20 neutral, below 70 TonalSpot, above that Vibrant. The mode becomes light when the average tone of the thumbnail is above 60. [code]
- **DankMaterialShell** wrote [its own 2025 generator](https://github.com/AvengeMedia/DankMaterialShell/blob/3975356d2919/core/internal/matugen/spec.go), because matugen has none. [code]
- **Noctalia** ported the algorithm [to C++](https://github.com/noctalia-dev/noctalia-shell/blob/454e206ebf03/src/theme/material/dynamic_scheme.cpp) with five schemes, and for ready palettes it adds a [search for lightness in OKLCH](https://github.com/noctalia-dev/noctalia-shell/blob/454e206ebf03/src/theme/contrast.h) that reaches the wanted contrast. [code]
- **kde-material-you-colors and end-4** use the [materialyoucolor](https://github.com/luisbocanegra/kde-material-you-colors/blob/254d779816ee/pyproject.toml#L25) library for Python. [code]
- **wallust, pywal16 and hellwal** are not Material: they look for 16 terminal colours. They have no roles and no guaranteed contrast, so they cannot be the base of a theme. [code]

### What this means for Onecoat

- The library already supports contrast level 0.5 ("medium"), while we offer only 0 and 1. It is cheap to add.
- The 2025 rules are better as a separate choice than as a replacement: old themes would change their look.
- Choosing the scheme by the colourfulness of the picture could complete the "colour from the wallpaper" button: a neutral scheme suits grey wallpapers better. [not checked]
- Plan the two-colour CMF scheme for when it is in npm. The files may be copied from the repository (Apache-2.0), but then we would have to maintain them ourselves.

## Key projects in depth

### Noctalia: a target can undo itself

- Every entry of [builtin.toml](https://github.com/noctalia-dev/noctalia-shell/blob/454e206ebf03/assets/templates/builtin.toml#L112) has an input file, an output file, a `post_hook` (apply) and an `undo_hook` (remove). [code]
- The list of applied targets, and of those that still "owe" an undo, is [kept on disk](https://github.com/noctalia-dev/noctalia-shell/blob/454e206ebf03/src/theme/template_apply_service.h#L44). If a target is switched off and the computer goes down, the undo runs later. [code]
- The user's file is not replaced. [apply.sh](https://github.com/noctalia-dev/noctalia-shell/blob/454e206ebf03/assets/templates/gtk/apply.sh) adds one `@import` line to `gtk.css`, and [undo](https://github.com/noctalia-dev/noctalia-shell/blob/454e206ebf03/assets/templates/gtk/undo-gtk4.sh) removes exactly that line. [code]
- The file that `@import` points to must always exist. A comment in the code says that one missing import makes GTK drop the whole file. [code]

### DankMaterialShell: a target knows whether it is needed

- [Registry of targets](https://github.com/AvengeMedia/DankMaterialShell/blob/3975356d2919/core/internal/matugen/matugen.go#L62): each one lists the commands, folders, Flatpak names and environment variables that show that the program is installed. [code]
- Files are prepared in a temporary folder and renamed. If the colours are the same, nothing is done. [code]
- **Updating GTK 4 without a restart.** [pulseReducedMotion](https://github.com/AvengeMedia/DankMaterialShell/blob/3975356d2919/core/internal/matugen/matugen.go#L1610) switches the "reduce motion" setting for 100 ms and back. According to a comment in the code, GTK 4.22 and newer then read the imports of `gtk.css` again. The old way, switching between light and dark, is off by default, because Chromium could get stuck in the wrong mode. [code]
- The KDE scheme is changed only if their own is already active. Someone else's choice is left alone. [code]
- Chromium gets its colour through the [system policy](https://github.com/AvengeMedia/DankMaterialShell/blob/3975356d2919/core/internal/matugen/chromium.go) `BrowserThemeColor`. That needs root, so it does not suit us. [code]

### matugen: templates

- One settings file with a list of templates and commands before and after writing. There is a scheme per template, switching off, parallel work, a cache, and import of one's own colours from JSON. [code]
- There is no undo. Restarting programs is left to the user, and users [ask about it in the tracker](https://github.com/InioX/matugen/issues/128). [complaint]
- We need no colour templates, but it would be useful to give the colours in the format that matugen accepts. Then other people's templates would work with an Onecoat palette.

### Themix (Oomox): the closest in scope

- The [Cinnamon style](https://github.com/themix-project/oomox-gtk-theme/blob/a7bcc6d4a55f/src/cinnamon/scss/cinnamon.scss) is split into parts, and the list is good to check against. Licence GPL-3.0. [code]
- Replacing `%BG%` in ready files means that every state is described in every toolkit separately. The code confirms Onecoat's decision not to go that way. [code]

### Stylix and tinty: keeping track of programs

- In Stylix the [GTK module](https://github.com/danth/stylix/blob/e58bc9045048/modules/gtk/gtk.css.mustache) only sets colours on top of adw-gtk3 and does not change shapes. For Xfce it has fonts only. [code]
- The main lesson of Stylix: targets that are switched on without asking can break a system. [Kvantum in Plasma 6](https://github.com/nix-community/stylix/issues/835) and a [KDE that does not start](https://github.com/nix-community/stylix/issues/1092) are among the most discussed issues. [complaint]
- tinty gathers all files in a [temporary folder](https://github.com/tinted-theming/tinty/blob/4bc5de05519e/src/operations/apply.rs#L73) and only then moves them together. [code]

### Colloid, Orchis, WhiteSur: the price of ready Sass

- For GNOME Shell, Colloid keeps a separate folder of styles for almost every version. This supports the decision to leave GNOME Shell for last. [code]
- Variants of corners and colours are [put in with sed](https://github.com/vinceliuice/Orchis-theme/blob/a4c48a425e63/core.sh#L392) into the Sass files before the build. [code]
- Catppuccin built its GTK theme on Colloid and [closed the port](https://github.com/catppuccin/gtk/issues/262): every release fixed it for some users and broke it for others. [docs]

## Desktops: where the theme comes from

| Desktop | Panel | Window frames | How to apply | Live |
| --- | --- | --- | --- | --- |
| Xfce | GTK 3 CSS | `xfwm4/themerc`, XPM | xfconf | yes |
| Cinnamon | `cinnamon/cinnamon.css` | the GTK 3 theme | gsettings | yes |
| Plasma 6 | Plasma colours and theme | Breeze or Aurorae | `plasma-apply-*` | yes, if the name differs |
| GNOME | `gnome-shell.css` through an extension | libadwaita | gsettings | yes, if the name differs |
| COSMIC | its own RON files | the same description | `cosmic-config` files | yes |
| LXQt | `lxqt-panel.qss` | Openbox or labwc | `lxqt.conf` | yes |
| MATE | GTK 3 CSS | `metacity-1` XML | gsettings | yes |
| Budgie | GTK 3 CSS | labwc | gsettings | yes |
| Pantheon | ready styles only | the same style | gsettings | yes |
| Hyprland, niri, sway | Waybar, CSS | their own config | a command or the file itself | yes |

### Xfce

- **Frames.** [xfwm4](https://github.com/xfce-mirror/xfwm4/blob/d7812add5bba/src/mypixmap.c#L763) first reads the XPM, where a colour can be given as a name from the GTK theme, and lays an SVG, PNG, GIF, JPG or BMP on top. So a frame can be drawn as a single SVG without raster copies. [code] How sharp the SVG is on HiDPI has to be seen. [not checked]
- **Schedule.** The development version of xfce4-settings, 4.21, has [its own schedule](https://github.com/xfce-mirror/xfce4-settings/blob/bcc4144dc367/xfsettingsd/theme-schedule.c#L24): time, theme, scheme, frames, icons, cursor, brightness and commands. It catches up on a missed switch. [code] Xfce 4.22 is [expected in early February 2027](https://linuxiac.com/xfce-4-22-enters-preview-with-its-own-wayland-compositor/). [docs]
- **The name of the theme matters.** A theme counts as dark if its name ends in `-dark` or has `-dark-` inside, [in any letter case](https://github.com/xfce-mirror/xfce4-settings/blob/bcc4144dc367/common/theme-utils.c#L94). Our names, such as `Cobalt-Dark-a1b2c3`, qualify. [code]
- **Wayland.** [xfwl4](https://github.com/xfce-mirror/xfwl4/blob/c4fd86517124e3b6ad18cc2fa07d3d512cdfa6f0/src/core/drawing/decorations.rs#L1149) looks for themes in the same folders and lays SVG and PNG over XPM in the same way. [code]
- **Portal.** On Xfce, programs get the colour scheme and the accent from [org.x.apps.portal](https://github.com/linuxmint/xapp/blob/d5324577bf84/schemas/org.x.apps.gschema.xml#L70), if the xapp backend is installed. The accent it takes from `accent_color` of the current GTK 3 theme, and from `accent-rgb` only if the theme has none. [code] (Corrected on 2026-12-23 after reading `get_accent_color` in xdg-desktop-portal-xapp again.)
- **Panel.** There are the classes `xfce4-panel`, `panel-1`, `horizontal`, `vertical` and `deskbar`, and a widget name with the number of the plugin. [code]

### Cinnamon

- **Frames from GTK 3.** [muffin](https://github.com/linuxmint/muffin/blob/625dc8337336/src/ui/theme.c#L1073) takes the CSS of the current GTK 3 theme and builds the nodes `window.background.ssd`, `decoration`, `headerbar.titlebar.default-decoration`, `label.title` and `button.titlebutton`. It no longer reads the `metacity-1` folder. [code]
- **Panel and menu.** [themeManager.js](https://github.com/linuxmint/cinnamon/blob/9da20f268f4b/js/ui/themeManager.js#L25) looks for `cinnamon/cinnamon.css` in `~/.local/share/themes`, then in `~/.themes`, then in the system. The key is `org.cinnamon.theme name`. [code]
- **Reading again without a new name:** the D-Bus method `ReloadTheme` of `org.Cinnamon`. It does not help the frames, because GTK 3 remembers a theme by its name. [code]
- **Parts to describe:** Alt+Tab, applets, calendar, desklets, dialogs, overview, menu, notifications, volume indicator, panel, main menu, switches, window list. The top and bottom panels have classes of their own. [code]
- **Style sets.** `/usr/share/cinnamon/styles.d` holds JSON descriptions: style, variant, and the GTK, icon, Cinnamon and cursor themes. [code] A package could add Onecoat there, and it should then appear in Mint's "Themes". [not checked]

### Plasma 6

- **The same name is not applied.** [plasma-apply-colorscheme](https://github.com/KDE/plasma-workspace/blob/33d23ebf2f8c/kcms/colors/plasma-apply-colorscheme.cpp#L78) quits if the name is the same. Two names in turn, as in [kde-material-you-colors](https://github.com/luisbocanegra/kde-material-you-colors/blob/254d779816ee/src/kde_material_you_colors/utils/plasma_utils.py#L19), are still the right answer. The hash in our names already does the same. [code]
- **At login** Plasma [compares the hash of the file](https://github.com/KDE/plasma-workspace/blob/33d23ebf2f8c/startkde/startplasma.cpp#L453) and picks up a changed scheme by itself. [code]
- **Frames.** Breeze colours the frame from the colour scheme, so an Aurorae theme of our own is needed only for another shape. KWin reads a frame again when its name changes. [code]
- **Conflict over `gtk.css`.** The [kde-gtk-config](https://github.com/KDE/kde-gtk-config/blob/1fd0076/kded/config_editor/custom_css.cpp) service itself writes `colors.css` and adds an `@import` in `~/.config/gtk-3.0` and `gtk-4.0`. Onecoat now leaves a `gtk.css` that is not its own alone and only warns, so on Plasma libadwaita programs would stay without our colours. It is better to add our own `@import` next to theirs. [code]
- **One package.** A "global theme" joins the scheme, frames, icons and cursor, and Plasma can switch between two of them by day and by night. [code]

### GNOME

- **libadwaita programs read no themes.** They [always set an empty theme](https://github.com/GNOME/libadwaita/blob/50e4639160e8/src/adw-style-manager.c#L454) unless `GTK_THEME` is given. Only `~/.config/gtk-4.0/gtk.css` works. [code]
- **Accent.** The nearest of nine colours is taken from the portal. An exact colour is possible only through `gtk.css`. [code]
- **Colours.** The CSS variables [still refer to `@define-color`](https://github.com/GNOME/libadwaita/blob/50e4639160e8/src/stylesheet/_colors.scss#L166), and the user's file has the highest priority. By the code, our `libadwaita.css` works. [code] Stylix has [an issue saying that on libadwaita 1.9 it does not](https://github.com/nix-community/stylix/issues/2472), but the discussion there blames the adw-gtk3 theme. It has to be checked in the VM. [not checked]
- **Shell.** Only the User Themes extension can switch on a theme, and its style sheet replaces the standard one completely. [code] So it breaks after updates: examples for [GNOME 44](https://github.com/vinceliuice/Orchis-theme/issues/309), [48](https://github.com/vinceliuice/Orchis-theme/issues/514) and [50](https://github.com/vinceliuice/Orchis-theme/issues/594). [complaint]
- Since version 47 the shell styles have `-st-accent-color`. For GNOME it is worth starting with the accent and `gtk.css`, without a shell theme. [code]

### COSMIC

- **Format.** The folder `~/.config/cosmic/com.system76.CosmicTheme.Dark.Builder/v2/`, with one RON file per field. [ThemeBuilder](https://github.com/pop-os/libcosmic/blob/19129b617c6b/cosmic-theme/src/model/theme.rs#L876) describes the fields: palette, spacing, radii, background, neutral tint, accent. [code]
- **Help from its side.** COSMIC itself [writes CSS for GTK 4](https://github.com/pop-os/libcosmic/blob/19129b617c6b/cosmic-theme/src/output/gtk4_output.rs#L152) and a qt6ct palette, if that is switched on. Our target can be a single `.ron` file that the user imports in the settings. [code]

### LXQt

- **Theme.** `~/.local/share/lxqt/themes/<name>/lxqt-panel.qss` and a few more `.qss` files. It is chosen in `lxqt.conf`, and changes are [picked up live](https://github.com/lxqt/lxqt-qtplugin/blob/506d9ba09d8f/src/lxqtplatformtheme.cpp#L88). [code]
- **Palette.** The colours of all Qt programs can be set there too. If the `.qss` says `palette(window)`, as in the [system theme](https://github.com/lxqt/lxqt-themes/blob/cd5e10c57cad/themes/system/lxqt-panel.qss), one file serves all colours. [code]
- We already have Kvantum, so only the panel and the frames remain. LXQt has no portal with a colour scheme. [code]

### MATE

- **Frames.** marco reads [metacity-1/metacity-theme-3.xml](https://github.com/mate-desktop/marco/blob/c418945a149a/src/ui/theme-parser.c#L46). A colour can come from the GTK theme with [gtk:custom(name, fallback)](https://github.com/mate-desktop/marco/blob/c418945a149a/src/ui/theme.c#L1425), so one XML is enough for all colours. [code]
- **One choice.** Our `index.theme` already names a `MetacityTheme`, but the theme has no frame file yet. To read it again: `marco-message reload-theme`. [code]

### Budgie, labwc, Openbox

- Budgie 10.10 on Wayland runs on labwc. Its [bridge](https://github.com/BuddiesOfBudgie/budgie-desktop/blob/16b13ca11137/src/bridges/labwc/labwc_bridge/handlers/appearance.py) passes the name of the GTK theme to the settings of labwc. [code]
- [labwc](https://github.com/labwc/labwc/blob/907c695a5436/src/theme.c#L1864) looks for `themes/<name>/labwc/themerc` and then `openbox-3/themerc`. One `openbox-3/themerc` file serves Openbox, labwc, LXQt and Budgie. [code]

### The rest

- **Pantheon (elementary).** It has a set of ready styles by colour and does not support a theme of one's own. Only the accent and `gtk.css` are possible. [code]
- **Enlightenment.** The [Elementary palette](https://github.com/Enlightenment/efl) sets the colours, a separate compiled format the shape. Few people use it; better to skip it. [code]
- **Deepin.** The active colour comes through the settings of [DTK](https://github.com/linuxdeepin/dtkgui/blob/0a1836cb2556/src/kernel/dguiapplicationhelper.cpp#L384). Read only in part. [not checked]
- **Hyprland.** The config is now in Lua: `hyprland.lua`. Advice with the old `hyprland.conf` is out of date. [docs]
- **niri.** Has `include` since version 25.11 and reads the file again by itself. [code]
- **sway.** Frame colours are `client.*`, there is `include`, and `swaymsg reload` reads them again. [code]
- **Waybar.** Plain GTK 3 CSS, with separate [style-light.css and style-dark.css](https://github.com/Alexays/Waybar/blob/5be86bc23f09/src/client.cpp#L230) chosen by the portal. [code]

For Hyprland, niri, sway and Waybar a file of colours is enough; they need no whole theme.

## The theme in real programs

| Program | What it takes from the theme | What we should do |
| --- | --- | --- |
| Firefox | GTK 3 colours, `accent_bg_color` | the colour names were added in PR #1 |
| Chrome, Chromium | buttons, menus and title bar from the GTK CSS | only check |
| Electron | light or dark scheme from the portal | set the scheme in the portal |
| LibreOffice | GTK 3, the selection as the accent | only check |
| Java (Swing) | the GTK 3 theme by name | only check |
| Wine | its own theme and registry | leave alone |
| libadwaita programs | only the user's `gtk.css` | already done |
| Qt 5 and 6 | Kvantum or a palette | already done |
| Flatpak | an extension with the theme | install it ourselves |
| Snap | only themes of the shared set | tell the user |

### Firefox

- For themes it does not know, [Firefox](https://github.com/mozilla-firefox/firefox/blob/502de4428829/widget/gtk/nsLookAndFeel.cpp#L2494) looks for the pair `accent_bg_color` and `accent_fg_color`, and without it takes the colour of the selection. [code]
- Themes whose names start with `adw`, `Breeze` or `Yaru` are handled separately. Our names must not start with these words. [code]
- It looks for the light counterpart of a dark theme by [removing `-Dark` from the name](https://github.com/mozilla-firefox/firefox/blob/502de4428829/widget/gtk/nsLookAndFeel.cpp#L1434). For `Cobalt-Dark-a1b2c3` that is `Cobalt-a1b2c3`, which we do not have. [code] So light pages on a dark system probably get the standard colours. A link with that name could be added. [not checked]

### Chromium and Electron

- In "GTK" mode the browser [draws its menu and title bar with our CSS](https://github.com/chromium/chromium/blob/2e60a8bc269d/ui/gtk/native_theme_gtk.cc). It tells dark from light by the background of the window, not by the name. [code]
- The accent comes from the [selected row of a list](https://github.com/chromium/chromium/blob/2e60a8bc269d/ui/gtk/gtk_util.cc#L739) if the portal gave none. When the selection is pale, the accent is pale too. [code]
- The browser forces square corners on its menus. [code]
- Electron [follows the system scheme](https://github.com/electron/electron/blob/54b8578b4db6/docs/api/native-theme.md) by default. [docs]

### LibreOffice, Java, Wine

- [LibreOffice](https://github.com/LibreOffice/core/blob/6eb08a97e771/vcl/unx/gtk3/salnativewidgets-gtk.cxx#L2439) takes the accent from the text selection and picks its own icons by the name of the icon theme. It turns on high contrast only when the theme is called `HighContrast`. [code]
- [Java](https://github.com/openjdk/jdk/blob/8d6d410ebde0/src/java.desktop/unix/native/libawt_xawt/awt/gtk3_interface.c#L757) loads the GTK 3 theme by its name. [code]
- [Wine](https://github.com/wine-mirror/wine/blob/master/dlls/uxtheme/system.c) has its own `.msstyles` themes and learns about dark mode from the registry. [code] Better left alone.

### The portal and freedesktop

- [Standard keys](https://github.com/flatpak/xdg-desktop-portal/blob/383383e02538/data/org.freedesktop.portal.Settings.xml#L22): `color-scheme`, `accent-color`, `contrast`, `reduced-motion` and `button-placement`. [code]
- The keys come from the backend of the desktop. The GTK backend reads GNOME's settings and [has no accent](https://github.com/flatpak/xdg-desktop-portal-gtk/blob/5409af76b451/src/settings.c#L96), xapp reads `org.x.apps.portal`, KDE works out the scheme from the lightness of the palette, LXQt gives nothing. [code]
- `apply.sh` now writes only `org.gnome.desktop.interface color-scheme`. Where xapp is present, it should write there too. [code]

### Flatpak and Snap

- Flatpak does not see `/usr/share/themes`, and sees `~/.themes` only with a permission. A theme has to be the extension `org.gtk.Gtk3theme.<name>` of branch 3.22. [code]
- The extension does not have to be published: it is enough to put the contents of `gtk-3.0` in `~/.local/share/flatpak/extension/org.gtk.Gtk3theme.<name>/<architecture>/3.22`. [Flatpak picks it up](https://github.com/flatpak/flatpak/blob/7f83d9ed987b/common/flatpak-dir.c#L3960), and GTK 3 no longer needs the permission for `~/.themes`. [code]
- Hyphens in the name are allowed: a published extension is called `adw-gtk3-dark`. Dots are better avoided, because they divide the name into parts. It has to be checked on a live system. [not checked]
- libadwaita still needs the permission for `xdg-config/gtk-4.0`. [docs]
- The sandbox sees icons in `~/.local/share/icons` but not in `~/.icons`. [code]
- Snap takes themes from the shared package [gtk-common-themes](https://github.com/ubuntu/gtk-common-themes). A theme of one's own will not be there. [code]

### Qt

- Kvantum looks for a theme [both in `~/.themes` and in `~/.local/share/themes`](https://github.com/tsujan/Kvantum/blob/c40f0a7f93e1/Kvantum/style/Kvantum.cpp#L550). [code] Open programs [change only after a restart](https://github.com/tsujan/Kvantum/issues/974). [complaint]
- qt6ct watches its file and [applies changes within three seconds](https://github.com/trialuser02/qt6ct/blob/55dba8704c0a/src/qt6ct-qtplugin/qt6ctplatformtheme.cpp#L238). The palette can be changed live. [code]

## Terminals and editors

| Program | File | Light and dark | Live |
| --- | --- | --- | --- |
| Xfce Terminal | `~/.config/xfce4/terminal/colorschemes/*` | no | once chosen |
| Alacritty | TOML through `import` | no | yes |
| kitty | `dark-theme.auto.conf`, `light-theme.auto.conf` | yes | yes, `SIGUSR1` |
| Ghostty | `theme = light:…,dark:…` | yes | `SIGUSR2` |
| WezTerm | `~/.config/wezterm/colors` | through Lua | yes |
| Konsole | `~/.local/share/konsole/*.colorscheme` | no | through D-Bus |
| Mousepad, gedit | a GtkSourceView scheme (XML) | no | once chosen |
| VS Code | an extension with a theme | yes | yes |

- Xfce Terminal [looks for schemes in the user's settings](https://github.com/xfce-mirror/xfce4-terminal/blob/0b315def46678a6d363fd3273ac423ed2322cb21/terminal/terminal-preferences-dialog.c#L2065). It can already take the text and background colours from the system theme. [code]
- kitty [switches between two schemes by itself](https://sw.kovidgoyal.net/kitty/kittens/themes/), by the portal. On GNOME light mode arrives as "no preference", so a third file, `no-preference-theme.auto.conf`, is needed. [docs]
- DankMaterialShell sends the signals for kitty and Ghostty. [code]
- The rows for Konsole, gedit and VS Code are put together from targets in DankMaterialShell, Noctalia and Stylix; the code of the programs themselves was not opened. [not checked]

**The 16 colours.** Material does not define them. end-4 takes the usual ANSI hues and [shifts them towards the primary colour](https://github.com/end-4/dots-hyprland/blob/cbd6bd02f805/dots/.config/quickshell/ii/scripts/colors/generate_colors_material.py#L47), and DankMaterialShell has [a calculation of its own](https://github.com/AvengeMedia/DankMaterialShell/blob/3975356d2919/core/internal/dank16/dank16.go) with a contrast check. [code] For Onecoat this fits HCT well: fixed hues, a tone by the contrast rule against the background, a partial shift towards the source colour.

**Ready templates** already exist for many programs in the formats of matugen and base16. Instead of writing a target for each, it is enough to give two files: the Material roles in JSON, as matugen has them, and a base16 scheme in YAML. The base16 format is described in the [tinted-theming standard](https://github.com/tinted-theming/home/blob/0134a6de9a3f/styling.md), which has over 370 ready schemes. [code]

## Cursors and icons

### Icons

- [The standard](https://specifications.freedesktop.org/icon-theme/latest/): first `~/.icons`, then `$XDG_DATA_DIRS/icons`, then `/usr/share/pixmaps`. `Name`, `Comment` and `Directories` are required, and `Size` for every folder. [docs]
- Folders for double scale belong in `ScaledDirectories`, because old programs do not understand them in `Directories`. [docs]
- The search goes through the theme, then its parents, then `hicolor`, and stops at the first match. So an incomplete theme with `Inherits` works normally. [docs]
- **Papirus folders.** [papirus-folders](https://github.com/PapirusDevelopmentTeam/papirus-folders/blob/0f838ee56792/papirus-folders) recolours nothing: it switches symbolic links between ready colours and needs to write into the folder of the theme. Icons of our own in a separate theme, as we have them, are more flexible. [code]
- DankMaterialShell does much as we do: [a separate layer of folders](https://github.com/AvengeMedia/DankMaterialShell/tree/3975356d2919/core/internal/iconfolders) over the installed theme. [code]

### Cursors

- Onecoat does not make them yet. A cursor theme lives in the icons folder, in the subfolder `cursors`, in the raster format XCursor.
- Plasma can use [SVG cursors](https://blogs.kde.org/2025/01/12/kcursorgen-and-svg-cursors): a folder `cursors_scalable` next to the usual `cursors`. Programs without support take the raster ones. [docs]
- Hyprland has a format of its own, [hyprcursor](https://github.com/hyprwm/Hyprcursor). [docs]
- A coloured cursor can be built from a free set of SVG files and `xcursorgen`. That is a separate target, useful on every desktop but of low priority.

## Accessibility

### Contrast

- WCAG 2.2 requires [4.5:1 for text and 3:1 for large text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), and [3:1 for the borders of fields, marks and focus](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast). [docs]
- APCA has not become a standard. As of April 2026 the WCAG 3 draft [does not define a contrast algorithm](https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html), and the author of that review does not expect it to be finished before 2030. The WCAG 2 check in Onecoat need not change. [docs]
- Contrast is among the most common complaints about similar projects. The check before a theme is written is a real advantage of Onecoat.

### High contrast

- GTK 4.20 and newer have the condition `prefers-contrast` in CSS, and the portal has the key `contrast`. One theme could hold both variants. [code]
- Firefox looks for the word `HighContrast` in the name of the theme, and LibreOffice expects exactly that name. [code]
- Our theme should not be called that: it is the name of the system theme.

### Less motion

- The portal has `reduced-motion`, GTK 4.20 the condition `prefers-reduced-motion`. In KDE it is a zero duration of animations. [code]
- If our CSS has a `transition`, it should be wrapped in this condition in GTK 4.

### HiDPI

- xfwm4 takes frames as they are, so it needs separate files of double size. We already have them as the `-xhdpi` variant. [code]
- An SVG frame could replace the raster variants, but how it behaves at double scale has to be seen. [not checked]
- In Cinnamon the frame is drawn by CSS, so it should need no variants. [not checked]

## Packaging and distribution

### Paths

| What | Better place | Why |
| --- | --- | --- |
| GTK 3, 4, xfwm4, Kvantum and Cinnamon themes | `~/.local/share/themes` | GTK 4 calls `~/.themes` deprecated |
| GTK 2 theme | `~/.themes` | GTK 2 knows no other place in the home folder |
| Icons and cursors | `~/.local/share/icons` | visible in Flatpak |
| libadwaita colours | `~/.config/gtk-4.0/gtk.css` | the only way |

`apply.sh` now writes to `~/.themes`. A way to move: the real folder in `~/.local/share/themes`, and a symbolic link in `~/.themes` for GTK 2. That `~/.themes` is deprecated is said [in the code of GTK 4](https://github.com/GNOME/gtk/blob/9fae511e7704/gtk/gtkcssprovider.c). [code] The code of GTK 2 was not opened this time. [not checked]

### Packages

- **`.deb`** already exists. The Kvantum path in `qt.sh` is Debian's and has to be detected instead.
- **AUR.** A PKGBUILD file that takes the release from GitHub is enough. Publishing needs the author's account.
- **Fedora and openSUSE.** The [Open Build Service](https://openbuildservice.org/) builds `.deb`, `.rpm` and an Arch package in one place, COPR only `.rpm`. [not checked]
- **Nix.** For NixOS it matters that `apply.sh` does not break on read-only files.
- **Flatpak for the window.** The program has to write to the system's settings, so it needs broad permissions. Gradience went that way and got complaints. Not recommended.

### Theme sites

- xfce-look and gnome-look belong to one site (pling). People upload ready archives there, while Onecoat makes themes. A set of a few ready colours with a link to the generator would fit. [not checked]
- Cinnamon Spices accepts ready themes, not generators. [not checked]
- Anything is published only with the author's permission, as PLAN.md says.

## Common complaints about similar projects

A search by words in the titles of issues in the trackers of Themix, matugen, pywal, pywal16, Stylix, Gradience, kde-material-you-colors, adw-gtk3, Colloid, Orchis, Catppuccin GTK, Kvantum and tinty. One issue can fall into several groups and some matches are accidental, so the numbers show only the order of size.

| Group | Issues | Example | How it is in Onecoat |
| --- | --- | --- | --- |
| Firefox | 202 | [white text on white](https://github.com/vinceliuice/Orchis-theme/issues/73) | the accent names were added in PR #1 |
| Qt and Kvantum | 180 | [dark colours after switching off](https://github.com/tsujan/Kvantum/issues/143) | there is `restore.sh` |
| Installing and removing | 112 | [changes stay after switching off](https://github.com/nix-community/stylix/issues/930) | `restore.sh` puts everything back at once, not yet per target |
| Flatpak | 103 | [the theme does not work in Flatpak](https://github.com/GradienceTeam/Gradience/issues/335) | only described in the README |
| Contrast and legibility | 94 | [text disappears in the Thunar selection](https://github.com/vinceliuice/Orchis-theme/issues/492) | checked before writing |
| Light and dark | 77 | [switching between them](https://github.com/nix-community/stylix/issues/447) | both themes are made in advance |
| Wayland | 76 | [reloading GTK](https://github.com/InioX/matugen/issues/128) | X11 only |
| libadwaita | 72 | [the theme is gone after a restart](https://github.com/vinceliuice/Orchis-theme/issues/368) | works through `gtk.css` |
| Applying live | 67 | [Kvantum in open programs](https://github.com/tsujan/Kvantum/issues/974) | open programs have to be restarted |
| Transparency | 47 | [transparent dialogs in Thunar and Nemo](https://github.com/vinceliuice/Colloid-gtk-theme/issues/109) | to be checked in Nemo |
| HiDPI | 43 | [programs suddenly become small](https://github.com/tsujan/Kvantum/issues/337) | not checked on a real screen |
| Cinnamon | 41 | [the new Mint menu has no style](https://github.com/vinceliuice/Orchis-theme/issues/583) | no target yet |

**What repeats:** [complaint]

1. A theme is easy to switch on and hard to remove completely.
2. Programs of different toolkits read it again in different ways, and people think that nothing worked. The window should say plainly what to restart.
3. A new version of a desktop breaks whatever relied on its internal classes.
4. Colours from the wallpaper do not look like the wallpaper: [an example in matugen](https://github.com/InioX/matugen/issues/39). A choice of several found colours may help.

## Licences

Onecoat is distributed under GPL-3.0-or-later. The licences were read in the files of the repositories. This is not legal advice.

| May we take code | Projects | Condition |
| --- | --- | --- |
| Yes | material-color-utilities (Apache-2.0) | keep the text of the licence |
| Yes | DankMaterialShell, Noctalia, wallust, pywal16, hellwal, Stylix, whiskers, Waybar, nwg-look, papirus-folders, sway, tinted-theming schemes, WhiteSur (MIT) | keep the author and the text |
| Yes | qt6ct (BSD-2-Clause) | keep the author and the text |
| Yes | Themix, oomox-gtk-theme, Colloid, Orchis, Fluent, Kvantum, tinty, kde-material-you-colors, Caelestia, end-4, niri, xfwl4 (GPL-3.0) | name the source; a part that is "3.0 only" stays under GPL-3.0 |
| Yes | matugen, KWin, Aurorae, xfwm4, muffin, GNOME Shell (GPL-2.0-or-later) | take it under the terms of version 3 |
| Yes | adw-gtk3, libadwaita, lxqt-themes, mate-themes (LGPL-2.1), Granite, DTK (LGPL-3.0) | name the source |
| Yes | libcosmic (MPL-2.0) | the files stay under MPL |
| With care | Breeze, kde-gtk-config (GPL-2.0 or GPL-3.0, no "or later") | only under GPL-3.0, without "or later" |
| No, ideas only | labwc (GPL-2.0), wpgtk (GPL-2.0, not specified further) | incompatible or unclear |
| No, ideas only | dgudim/themes (Material-GTK-Themes) | there is no licence file |

**matugen.** The plan used to say GPL-2.0 and "ideas only". Its [Cargo.toml](https://github.com/InioX/matugen/blob/6c697b8ca0c6/Cargo.toml#L9) says `GPL-2.0-or-later`, which is compatible with our licence. The rule "do not move to templates" stays as it is; it has another reason.

These licences do not forbid writing our own files in the formats `themerc`, `cinnamon.css`, RON or `.colors`: they cover code, not a format.

## Risks

The likelihood is a rough estimate from the code and the complaints that were read.

| Risk | Likelihood | What happens | Protection |
| --- | --- | --- | --- |
| Two schedules in Xfce 4.22 | high, if both are on | the theme jumps back and forth | check `/Xfce/ThemeSchedule/Enabled` and leave ours off |
| libadwaita drops `@define-color` | medium | GNOME programs go back to the standard look | repeat the colours as CSS variables, check on each new version |
| Someone else's `gtk.css` (KDE, COSMIC, other generators) | high outside Xfce | our file is not installed, libadwaita programs have no colours | add one `@import`, remove only that |
| New classes in Cinnamon | high | parts of the menu have no style | pictures in the VM for each version, general fallback rules |
| Changes in GNOME Shell | almost certain | a broken shell | make no shell theme |
| An unfinished undo | medium | traces in the system | a list of "owed" undos on disk |
| Wayland instead of X11 | high in time | the schedule and some scripts do not work | a systemd service instead of `~/.xsessionrc`, no X11 in `day_night.py` |
| The old theme in open programs | high | "it does not work" | an honest message in the window |
| Too many targets | medium | one person cannot check them all | a new target only with automatic pictures |

## Recommendations

The recommendations were moved to [PLAN.md](../PLAN.md) on 2026-12-23. See there what has been done; here are only the reasons.

### First: small fixes before new desktops

1. **Accent names in GTK 3.** Add `accent_color`, `accent_bg_color` and `accent_fg_color` to `gtk3.ts`. Done in PR #1.
2. **The xapp portal.** If the schema `org.x.apps.portal` exists, write `color-scheme` and `accent-rgb`, and put the old values back in `restore.sh`.
3. **The Xfce 4.22 schedule.** If the built-in schedule exists, write our two themes into it and leave our own off.
4. **Someone else's `gtk.css`.** `apply.sh` now leaves it as it is, and libadwaita programs get no colours. It is better to add one `@import` line and keep our file next to it; `restore.sh` then removes only that line.
5. **libadwaita.** Check version 1.9 or newer in the VM. If `@define-color` does not work, add the same colours as variables, `--window-bg-color` and so on.
6. **Flatpak without permissions.** Install the GTK 3 theme as an extension of our own and remove it in `restore.sh`.

### Item 5: how to describe a target

Every target answers six questions:

| Question | Model | Example for Cinnamon |
| --- | --- | --- |
| Am I needed here? | the registry of DankMaterialShell | the schema `org.cinnamon.theme` exists |
| Which files do I write? | `build` in ARCHITECTURE.md | `cinnamon/cinnamon.css` |
| What do I change in the system? | the values saved by `apply.sh` | `org.cinnamon.theme name` |
| How is it shown live? | `ReloadTheme`, signals | a new name or D-Bus |
| How is it undone? | `undo_hook` in Noctalia | the saved old value |
| What do we tell the person? | no model found | "restart the open programs" |

Worth adding to the engine:

- writing "owed" undos to disk, so that they survive a restart;
- preparing in a temporary folder and renaming;
- doing nothing when nothing has changed;
- leaving other people's choices alone: if the active theme is not ours, only offer.

The JSON file of colours, the preview from the generator and the journal of settings (`tools/journal.py`) are already in PR #1. The JSON should also get the names of the roles as in matugen, and a second file in base16.

### Item 6: Cinnamon

1. Frames: add rules for `.ssd` and `headerbar.default-decoration` to GTK 3, check the height of the title bar and the buttons.
2. Panel, menu and the rest: `cinnamon.css` from the description of the style. Check the list of parts against Oomox and Cinnamon's standard theme.
3. No raster pictures: SVG where a shape is needed.
4. Pictures in the VM for the current and the previous version of Mint.
5. Check the dialogs of Nemo for transparency separately.

### Then: the order of desktops

| Step | Target | Why here | Size |
| --- | --- | --- | --- |
| 1 | Cinnamon | already in the plan, our GTK 3 theme gives part of the frames | large |
| 2 | `openbox-3/themerc` | one file for Openbox, labwc, LXQt and Budgie | small |
| 3 | LXQt | the panel in `.qss`, Kvantum already exists | small |
| 4 | MATE | one XML for the frames, the panel through GTK 3 | medium |
| 5 | Plasma | the colour scheme, then frames and a global theme | medium |
| 6 | COSMIC | one `.ron` file to import | small |
| 7 | GNOME | only the accent and `gtk.css`, no shell theme | small |

The size is a rough estimate from the number of files and formats.

### Style and colours

- Add the medium contrast level, 0.5.
- Offer the 2025 Material rules as a separate choice.
- For the colour from the wallpaper, show up to four found colours and offer a neutral scheme for grey pictures.
- Leave the two-colour CMF scheme until it is in npm.
- Compute the 16 terminal colours through HCT with a contrast check.

### What not to do

- Do not move to templates that replace colours.
- Do not make a GNOME Shell theme for every version.
- Do not change Chromium's policies or anything that needs root.
- Do not switch on new targets without asking after an update of the package.
- Do not move from WCAG 2 to APCA.

## Sources and method

- **What was read.** About 90 repositories: generators, themes, desktops, compositors, portals, Flatpak, and single files of Firefox, Chromium, LibreOffice, OpenJDK and Wine. Links to lines lead to the commit that was read, so the lines will not move.
- **How.** Selectively, by Onecoat's questions: where the theme comes from, in what format, how it is read again, how it is undone. No project was read in full.
- **What was not done.** No themes were applied, no programs were run, there are no pictures. gitlab.gnome.org, invent.kde.org and codeberg.org could not be reached, so GNOME, KDE and Xfce were read from their mirrors on GitHub, and foot and fuzzel were not read.
- **Complaints.** A search by words in titles; a few dozen issues were opened selectively.
- **State of Onecoat:** the main branch, commit [ddcbb49](https://github.com/imkremen/onecoat/blob/ddcbb49ef9e8/PLAN.md).

**What to check on a live system first:**

1. The colours of `gtk.css` in libadwaita 1.9 and newer.
2. Cinnamon's frames with the present Onecoat theme, unchanged.
3. Whether switching "reduce motion" updates open GTK 4 programs.
4. The Onecoat theme as a Flatpak extension.
5. Onecoat themes in xfwl4 of Xfce 4.22 Pre1.
6. An xfwm4 frame drawn as a single SVG, at normal and double scale.
