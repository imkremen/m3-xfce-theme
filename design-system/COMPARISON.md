# Comparison with macOS 27, Windows 11 26H2 and Ubuntu 26.10

As of 22 December 2026. Our numbers come from `src/` and were measured on the three tonal palettes. Marks of the sources: **O** official documentation or code, **P** press.

## Conclusion

The base is solid: density, text size, contrast and opaque surfaces match what other systems came to, or came back to, this year. The four main gaps (high contrast, the colour of warnings, frames for HiDPI, a narrow scroll bar and window edge) were closed the same day. Items 7 to 11 were done later. Items 5, 6 and 12 to 14 remain.

## Numbers side by side

| | M3 XFCE | macOS 27 | Windows 11 | Ubuntu 26.10 (GNOME 51) |
|---|---|---|---|---|
| Window radius | 16 px | the same for all programs (P); 20 pt by one review (P) | 8 px, 0 when maximised and snapped (O) | 15 px in libadwaita (O) |
| Button radius | 12 px (fully round) | not found | 4 px (O) | not checked |
| Button height | 24 px | area 28×28 pt by default, 20×20 pt at least (O) | target about 40×40 px (O); there is a compact density (O) | 34 px (O, code) |
| Main text | 13 px | 13 pt, at least 10 pt (O) | 14 px (O) | the system's, relative sizes (O) |
| Text scale | 13 and 12, GTK 4 headings 15–28 px | 11 styles, 10–26 pt (O) | 8 styles, 12–68 px (O) | 82–181% of the main one (O, code) |
| Focus | 2 px, gap 2 px | a ring in fields, highlight in lists (O) | 2 px + 1 px in a second colour, gap 1 px (O) | yes; its fading can be switched off (O) |
| Motion | 83 and 167 ms, colour only | yes, with the Reduce Motion setting (O) | 83, 167, 250 ms (O) | 200 ms in lists (O, code), Reduced Motion (O) |
| High contrast | yes, from 7:1 | Increase Contrast (O) | 4 themes, usually from 7:1 (O) | yes, borders 15% → 50% (O) |
| Accent colour | any, but through a build | a choice in the settings (O) | a choice in the settings (O) | 9 ready ones in the settings (O) |

## What is already good

- **Opaque surfaces.** After the criticism of Tahoe, Apple added a slider from transparent to tinted (P), and Ubuntu made its dock opaque (P). We have nothing to correct.
- **Text contrast.** The main text has 13.2–15.5:1, the secondary one 7.2:1 and more on all surfaces. Apple advises 4.5:1 (O). The build stops if text is illegible.
- **Density.** 13 px of text match macOS, 24 px lie between its minimum of 20 and its usual 28.
- **The same radius for all windows.** macOS 27 has only just come to this (P). Our 16 px almost match the 15 px of libadwaita, so those programs do not stand out.
- **A palette from any colour** is more flexible than the nine ready ones in GNOME.
- **Folders in the colour of the theme.** Ubuntu 26.04 moved to the same (P).

## What to improve

### First (done)

The description shows the state before the changes.

1. **Warning and error do not differ.** In the violet dark theme the warning is `#EFB8C8`, the error `#FFB4AB`: both are pink, the contrast between them is 1.00:1 in all six palettes. "Success" even equals `primary`. Apple plainly advises not to rely on colour alone (O), libadwaita has separate green, yellow and red (O). *What to do:* add the roles `success` and `warning` with a fixed hue fitted to the theme and with a contrast check. Changes in `palette.ts`, `contrast.ts`, `css.ts`.
2. **A high contrast mode.** All three systems have one. The colour library can already do it: at level 1 the secondary text rises from 8.4–10.1 to 16.3–18.6:1, decorative lines from 1.5–1.8 to 7.9–9.3:1. *What to do:* the parameter `--contrast high` and visible borders for fields and buttons. The cheapest of the large improvements.
3. **The scroll bar and the window edge.** The slider has 8 px, the window border 1 px. Apple names 20×20 pt as the smallest area (O), our own rule says 24. *What to do:* keep the look of 8 px and widen the area with a transparent margin to 14–16 px; for the picom frames give the side and bottom edges 4 px in the colour of the window.
4. **HiDPI.** Frames and window buttons are pictures only at 1×, so at double scale the title bar stays small. Ubuntu supports even fractional scales (P). *What to do:* generate a separate 2× frame (`-xhdpi`). We have not checked it on a real HiDPI screen.

### Then

