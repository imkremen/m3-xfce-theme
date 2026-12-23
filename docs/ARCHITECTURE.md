# New architecture

Accepted 2026-12-22. Carried out 2026-12-23: steps 1 to 6 of the move and part of the seventh (the window from the list of settings of the style). The preview from the generator, and targets with a place for their folders and a desktop, are carried out in part (below). Left: the engine with a journal, Cinnamon. The order of work: `PLAN.md`.

How what was built differs from the description below:
- a state writes down only what differs from rest, the remainder follows one rule; the disabled state is common to all (`metrics.disabled`);
- there are no gradients and no different corners of one element yet: none of the styles needs them;
- the schedule, the icon set, its corners and logos lie in files of their own next to the choice, not in the theme file: the engine will take them over;
- the generator describes the preview not as SVG but as steps of drawing (`src/targets/preview.ts`): so text stays Pango text with its language and shortening, and the window draws the wallpaper. The window asks a running `gjs`, and without it takes the same steps and colours from `wheel.json`;
- a target returns its steps for the whole theme (`steps`, kinds in `src/targets/steps.ts`), and says on which desktops it is needed and where its folders go; `theme.json` holds both lists. `tools/steps.py` carries the steps out, `tools/journal.py` undoes them backwards. The kinds of steps are `xfconf`, `gsettings`, `file`, `folder`, `css` and `adapter`; there is no `ini`, because Kvantum needs more than a line and stays an adapter. The panel, picom, the tray and the copy for root stay in `apply.sh`;
- there is no folder `app/`: the Python files lie in `tools/`;
- the folder of the style after Fluent is called `facet`, after macOS `pearl`.

## Goal
One generator for different styles, toolkits and desktops. Material is only the first style. Everything is set in the window. A new style needs no changes in the translators, a new toolkit or desktop needs no changes in the styles.

## Overview

```mermaid
flowchart LR
  file[Theme file] --> style[Style]
  style --> design[Design: ready data]
  design --> check[Contrast check]
  check --> targets[Targets: GTK, xfwm4, Kvantum, Cinnamon, Openbox, icons]
  check --> preview[Preview in the window]
  targets --> recipe[Theme folders + recipe]
  recipe --> engine[Applying with a journal]
  engine --> undo[Undo by the journal]
  style -. list of settings .-> window[Window]
  window --> file
```

Borders between the parts:

| Part | Knows | Does not know |
|---|---|---|
| Style | palette, shapes, states | names of GTK or Qt widgets, the desktop |
| Design | only data | where it came from |
| Target | the syntax and names of its toolkit | which style it is |
| Applying | how to change the system and put it back | what is inside the theme |
| Window | how to show a setting of a certain kind | which settings a style has |

A test checks the borders: the files of targets import nothing from `styles/`, and the other way round.

## Theme file
Keeps the user's choice. Replaces the long name that is now taken apart in four places.

```json
{
  "format": 1,
  "name": "Cobalt",
  "style": "material",
  "options": { "seed": "#36618E", "tint": 1, "density": "comfortable" },
  "mode": { "schedule": "sun" },
  "icons": { "set": "outline", "corners": "rounded", "logos": "mono" },
  "overrides": { "parts.button.radius": 6 }
}
```

- The style describes `options`; an unknown or wrong value is replaced by the default with a warning.
- `overrides` changes single places of the design. Only paths and types that exist in the design are allowed. This gives "set anything" without a new style.
- The light and the dark theme are two results of one file, not two names.
- The file can be shared: it is data, not code, so opening someone else's is safe. Styles with code come only with the program.
- Old names (`M3-Cobalt-Dark-Comfortable`) are still read and turned into such a file.

The folder of a made theme is called `<name>-<Dark|Light>-<hash>`, and inside lies `theme.json` with the choice and the version of the generator. From this follows:
- we recognise our own folder by `theme.json`, not by a Ukrainian comment;
- GTK and Plasma do not read again a theme with the same name, and here the name is new after every change, so switching through `Adwaita` is not needed;
- after an update of the package it is visible that an older version made the theme, and it can be made anew.

