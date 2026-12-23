M3 XFCE brings Material 3 to the classic XFCE desktop: dense elements for a mouse, one palette from one source colour, calm surfaces without gradients. This book describes how to use it.

## Language

- The interface speaks plainly, without exclamations and emoji. A button names the action: "Save", "Cancel", "Refresh".
- Only the first word of a name has a capital letter: "Window buttons", not "Window Buttons".
- An error says what happened and what to do: "The file was not saved: the disk is full".
- An element with only an icon always has a tooltip (`Tooltip`).

## Colour

- Every theme grows from one colour: violet #6750A4, green #3A6A20, blue #36618E. The mode is dark or light, the palette `tonal` or the more saturated `vibrant` (section "Vibrant palettes"). Each has a high contrast variant: text at least 7:1, visible borders of buttons and fields.
- Show depth with surfaces, not with shadows: content on `surface-container-lowest`, a window on `surface-container-low`, the panel, title bar and menu on `surface-container`, a dialog on `surface-container-high`, a field on `surface-container-highest`.
- The main text is `on-surface`, the secondary text `on-surface-variant`. Both are legible on all surfaces.
- `primary` marks one main action, the switched-on state and the focus. One `primary` button per window.
- The selection and a normal button have the background `secondary-container` with the text `on-secondary-container`.
- `error` only for errors and actions that cannot be undone. There is always a word next to it, the colour alone is not enough.
- `success` and `warning` have a fixed hue in all themes, so that they do not match `error` or `primary`. A warning bar: `warning-container` with `on-warning-container`.
- `outline` for the borders of controls, `outline-variant` only for decorative lines: its contrast is low.

## States

| State | Rule |
|---|---|
| Hover | a layer of the text colour, 9% (`opacity-hover`) |
| Pressed | a layer of the text colour, 18% (`opacity-pressed`) |
| Focus | a `primary` line as thick as `focus-width` with a gap of `focus-offset`; inside in a field, list and tab |
| Disabled | opacity 38% (`opacity-disabled`) |

Take the ready colours of the states (`primary-hover`, `item-pressed` and so on), do not mix them yourself: where a full layer would bring the contrast below 4.5:1, it is already weakened in them. Disabled elements do not meet the contrast requirement, so do not hide anything important in them.

## Font

Roboto 13 px (`body`), the same size with weight 500 for buttons, tabs and window titles (`label`), captions 12 px (`caption`), the terminal Roboto Mono 12 px (`terminal`). Only the headings of GTK 4 programs are larger: `large-title` 28, `title-1` 24, `title-2` 20 (weight 400), `title-3` 17, `title-4` 15, `heading` 13 (weight 500), `caption-heading` 12. Everywhere else weight, colour and spacing give the hierarchy.

## Sizes and shape

- A control is 24 px (`control-height`), the panel and the title bar 32 px (`bar-height`). The clickable area is at least 24×24 px. Made for a mouse, not for touch.
- The radius gets smaller with the size: a window `radius-window`, a button and a menu `radius-button` and `radius-menu`, a field `radius-field`, a menu item `radius-menu-item`, a tooltip `radius-tooltip`.
- Only floating windows (`shadow-window`) and menus (`shadow-menu`) have a shadow.
- Rounded windows have no outline: the compositor cuts the finished window, and a line would break off at the corners.
- Only colour changes smoothly: in 83 ms for buttons and tabs, in 167 ms for the switch. Rows of lists and menu items change at once, so as not to lag behind the mouse. When animations are off in the system, there are no transitions.
- The selected row in a window without focus is grey (`surface-container-highest`), in the active one `secondary-container`.

## Icons

- An outline of 2 px on a 24×24 grid, rounded ends, one colour `on-surface`. Up to 24 px icons are outlines.
- Larger folders and places are filled with `primary` and have an outline sign in `on-primary`.
- System settings and menu categories over 24 px are `primary-container` tiles with a sign in `on-primary-container`: there are many next to each other, so the colour is calmer than that of folders.
- `primary` as a dot marks only what waits for an action, for example an update.
- We do not draw icons of other programs: Papirus gives them.
- All outlines lie in `assets/Icons/icons.json` (name, other names, outline). The system has no logo: write the name as plain text.

## Components

The samples are drawn in HTML and CSS after the GTK styles. GTK draws the real widgets from the theme that the generator makes, so take the `m3-…` classes from `components/bundle.css` for web mock-ups, and the theme itself for XFCE programs.