5. **Dark windows merge.** The surfaces of the dark theme differ by 1.05–1.09:1, and a shadow on a dark background is almost invisible. Windows gives every window a line of 1 px in addition to the shadow (O). We have no line, because picom would cut it at the corners. *What to try:* a picom shader that draws the line along the edge that is already rounded. It needs the `glx` backend, now it is `xrender`; in a virtual machine it may be slow.
6. **Automatic choice of day, night and colour.** Now the theme is changed by a command. *What to do:* a timer that switches a dark/light pair, and the source colour from the wallpaper (`--image`): the library has the functions this needs.
7. **Headings (done).** The scale has only 13 and 12 px, and the classes `title-1`…`title-4` and `heading` are not described. Because of this GTK 4 programs show headings in the normal size. *What to do:* add them in per cent, as in libadwaita: 181, 136, 136, 118.
8. **Soft motion (done for buttons, tabs and the switch).** The CSS has no transition at all, states jump. *What to do:* 83–167 ms only for the colour of buttons, the switch and rows. GTK itself switches transitions off when animations are off in the system.
9. **Fewer icons in menus (done: `--no-menu-icons`).** macOS 27 removed most of them (P); Apple's rule: either all items of a group have icons or none (O). Our desktop menu mixes outline icons, coloured ones and empty places. *What to do:* a parameter of `apply.sh` that switches menu icons off (`Gtk/MenuImages`). Older programs obey it, new ones may not.

### Small things

10. **The selection in a window without focus (done)** looks the same as in the active one. macOS makes it grey (O). Add the state `:backdrop` for lists.
11. **Nested radii (done).** A menu of 12 px minus the padding of 6 gives 6, and an item has 8. Make it 6.
12. **Windows tiled to an edge.** Windows removes their rounding (O). We have not checked this with picom.
13. **A roomier density** for touch screens: `--density comfortable` with elements of 32 px.
14. **The cursor.** The theme does not set it. GNOME 51 moved to vector ones (O). It is enough to recommend a ready set.

## What not to take

- **Glass and blur.** Two systems are going back to opaque this year, and in XFCE only picom gives blur, at the price of speed.
- **Buttons of 34–40 px by default.** They are made for touch as well; 24 px is enough for a mouse.
- **A radius of 20 px and more.** The corners would start to cut the content of programs that do not know about it.
- **Quick settings and a notification centre.** All three have them, but a theme cannot make them: they are separate programs.

## Order of work

1. Items 6 and 13 add new parameters and files.
2. Item 12 only needs a check in the virtual machine.
3. Item 5 is an experiment with an unknown result.

## What could not be checked

- No exact radius of macOS 27 from Apple was found; 20 pt comes from one review.
- The official pages we read do not name the heights of Windows elements in pixels.
- The description of Windows 26H2 comes from the press. Its changes (the place and size of the taskbar, the sizes of the Start menu) concern settings, not the look of elements.
- Almost nothing is written about changes of the look of Yaru in 26.10; the reviews concern 26.04.

## Sources

- Apple, HIG: [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Menus](https://developer.apple.com/design/human-interface-guidelines/menus), [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection), [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- macOS 27, press: [9to5Mac](https://9to5mac.com/2026/06/09/macos-27-golden-gate-includes-these-changes-that-tahoe-critics-will-appreciate/), [MacRumors](https://www.macrumors.com/roundup/macos-27/), [Low End Mac](https://lowendmac.com/2026/macos-27-0-golden-gate/), [Cult of Mac](https://www.cultofmac.com/news/liquid-glass-changes-ios-27-macos-27)
- Microsoft: [Geometry](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry), [Typography](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography), [Motion](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion), [Layering](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/layering), [Targeting](https://learn.microsoft.com/en-us/windows/apps/design/input/guidelines-for-targeting), [Contrast themes](https://learn.microsoft.com/en-us/windows/apps/design/accessibility/high-contrast-themes), [Visual feedback](https://learn.microsoft.com/en-us/windows/apps/develop/input/guidelines-for-visualfeedback), [Compact sizing](https://learn.microsoft.com/en-us/windows/apps/develop/ui/controls/compact-sizing), [WinUI code](https://github.com/microsoft/microsoft-ui-xaml)
- Windows 26H2, press: [Pureinfotech](https://pureinfotech.com/windows-11-26h2-new-features/), [Windows Central](https://www.windowscentral.com/microsoft/windows-11/windows-11-2026-update-26h2-changes-for-start-menu-taskbar-and-search)
- GNOME: [51](https://release.gnome.org/51/), [50](https://release.gnome.org/50/), [libadwaita variables](https://gnome.pages.gitlab.gnome.org/libadwaita/doc/main/css-variables.html), [libadwaita code](https://gitlab.gnome.org/GNOME/libadwaita), [Typography](https://developer.gnome.org/hig/guidelines/typography.html)
- Ubuntu, press: [folders and theme 26.04](https://www.omgubuntu.co.uk/2026/03/ubuntu-2604-new-folder-icons), [changes in 26.04](https://www.omgubuntu.co.uk/2026/04/ubuntu-26-04-lts-changes-since-24-04), [26.10](https://www.newinlinux.com/whats-new-in-ubuntu-26-10-stonking-stingray/)