## Design
Plain data without functions: it can be written to JSON, compared and drawn.

```ts
type Fill = Colour | { stops: [at: number, colour: Colour][] };

interface Paint {
  fill: Fill;
  text: string;
  border: Record<Side, Colour>;   // each side by itself: hence raised borders and the darker bottom in Fluent
  shadows: Shadow[];              // outer and inner: halo, outline, relief
  over: string;                   // the surface under the element
}

interface Part {
  height: number;
  padding: [number, number, number, number];
  corners: [number, number, number, number];
  borderWidth: number;
  focus: FocusMark;               // a line around, a double line or a line below (a field in Fluent)
  marker?: Marker;                // the line of the selected tab, the mark of a window on the panel
  glyph?: GlyphName;
  states: { rest: Paint } & Partial<Record<StateName, Paint>>;
  sizes?: Partial<Record<StateName, { width: number; height: number }>>; // the handle of a switch grows under the pointer
}

interface Design {
  surfaces: Record<SurfaceName, string>;
  metrics: Metrics;
  parts: Record<PartName, Part>;
  glyphs: Record<GlyphName, Drawing>;
  windowButtons: { side: 'left' | 'right'; order: WindowButton[]; signs: 'always' | 'hover' };
  icons: IconLook;
  motion: Motion;
}
```

- Every state is described in full. A translator mixes nothing itself, so the result is the same everywhere.
- States: `rest`, `hover`, `pressed`, `checked`, `checkedHover`, `checkedPressed`, `checkedInactive`, `disabled`. What is missing follows one common rule (`checkedHover` from `checked`, everything else from `rest`).
- `SurfaceName` is the present names by meaning (`window`, `list`, `raised`, `accent`), not the roles of Material (`p`, `osc`).
- Compound elements are split into parts: a switch is a track and a handle; a slider is a track, a filling and a handle; a scroll bar is a track, a slider and, if wanted, buttons.
- There are about thirty elements, their list is common to all styles.
- `forms` holds what is not a size or a colour (`Forms` in `src/core/design.ts`): the mark of a half ticked box, ticks in a menu with or without their boxes, a tray under tabs, a group as a card, the length of a slider's handle. A style names only what differs from `usualForms`, and `src/targets/forms.ts` adds rules only for that.

## Style

```ts
interface Style {
  id: string;
  title: string;
  options: Option[];
  design(options: Values, mode: Mode): Design;
}
```

A style is a pure function in `src/styles/<name>/`. Common tools (the Material palette, laying on a state layer, a raised border) lie next to it, and a style takes those it needs. A style can take another design and change a part of it.

### Test styles
It was decided to take the second and the third style from the latest Fluent and macOS (numbers and sources: `design-system/COMPARISON.md`). They test different things:

| What | Fluent (Windows 11) | macOS 27 |
|---|---|---|
| Shape | corner 4 px, menu and window 8 px | capsules for large buttons, larger corners of windows |
| Border | a vertical gradient, one edge darker | barely visible |
| Selection | a line at the side or below: `marker` | solid accent, grey in a window without focus |
| Switch | the handle changes size with the state: `sizes` | wide, the handle has a light shadow |
| Window buttons | on the right, the full height of the title bar, close is red | on the left, three coloured circles: `windowButtons` |
| Focus | a double line in two colours | a ring in the accent colour |
| Material | Mica | glass |

- `sizes`, `windowButtons` and the double `FocusMark` were added because of these styles. The side of the window buttons is also a step of applying (`button_layout` in xfwm4, `button-layout` in gsettings).
- Glass, Mica and blur are not reproduced: surfaces stay opaque. CSS and Kvantum can do the small change of the size of the handle, GTK 2 cannot.
- The rectangular style with raised borders from the prototype stays only in the tests: it alone tests four different sides of a border.
- The numbers of Fluent come from Microsoft's code, both sources are MIT (to be mentioned in `packaging/copyright`):
  - `microsoft/fluentui`, `packages/tokens` and the styles of `react-components`: the base. It has ready colours of every state for the light, dark and contrast themes, corners, shadows, durations. The small size (`small`) gives a height of 24 px, as we have now, the medium one 32 px, as our comfortable density.
  - `microsoft/microsoft-ui-xaml` (WinUI): what the web version lacks, above all the look of a Windows window.
  - The Fluent 2 Web kit in Figma: only to see how it should look. No terms of use were found in the file itself, and the same numbers are in the code.
  - The fonts and icons of Fluent have terms of their own, do not take them.
- There is no open code for macOS: Apple does not publish exact sizes of elements, so the style is an approximation.
- Do not use Apple Design Resources (the UI Kit for Figma included): their licence allows only mock-ups of programs for Apple's systems and forbids taking content from them for other systems. The sources for this style: the public pages of the Human Interface Guidelines, WWDC videos and our own observations; the numbers are chosen by ourselves.
- Do not copy fonts, icons and drawings of Apple and Microsoft. The names of the styles for the user are neutral: trademarks of others must not look like ours.

### Icon sets
The icon set is chosen apart from the style; a style only suggests the default one. Two kinds:
- **ours**: the drawings take colours, line width and corners from the design (`IconLook`). Now there is one, outline (`outline`); a new set is one more list of drawings with the same names;
- **installed in the system** (Papirus and any other from `/usr/share/icons` or `~/.local/share/icons`): it is only switched on, its files are not changed or copied, so the licence of the set does not limit us. For the light and the dark theme the matching pair is taken if there is one (`Papirus-Light`, `Papirus-Dark`).

The settings `corners` and `logos` are shown only for our set. Icons that the theme itself draws (arrows, marks) do not depend on the set.

## Settings and the window

```ts
type Option =
  | { key: string; type: 'colour'; title: string; group: string; default: string }
  | { key: string; type: 'choice'; values: { value: string; title: string }[]; … }
  | { key: string; type: 'number'; min: number; max: number; step: number; unit: 'px' | '%'; … }
  | { key: string; type: 'switch'; … };
// when?: { key, value }: show only with this choice of another setting
```

- The window draws them by kind: a wheel for `colour`, a list for `choice`, a slider for `number`. A new style needs no new code.
- Three levels: style and colour; settings of the style by groups; individual parts (`overrides`), hidden by default.
- The generator itself draws the preview: the window keeps a running `gjs` and passes it the theme file, and gets back an SVG from the ready design. The separate drawing in `settings.py` and the table of colours in `wheel.json` go away, so the preview cannot differ from the theme.
- The texts of `options` go through `translations.json`, as now (a test checks it).

## Targets

```ts
interface Target {
  id: string;
  can: Capabilities;                          // gradients, transparency, different sides of a border, shadows
  build(design: Design, context: Context): Folders;
  install(context: Context): Step[];          // what to change in the system
}
```

- One `simplify(paint, can)` for all: a gradient becomes its middle colour, transparency is laid on `over`, the border becomes uniform, the shadow goes away. Now every translator does this in its own way.
- One `draw(part, state)` for all: the SVG of an element. Kvantum, xfwm4, the marks of GTK, Cinnamon and the preview take it.
- There are no exceptions for `icons` and the frames `-Picom`, `-xhdpi`: a target itself returns all its folders.
- A target is split into files: `widgets.ts` (the widgets of the toolkit), `programs.ts` (patches for Thunar, Catfish and others), `xfce.ts` (panel, menu). Patches do not mix with the description.

| Target | Gradients | Transparency | Different sides of a border | Shadows |
|---|---|---|---|---|
| GTK 3, GTK 4 | yes | yes | yes | yes |
| Kvantum | yes, as a picture | yes | yes | only within the element |
| xfwm4 | yes, as a picture | no, the edge is not smoothed | yes | through picom |
| GTK 2 (murrine) | no | no | no | no |
| Cinnamon | to check | yes | to check | to check |
| Openbox, labwc | not used | no | no | no |

GTK 2 is simplified on purpose: there are few such programs, and drawing them with pictures would break Qt without Kvantum, which takes its colours from there.

## Contrast
Now the pairs of colours are listed by hand in Material roles. The new check walks through the design itself: in every element and state the text is compared with the worst point of the background (for a gradient with every stop). A style that does not pass is not built. Weakening the state layer stays a tool of the Material style. The user's `overrides` are checked too, but only give a warning.

## Applying and undoing
A target does not run commands but returns steps as data:

```json
[
  { "do": "folder", "from": "Cobalt-Dark-3fa2c1", "to": "themes" },
  { "do": "xfconf", "channel": "xsettings", "key": "/Net/ThemeName", "type": "string", "value": "Cobalt-Dark-3fa2c1" },
  { "do": "gsettings", "schema": "org.gnome.desktop.interface", "key": "color-scheme", "value": "prefer-dark" },
  { "do": "ini", "file": "~/.config/Kvantum/kvantum.kvconfig", "section": "General", "key": "theme", "value": "Cobalt-Dark-3fa2c1" },
  { "do": "adapter", "name": "xfce-panel" }
]
```

- One engine in Python carries them out. Before every change it writes the previous value to the journal. Undo goes through the journal backwards, so every new action can be undone at once, and `restore.sh` does not have to be extended by hand.
- If the user changed a value after us, undo leaves it alone.
- New folders are first made completely, then the settings are switched, then the old ones are removed. A failure in the middle leaves a working theme.
- What is not a simple record (the panel and docklike, picom, the tray) stays an adapter with two functions: apply and undo.
- Only the separate step of copying to `/usr/share` has root rights, all of it with one request for the password.
- The engine finds out the desktop (`XDG_CURRENT_DESKTOP`) and takes only the targets that fit it.
- The command `apply.sh NAME` and its parameters stay as a thin wrapper.

Python, because the window, the schedule and the icons already run on it, and it is easy to test. The generator stays in TypeScript in `gjs`: the user does not need Node.

## Folders

```
src/core/       design.ts, contrast.ts, simplify.ts, draw.ts, theme-file.ts
src/styles/     material/, fluent/, a third style after macOS
src/targets/    gtk2/, gtk3/, gtk4/, xfwm4/, kvantum/, icons/, cinnamon/
src/hosts/      node.ts, gjs.ts
app/            engine.py, journal.py, adapters/, schedule.py, window/
tools/          apply.sh, restore.sh (wrappers), generated files
test/           references, check of the borders, styles, engine
```

## Checked with a prototype
A prototype outside the repository (eight elements were enough to test the model):
- from the new model, a button, a field, a tab, a menu item and a row come out with the same CSS of the rest state as now;
- a rectangular style with raised borders and gradients is described by the same model, and the common drawing, simplifying and contrast check worked without exceptions;
- the automatic contrast check at once found four illegible states in that second style;
- a design is computed in about 7 ms in Node.

Not checked: the styles after Fluent and macOS; the speed of the preview in `gjs`; what Cinnamon can do; the look of compound elements (switch, slider) in the second style; the second style in real programs.

## The move
Every step leaves a working program. For steps 1 to 4 the files themselves are the reference: the Material themes have to stay the same to the byte, except for names and service lines.

1. Reference: hashes of all files for a set of themes (light, dark, contrast, comfortable, tinted).
2. `Design` from the present `parts()`; the translators move to it one by one: GTK 3 and 4, Kvantum, xfwm4, GTK 2, icons.
3. Material moves to `styles/material/`, the roles of the palette do not leave it; the contrast check walks through the design.
4. Targets with a single interface, patches for programs in separate files.
5. The theme file, new names of folders, reading old names.
6. The style after Fluent, then after macOS, and comparing pictures. Here the model is corrected while little depends on it.
7. The window from the list of settings, the preview from the generator.
8. The engine with a journal instead of `apply.sh` and `restore.sh`; moving over from the old `before` files.
9. Cinnamon as the first target written by the new rules.

## What not to do
- Templates that replace colours: states would again be described in every toolkit separately.
- Styles that are loaded as code: a file of someone else must not run.
- Exceptions for a style in a target (`if style === …`): if the model lacks something, extend the model.
- Rewriting everything at once.
