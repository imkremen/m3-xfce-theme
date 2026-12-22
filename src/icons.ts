import { iconLooks, type Theme } from './components.ts';
import { documentRules, documents, extraFlat, extraSubjects, moreFlat, programOutlines, symbolicOnly, type Drawing } from './icon-extras.ts';
import { png, type Files } from './images.ts';
import { tokens as t } from './tokens.ts';

/** Outline drawing on a 24x24 grid. `dim` is painted faintly, `solid` is filled. */
interface Glyph {
  path?: string;
  dim?: string;
  solid?: string;
  /** Filled in the accent colour. */
  accent?: string;
}

// Drawings shared with prototype/build.py keep the same outlines.
const folder = 'M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z';
const speaker = 'M4 9h4l5-4v14l-5-4H4Z';
const mic = 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4';
const wired = 'M9 3h6v5H9ZM12 8v4M5 12h14M5 12v4M19 12v4M3 16h4v4H3ZM17 16h4v4h-4Z';
const wifi = ['M12 20h.01', 'M9.5 16.5c1.500-1.500 3.500-1.500 5 0', 'M6 13c3-3 9-3 12 0', 'M3 9c5-5 13-5 18 0'];
const battery = 'M3 7h16v10H3ZM22 11v2';
// A tile with one coat of paint running down: the icon of this project, tools/onecoat.svg, as an outline.
const coat = 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4ZM4 5h16M4 7h16M4 9h16M3 10.750a1.750 1.750 0 0 1 3.500 0M7.500 11a2 2 0 0 1 4 0M12.500 11a2 2 0 0 1 4 0M17.500 10.750a1.750 1.750 0 0 1 3.500 0M6.500 10v5a.5 .5 0 0 0 1 0v-5M11.500 10v2.500a.5 .5 0 0 0 1 0V10M16.500 10v7a.5 .5 0 0 0 1 0v-7';
const bolt = 'M12 8l-3 4h4l-3 4';
const bell = 'M6 17V11a6 6 0 0 1 12 0v6l2 1H4ZM10 21h4';
const bluetooth = 'M7 8l10 8-5 4V4l5 4-10 8';
const dot = 'M19 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z';
const slash = 'M4 4l16 16';
const page = 'M6 3h8l4 4v14H6ZM14 3v4h4';
const clock = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2';
const screen = 'M3 4h18v12H3ZM8 20h8M12 16v4';
const lens = 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5';
const trash = 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13';
const home = 'M4 11l8-7 8 7v9h-6v-6h-4v6H4Z';
const globe = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18';
const down = 'M12 4v11M7 11l5 5 5-5M5 20h14';
const image = 'M4 5h16v14H4ZM4 16l5-5 4 4 3-3 4 4M15 9h.01';
const music = 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z';
const video = 'M4 5h16v14H4ZM10 9l5 3-5 3Z';
const people = 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21a8 8 0 0 1 16 0';
const star = 'M12 4l2.500 5.200 5.500.800-4 4 1 5.700-5-2.700-5 2.700 1-5.700-4-4 5.500-.800Z';
const disk = 'M4 13h16v6H4ZM6 5h12l2 8H4ZM16 16h.01';
const usb = 'M8 3h8v6H8ZM6 9h12v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z';
const disc = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z';
const lock = 'M6 11h12v9H6ZM8 11V8a4 4 0 0 1 8 0v3';
const sliders = 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4';
const doc = `${page}M9 12h6M9 16h6`;

const clipboard = 'M6 5h12v16H6ZM9 3h6v4H9ZM9 12h6M9 16h6';
const loud = `${speaker}M16 9c2 2 2 4 0 6M19 6c4 4 4 8 0 12`;
const sun = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2';
const palette = 'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3c2 0 3-1 3-3 0-5-4-9-9-9ZM7.500 12h.01M9.500 8h.01M14.500 8h.01';
const power = 'M12 3v9M7 6a8 8 0 1 0 10 0';
const leave = 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9';
const pane = 'M3 4h18v16H3Z';

const info = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v5M12 8h.01';
const question = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9.500 9.500a2.500 2.500 0 1 1 3.800 2.100c-.8.5-1.300 1-1.300 1.900M12 16.500h.01';
const warning = 'M12 4L2.500 20h19ZM12 10v4.500M12 17h.01';
const failure = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9 9l6 6M15 9l-6 6';
const keyboard = 'M2 6h20v12H2ZM6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8';
const mouse = 'M12 3a6 6 0 0 0-6 6v6a6 6 0 0 0 12 0V9a6 6 0 0 0-6-6ZM12 7v4';
const gamepad = 'M8 7h8a5 5 0 0 1 5 5l.5 5a2.500 2.500 0 0 1-4.500 1.500L15 16H9l-2 2.500A2.500 2.500 0 0 1 2.500 17L3 12a5 5 0 0 1 5-5ZM8 10v4M6 12h4M16 11h.01M17.500 13.500h.01';
const camera = 'M4 7h4l2-3h4l2 3h4v13H4ZM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z';
const chip = 'M7 7h10v10H7ZM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4';
const save = 'M4 4h13l3 3v13H4ZM8 4v5h7V4M8 20v-6h8v6';
const mail = 'M3 5h18v14H3ZM3 7l9 6 9-6';
const chart = 'M4 4v16h16M8 16v-4M12 16V8M16 16v-6';
const pulse = 'M3 12h4l3-7 4 14 3-7h4';
const pencil = 'M4 20l1-5L16 4l4 4L9 19Z';
const calendar = 'M4 6h16v14H4ZM4 11h16M8 3v4M16 3v4';
const check = 'M5 12l5 5 9-10';
const cross = 'M6 6l12 12M18 6L6 18';
const plus = 'M12 5v14M5 12h14';
const minus = 'M6 12h12';
const refresh = 'M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5';
const grid = 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z';
const shield = 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6Z';

const list = (names: string): string[] => names.trim().split(/\s+/);

/** Folders: an outline up to 24 px, a folder with an emblem above. */
const folders: [names: string, small: string, emblem: string][] = [
  ['folder folder-open inode-directory folder-visiting folder-drag-accept', folder, ''],
  ['folder-documents folder-document folder-text', doc, doc],
  ['folder-download folder-downloads', down, down],
  ['folder-music folder-sound', music, music],
  ['folder-pictures folder-picture folder-images folder-image', image, image],
  ['folder-videos folder-video', video, video],
  ['folder-publicshare folder-public', people, people],
  ['folder-templates folder-template', page, page],
  ['folder-remote folder-network', globe, globe],
  ['folder-recent', clock, clock],
  ['folder-favorites folder-bookmark user-bookmarks', star, star],
  ['user-home folder-home', home, home],
  ['user-desktop folder-desktop', screen, screen],
];

const wifiGlyph = (level: number): Glyph => ({ path: wifi.slice(0, level).join(''), dim: wifi.slice(level).join('') });

/** `charge` runs from 0 to 1. */
function batteryGlyph(charge: number, charging: boolean): Glyph {
  if (charging) return { path: `${battery}${bolt}` };
  const width = Math.round(charge * 10 * 2) / 2;
  return width > 0 ? { path: battery, solid: `M6 10h${width}v4H6Z` } : { path: battery };
}

function statusIcons(): [names: string, glyph: Glyph][] {
  const icons: [string, Glyph][] = [
    ['nm-device-wired network-wired network-wired-activated network-idle network-transmit network-receive network-transmit-receive', { path: wired }],
    ['nm-no-connection network-offline network-error network-disconnected network-wired-offline network-wired-disconnected', { path: slash, dim: wired }],
    ['network-wireless-offline network-wireless-disconnected network-wireless-disabled', { path: slash, dim: wifi.join('') }],
    ['nm-vpn-active-lock nm-secure-lock network-vpn', { path: lock }],
    ['audio-volume-muted audio-volume-off', { path: `${speaker}M17 10l4 4M21 10l-4 4` }],
    ['audio-volume-low', { path: speaker, dim: 'M16 9c2 2 2 4 0 6M19 6c4 4 4 8 0 12' }],
    ['audio-volume-medium', { path: `${speaker}M16 9c2 2 2 4 0 6`, dim: 'M19 6c4 4 4 8 0 12' }],
    ['audio-volume-high', { path: loud }],
    ['audio-input-microphone audio-input-microphone-high audio-input-microphone-medium audio-input-microphone-low microphone-sensitivity-high microphone-sensitivity-medium microphone-sensitivity-low', { path: mic }],
    ['audio-input-microphone-muted microphone-sensitivity-muted', { path: slash, dim: mic }],
    ['battery-missing xfce4-battery-missing', { path: slash, dim: battery }],
    ['ac-adapter xfpm-ac-adapter gpm-ac-adapter', { path: 'M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0ZM12 18v3' }],
    ['bluetooth bluetooth-active bluetooth-online network-bluetooth blueman-tray blueman-active', { path: bluetooth }],
    ['bluetooth-disabled bluetooth-offline blueman-disabled', { path: slash, dim: bluetooth }],
    ['clipit-trayicon clipit-trayicon-panel clipit-trayicon-offline clipman clipboard', { path: clipboard }],
    // tools/mx-updater-icons.sh hands these two to MX Updater, which ignores icon themes.
    ['mx-updater-none', { path: 'M6 10l4 4 8-8M4 20h16' }],
    ['mx-updater-some', { path: 'M10 4v11M5 10l5 5 5-5M4 20h16', accent: 'M20 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z' }],
    ['image-missing gtk-missing-image', { path: slash, dim: image }],
    ['notification notifications', { path: bell }],
    ['notification-new notifications-new', { path: bell, solid: dot }],
    ['notification-disabled notifications-disabled notification-new-disabled notifications-new-disabled notification-disabled-new notifications-disabled-new', { path: slash, dim: bell }],
    ['display-brightness xfpm-brightness-lcd', { path: sun }],
    ['night-light weather-clear-night', { path: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10Z' }],
  ];
  const signal = ['none', 'weak low', 'ok', 'good', 'excellent'];
  // The dot alone means no signal, so 0% and 25% look the same.
  ['00', '25', '50', '75', '100'].forEach((percent, i) => {
    const names = [`nm-signal-${percent}`, `nm-signal-${percent}-secure`];
    for (const word of list(signal[i]!)) names.push(`network-wireless-signal-${word}`);
    if (i === 4) names.push('network-wireless', 'nm-device-wireless', 'network-wireless-connected');
    icons.push([names.join(' '), wifiGlyph(Math.max(i, 1))]);
  });
  const words: Record<string, number> = { empty: 0, caution: 0.1, low: 0.2, medium: 0.5, good: 0.8, full: 1 };
  /** Names of the battery plugin of the XFCE panel. */
  const legacy: Record<string, string> = { caution: 'critical', low: 'low', medium: 'ok', full: 'full' };
  for (const charging of [false, true]) {
    const suffix = charging ? '-charging' : '';
    for (const [word, charge] of Object.entries(words)) icons.push([`battery-${word}${suffix}${legacy[word] ? ` xfce4-battery-${legacy[word]}${suffix}` : ''}`, batteryGlyph(charge, charging)]);
    for (let n = 0; n <= 100; n += 10) {
      icons.push([`battery-level-${n}${suffix} battery-${String(n).padStart(3, '0')}${suffix}`, batteryGlyph(n / 100, charging)]);
    }
  }
  icons.push(['battery-full-charged battery-charged battery-level-100-charged', { path: `${battery}M7.500 12l2.500 2.500 4.500-5` }]);
  return icons;
}

const actionIcons: [names: string, path: string][] = [
  ['go-previous back', 'M15 5l-7 7 7 7'],
  ['go-next forward', 'M9 5l7 7-7 7'],
  ['go-up', 'M5 15l7-7 7 7'],
  ['go-down', 'M5 9l7 7 7-7'],
  ['pan-start', 'M14 8l-4 4 4 4'],
  ['pan-end', 'M10 8l4 4-4 4'],
  ['pan-up', 'M8 14l4-4 4 4'],
  ['pan-down', 'M8 10l4 4 4-4'],
  ['go-home', home],
  ['edit-find system-search', lens],
  ['zoom-in', `${lens}M8 11h6M11 8v6`],
  ['zoom-out', `${lens}M8 11h6`],
  ['view-grid view-list-icons show-grid', grid],
  ['view-list view-list-details view-list-compact open-menu application-menu', 'M4 6h16M4 12h16M4 18h16'],
  ['view-more', 'M12 5h.01M12 12h.01M12 19h.01'],
  ['view-refresh reload gtk-refresh', refresh],
  ['window-close process-stop gtk-close gtk-cancel gtk-no dialog-cancel', cross],
  ['window-minimize list-remove gtk-remove archive-remove', minus],
  ['window-maximize', 'M6 6h12v12H6Z'],
  ['window-restore', 'M4 9h11v11H4ZM9 9V4h11v11h-5'],
  ['list-add tab-new gtk-add', plus],
  ['object-select emblem-ok dialog-ok dialog-apply gtk-ok gtk-apply gtk-yes blueman-trust', check],
  ['document-new gtk-new', `${page}M12 11v6M9 14h6`],
  ['folder-new add-folder-to-archive', `${folder}M12 10v6M9 13h6`],
  ['document-open gtk-open gtk-directory', folder],
  ['document-save gtk-save', save],
  ['document-save-as extract-archive run-install system-upgrade', down],
  ['document-properties preferences-other gtk-properties gtk-preferences', sliders],
  ['edit-copy folder-copy tools-media-optical-copy', 'M9 9h11v11H9ZM5 15H4V4h11v1'],
  ['edit-paste', 'M6 5h12v16H6ZM9 3h6v4H9Z'],
  ['edit-cut', 'M7 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM17 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM8.500 15.500L17 3M15.500 15.500L7 3'],
  ['edit-delete gtk-delete', trash],
  ['edit-clear gtk-clear', 'M9 5h12v14H9l-6-7ZM12 9l5 6M17 9l-5 6'],
  ['edit-undo', 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H9'],
  ['edit-redo', 'M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h5'],
  ['document-edit edit-rename gtk-edit', pencil],
  ['media-playback-start', 'M7 5l12 7-12 7Z'],
  ['media-playback-pause', 'M8 5v14M16 5v14'],
  ['media-playback-stop', 'M6 6h12v12H6Z'],
  ['media-skip-backward', 'M18 6l-8 6 8 6ZM6 6v12'],
  ['media-skip-forward', 'M6 6l8 6-8 6ZM18 6v12'],
  ['media-eject', 'M12 5l7 9H5ZM5 19h14'],
  ['system-log-out application-exit gtk-quit', leave],
  ['system-lock-screen xfsm-lock changes-prevent object-locked gnome-lockscreen', lock],
  ['system-shutdown xfsm-shutdown', power],
  ['system-reboot xfsm-reboot', 'M4 12a8 8 0 1 0 2.500-5.800M4 3v5h5'],
  ['system-suspend xfsm-suspend', 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10Z'],
  ['system-hibernate xfsm-hibernate system-suspend-hibernate', 'M12 3v18M4 7.500l16 9M20 7.500l-16 9'],
  ['system-switch-user xfsm-switch-user', 'M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM2 20a7 7 0 0 1 14 0M17 5l4 3-4 3M21 8h-5'],
  ['help-about gtk-about gtk-info', info],
  ['help-contents gtk-help help-faq', question],
  ['help-donate', 'M12 20C5 15 3 12 3 9a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3-2 6-9 11Z'],
  ['add-files-to-archive', `${page}M12 11v6M9 14h6`],
  ['bookmark-new', 'M7 4h10v16l-5-4-5 4Z'],
  ['blueman-untrust', 'M5 12l5 5 9-10M4 4l16 16'],
  ['color-picker color-select gtk-select-color', 'M14 6l4 4M11 7l6 6M13 9l-8 8v2h2l8-8M15 5a2.800 2.800 0 0 1 4 4l-2 2-4-4Z'],
  ['contact-new', 'M10 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM2 21a8 8 0 0 1 14-5M19 14v6M16 17h6'],
  ['cursor-arrow', 'M6 3l13 9-6 1.500L10 20Z'],
  ['document-preview show-hidden', 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],
  ['document-revert', 'M4 12a8 8 0 1 0 2.500-5.800M4 3v5h5M12 8v5l3 2'],
  ['edit-select-all', 'M8 8h8v8H8ZM4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3'],
  ['folder-move', `${folder}M9 13h6M13 10.500l2.500 2.500-2.500 2.500`],
  ['folder-saved-search', `${folder}M11 10a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM13 14.500l2 2`],
  ['go-bottom', 'M6 5l6 6 6-6M6 13l6 6 6-6'],
  ['go-jump', 'M4 6v5a4 4 0 0 0 4 4h11M15 11l4 4-4 4'],
  ['view-fullscreen gtk-fullscreen', 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'],
  ['view-restore gtk-leave-fullscreen', 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5'],
  ['gtk-cdrom', disc],
  ['insert-link', 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1'],
  ['insert-text', 'M5 7V4h14v3M12 4v16M9 20h6'],
  ['key-enter', 'M20 5v8H5M9 9l-4 4 4 4'],
  ['object-unlocked changes-allow', 'M6 11h12v9H6ZM8 11V8a4 4 0 0 1 7.500-2'],
  ['pgp-keys', 'M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM11 12l9-9M16 7l3 3'],
  ['show-sidebar', `${pane}M9 4v16`],
  ['system-run', 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200'],
  ['view-compact', 'M4 5h16M4 10h16M4 15h16M4 20h16'],
  ['view-dual', `${pane}M12 4v16`],
  ['view-list-tree', 'M4 5h6M8 12h12M8 19h12M4 9v10h1M4 12h1'],
  ['view-sort-ascending', 'M4 6h6M4 12h9M4 18h12M19 5v9M16.500 11.500L19 14l2.500-2.500'],
  ['view-sort-descending', 'M4 6h12M4 12h9M4 18h6M19 19v-9M16.500 12.500L19 10l2.500 2.500'],
  ['window-new', `${pane}M3 9h18M12 12v5M9.500 14.500h5`],
  ['zoom-original zoom-fit-best zoom-best-fit', `${lens}M11 8v6M9.500 9l1.500-1`],
];

/**
 * Devices, places, programs and settings: an outline up to 24 px, a tile above. All tiles look the same,
 * because a device and a program can stand side by side. Every entry of the XFCE settings window on
 * MX Linux is here: a few outlines among Papirus icons look like a mistake.
 */
const subjects: [names: string, path: string][] = [
  ['user-trash trashcan_empty', trash],
  ['user-trash-full trashcan_full', `${trash}M10 11v5M14 11v5`],
  ['document-open-recent', clock],
  ['network-workgroup network-server', wired],
  ['computer video-display', screen],
  ['drive-harddisk drive-harddisk-system drive-harddisk-root gnome-dev-harddisk', disk],
  ['drive-removable-media drive-removable-media-usb drive-harddisk-usb media-removable media-flash gnome-dev-removable-usb', usb],
  ['drive-optical media-optical media-cdrom gnome-dev-cdrom-audio', disc],
  ['input-keyboard', keyboard],
  ['input-mouse', mouse],
  ['input-tablet', `${pencil}M4 4h7M4 4v7`],
  ['input-gaming gnome-joystick', gamepad],
  ['camera-photo', camera],
  ['camera-web', 'M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM7 21h10'],
  ['multimedia-player', 'M6 3h12v18H6ZM9 6h6v4H9ZM12 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],
  ['audio-card network-card modem', chip],
  ['media-floppy', save],
  ['media-tape', 'M3 6h18v12H3ZM8 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM16 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],
  ['avatar-default', people],
  ['org.xfce.settings.manager xfce4-settings-manager xfce4-settings preferences-desktop preferences-system preferences-desktop-personal gnome-settings', sliders],
  ['help-browser system-help', question],
  ['applications-other applications-all gnome-applications org.xfce.garcon', grid],
  ['applications-graphics org.xfce.settings.appearance preferences-desktop-theme', palette],
  ['applications-games', gamepad],
  ['applications-accessories applications-utilities', 'M6 3h12v18H6ZM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01'],
  ['applications-internet', globe],
  ['applications-multimedia', video],
  ['applications-office', 'M3 8h18v12H3ZM9 8V4h6v4M3 13h18'],
  ['applications-development', 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16'],
  ['applications-system org.xfce.panel.cpugraph xfce4-cpugraph-plugin xfce4-cpufreq-plugin', chip],
  ['org.xfce.ScreenSaver preferences-desktop-screensaver', 'M19 15A8 8 0 1 1 10 5a6.500 6.500 0 0 0 9 10ZM18 3v4M16 5h4'],
  ['org.xfce.xfwm4', `${pane}M3 9h18`],
  ['org.xfce.xfwm4-tweaks', `${pane}M3 9h18M7 14.500h10M14 13v3`],
  ['org.xfce.panel xfce4-panel', `${pane}M3 15h18`],
  ['org.xfce.workspaces org.xfce.panel.pager', `${pane}M12 4v16M3 12h18`],
  ['org.xfce.xfdesktop preferences-desktop-wallpaper', image],
  ['org.xfce.terminal-settings org.xfce.terminal org.xfce.terminalemulator utilities-terminal gnome-terminal', `${pane}M7 9l3 3-3 3M13 15h4`],
  ['org.xfce.notification xfce4-notifyd', bell],
  ['org.xfce.orage', calendar],
  ['org.xfce.thunar org.xfce.filemanager system-file-manager xfce-filemanager org.xfce.panel.directorymenu', folder],
  ['org.xfce.session xfce4-session org.xfce.panel.actions', power],
  ['org.xfce.powermanager xfce4-power-manager-settings gnome-power-manager', 'M13 3L5 14h6l-1 7 8-11h-6Z'],
  ['org.xfce.volman xfce-mount preferences-desktop-peripherals', usb],
  ['org.xfce.settings.accessibility preferences-desktop-accessibility', 'M12 2.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3ZM5 8.500l7 1.500 7-1.500M12 10v5M12 15l-3.500 6M12 15l3.500 6'],
  ['org.xfce.settings.color xfce4-color-settings', 'M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11Z'],
  ['org.xfce.settings.default-applications preferences-desktop-default-applications', star],
  ['org.xfce.settings.display', screen],
  ['org.xfce.settings.editor', 'M9 4c-4 0-1 7-5 8 4 1 1 8 5 8M15 4c4 0 1 7 5 8-4 1-1 8-5 8'],
  ['org.xfce.settings.keyboard org.xfce.panel.xkb', keyboard],
  ['org.xfce.settings.mouse', mouse],
  ['xfce4-clipman-plugin', clipboard],
  ['multimedia-volume-control xfce4-pulseaudio-plugin', loud],
  ['audio-speakers', 'M6 3h12v18H6ZM12 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 7h.01'],
  ['blueman', bluetooth],
  ['blueman-device', `${bluetooth}M3 12h.01M21 12h.01`],
  ['brightness-systray', sun],
  ['preferences-system-network org.xfce.panel.netload xfce4-netload-plugin', wired],
  ['printer', 'M7 9V3h10v6M7 17H3V9h18v8h-4M7 14h10v7H7Z'],
  ['system-keyboard-qt', 'M4 4h16v16H4ZM8.500 16l3.500-8 3.500 8M10 13.500h4'],
  ['onboard', 'M2 4h20v11H2ZM6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 11h8M9 18.500l3 3 3-3'],
  ['gufw', shield],
  ['lightdm-gtk-greeter-settings', 'M14 4h5v16h-5M10 8l4 4-4 4M14 12H4'],
  ['menulibre xfce4-menueditor menu-editor', 'M4 6h16M4 12h8M4 18h5M13 20l.500-3.500L19 11l3 3-5.500 5.500Z'],
  ['mugshot system-users preferences-desktop-user', people],
  ['mx-tools', 'M15.500 4a5 5 0 0 0-6 6.500L4 16a2.500 2.500 0 0 0 4 4l5.500-5.500a5 5 0 0 0 6.500-6L17 11l-3-1-1-3Z'],
  ['mx-qsi org.xfce.about', info],
  ['mx-tweak', 'M6 4v7M6 15v5M4 15h4M12 4v3M12 11v9M10 7h4M18 4v9M18 17v3M16 17h4'],
  ['onecoat', coat],
  ['mx-theme-colors kvantum', 'M21 3l-9 9M11.500 12.500a3.500 3.500 0 0 0-5.500 3c0 2-1 3.500-3 4 4 2 10 1 10-4a3.500 3.500 0 0 0-1.500-3Z'],
  ['papirus-folder-colors', `${folder}M12 10c1.800 2 2.500 3 2.500 4a2.500 2.500 0 0 1-5 0c0-1 .700-2 2.500-4Z`],
  ['org.xfce.appfinder xfce4-appfinder org.xfce.catfish', lens],
  ['org.xfce.webbrowser web-browser internet-web-browser', globe],
  ['org.xfce.mailreader', mail],
  ['org.xfce.screenshooter', 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],
  ['org.xfce.taskmanager utilities-system-monitor', pulse],
  ['org.xfce.notes org.xfce.panel.notes xfce4-notes-plugin', 'M5 4h14v10l-6 6H5ZM13 20v-6h6M8 8h8M8 12h4'],
  ['org.xfce.genmon org.xfce.panel.systemload', chart],
  ['org.xfce.panel.applicationsmenu org.xfce.panel.whiskermenu xfce4-whiskermenu', 'M4 6h16M4 12h16M4 18h16'],
  ['org.xfce.panel.clock time-admin xfce4-timer-plugin xfce-schedule', clock],
  ['org.xfce.panel.launcher', 'M5 4h14v16H5ZM10 9l5 3-5 3Z'],
  ['org.xfce.panel.separator', 'M12 4v16M5 9v6M19 9v6'],
  ['org.xfce.panel.showdesktop show-desktop', `${screen}M9 10h6`],
  ['org.xfce.panel.systray', `${pane}M3 15h18M14 18h.01M17 18h.01`],
  ['org.xfce.panel.tasklist', `${pane}M3 15h18M6 18h4M12 18h4`],
  ['org.xfce.panel.windowmenu', 'M4 4h11v11H4ZM9 15v5h11V9h-5'],
  ['org.xfce.panel.weather', 'M7 19a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500-1A4.500 4.500 0 0 1 17 19Z'],
  ['xfce4-fsguard-plugin', disk],
  ['xfce-sensors', 'M12 3a2.500 2.500 0 0 0-2.500 2.500v8a4.500 4.500 0 1 0 5 0v-8A2.500 2.500 0 0 0 12 3ZM12 9v8'],
  ['preferences-desktop-locale', globe],
  ['system-software-install', 'M4 8l8-4 8 4v8l-8 4-8-4ZM4 8l8 4 8-4M12 12v8'],
  ['yad', `${pane}M7 9h10M14 15h3`],
];

/** Signs in message windows look like the rest, except errors and warnings. */
const messages: [names: string, path: string, tone: 'tile' | 'error' | 'warning'][] = [
  ['dialog-error gtk-dialog-error', failure, 'error'],
  ['dialog-warning gtk-dialog-warning', warning, 'warning'],
  ['dialog-information gtk-dialog-info', info, 'tile'],
  ['dialog-question gtk-dialog-question', question, 'tile'],
  ['dialog-password', 'M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM11 12l9-9M16 7l3 3M8 15h.01', 'tile'],
];

function draw(glyph: Glyph, color: string, accent = color): string {
  const stroke = `fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  return (
    (glyph.dim ? `<path d="${glyph.dim}" ${stroke} opacity="${t.disabled}"/>` : '') +
    (glyph.path ? `<path d="${glyph.path}" ${stroke}/>` : '') +
    (glyph.solid ? `<path d="${glyph.solid}" fill="${color}"/>` : '') +
    (glyph.accent ? `<path d="${glyph.accent}" fill="${accent}"/>` : '')
  );
}

const svg = (size: number, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>\n`;

const emblem = (path: string, color: string, size: number, x: number, y: number): string =>
  path && `<g transform="translate(${x} ${y}) scale(${size / 24})">${draw({ path }, color)}</g>`;

function folderIcon(look: { bg: string; mark: string; tab: string }, path: string): string {
  return svg(48, `<path d="M4 12a4 4 0 0 1 4-4h9a4 4 0 0 1 3 1.400L22.500 12H40a4 4 0 0 1 4 4v8H4Z" fill="${look.tab}"/><rect x="4" y="15" width="40" height="26" rx="4" fill="${look.bg}"/>${emblem(path, look.mark, 16, 16, 20)}`);
}

/** As large as Papirus application icons. */
function tileIcon(look: { bg: string; mark: string }, path: string): string {
  return svg(48, `<rect x="4" y="4" width="40" height="40" rx="11" fill="${look.bg}"/>${emblem(path, look.mark, 24, 12, 12)}`);
}

const symbolicSizes = [
  { size: 16, min: 8, max: 19 },
  { size: 24, min: 20, max: 30 },
  { size: 48, min: 31, max: 512 },
];

const filledLens = 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM11 6a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM15.800 17.200l1.400-1.400 4.300 4.300-1.400 1.400Z';

/** A page with a turned corner. */
function pageIcon(look: { bg: string; mark: string; corner: string }, path: string): string {
  return svg(48, `<path d="M9 8a4 4 0 0 1 4-4h16l10 10v26a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4Z" fill="${look.bg}"/><path d="M29 4l10 10h-7a3 3 0 0 1-3-3Z" fill="${look.corner}"/>${emblem(path, look.mark, 20, 14, 19)}`);
}

/** What tools/fill-icons.py needs to bring icons of other themes into this look. */
function fillRules(styled: (drawing: string) => string, looks: ReturnType<typeof iconLooks>): string {
  const { tile, outline, logo } = looks;
  const channel = (hex: string, i: number): number => parseInt(hex.slice(i * 2 + 1, i * 2 + 3), 16) / 255;
  const gray = '.3 .59 .11 0 0 ';
  /** Turns a logo into tones between the colour of its details and that of the mark. */
  const filter = (detail: string, mark: string): string => {
    const levels = ['R', 'G', 'B'].map((letter, i) => `<feFunc${letter} type="table" tableValues="${logo.share.map((n) => (channel(detail, i) * (1 - n) + channel(mark, i) * n).toFixed(3)).join(' ')}"/>`).join('');
    return `<filter id="m3-one-colour" color-interpolation-filters="sRGB"><feColorMatrix values="${gray.repeat(3)}0 0 0 1 0"/><feComponentTransfer>${levels}</feComponentTransfer></filter>`;
  };
  const small = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="9 9 30 30">${filter(logo.detail, logo.text)}<g filter="url(#m3-one-colour)">%s</g></svg>\n`;
  // Outlines of programs from arcticons.json: a 48 px grid with finer details, so the line is a little thinner than ours.
  const line = styled(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 48 48"><g fill="none" stroke="${outline}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">%s</g></svg>\n`);
  const outlines = Object.fromEntries(programOutlines.flatMap(([names, path]) => list(names).map((name) => [name, styled(svg(24, draw({ path }, outline)))])));
  const onTile = (body: string): string => styled(svg(48, `<rect x="4" y="4" width="40" height="40" rx="11" fill="${tile.bg}"/>${body}`));
  // Large logos in one colour (apply.sh --logos mono): the outline at the size of our own marks, or the logo in tones of the mark.
  const mono = {
    line: onTile(`<g transform="translate(12 12) scale(.5)" fill="none" stroke="${tile.mark}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">%s</g>`),
    outlines: Object.fromEntries(programOutlines.flatMap(([names, path]) => list(names).map((name) => [name, styled(tileIcon(tile, path))]))),
    logo: onTile(`${filter(tile.bg, tile.mark)}<g filter="url(#m3-one-colour)" transform="translate(4.8 4.8) scale(.8)">%s</g>`),
  };
  return JSON.stringify({ tile: onTile('%s'), small, line, outlines, mono, documents: documentRules }, null, 1);
}

export const iconStyles = ['rounded', 'sharp'] as const;
export type IconStyle = (typeof iconStyles)[number];

/** Turns quarter circles that only round a corner into that corner. */
function squareCorners(path: string): string {
  return path.replace(/a([\d.]+)[ ,]\1[ ,]0[ ,]0[ ,]([01])[ ,]?(-?[\d.]+?)[ ,]?(-[\d.]+|(?<=[ ,])[\d.]+)(?=[^\d.]|$)/g, (arc, radius: string, sweep: string, dx: string, dy: string) => {
    const [r, x, y] = [Number(radius), Number(dx), Number(dy)];
    if (r > 4 || Math.abs(x) !== r || Math.abs(y) !== r) return arc;
    // Clockwise arcs start along the axis that the signs tell, the others along the opposite one.
    return x * y > 0 === (sweep === '1') ? `h${x}v${y}` : `v${y}h${x}`;
  });
}

/** The Sharp style of Material Symbols: square ends of lines and square corners. */
const sharpen = (drawing: string): string =>
  drawing
    .replaceAll('stroke-linecap="round" stroke-linejoin="round"', 'stroke-linecap="square" stroke-linejoin="miter"')
    .replace(/ rx="\d+"/g, '')
    .replace(/ d="([^"]*)"/g, (_, path: string) => ` d="${squareCorners(path)}"`);

/** Icon theme that draws places, files, devices, programs, panel and action icons. */
export function iconFiles(theme: Theme, style: IconStyle = 'rounded'): Files {
  const styled = style === 'sharp' ? sharpen : (drawing: string) => drawing;
  const looks = iconLooks(theme);
  const files: Files = {};
  const claim = (path: string, data: string | Uint8Array): void => {
    if (path in files) throw new Error(`icon ${path} is described twice`);
    files[path] = typeof data === 'string' ? styled(data) : data;
  };
  // GTK recolours only the fill of symbolic SVG files, which breaks outlines.
  // Pre-rendered .symbolic.png files are recoloured by their alpha channel.
  const rendered = new Map<string, Uint8Array>();
  const symbolic = (names: string[], glyph: Glyph): void => {
    // The application finder draws this one without recolouring, so it is a filled SVG in the text colour.
    if (glyph.path === lens) {
      for (const { size } of symbolicSizes) for (const name of names) claim(`symbolic/${size}/${name}-symbolic.svg`, svg(24, `<path d="${filledLens}" fill="${looks.outline}"/>`));
      return;
    }
    for (const { size } of symbolicSizes) {
      const drawing = styled(draw(glyph, '#000000'));
      const data = rendered.get(drawing + size) ?? png(24, 24, drawing, size / 24);
      rendered.set(drawing + size, data);
      for (const name of names) claim(`symbolic/${size}/${name}-symbolic.symbolic.png`, data);
    }
  };

  /** Outline for small sizes, drawing for large ones. */
  const pair = (context: 'places' | 'apps' | 'mimetypes', names: string, path: string, large: string, color = looks.outline): void => {
    const outline = svg(24, draw({ path }, color));
    for (const name of list(names)) {
      claim(`small/${context}/${name}.svg`, outline);
      claim(`scalable/${context}/${name}.svg`, large);
    }
    symbolic(list(names), { path });
  };
  // Drawings by name, so that one can repeat another.
  const known = new Map<string, Glyph>();
  const remember = (names: string, glyph: Glyph): void => list(names).forEach((name) => known.has(name) || known.set(name, glyph));
  const statuses = statusIcons();
  for (const [names, path] of folders) remember(names, { path });
  for (const rows of [subjects, actionIcons, messages]) for (const [names, path] of rows) remember(names, { path });
  for (const [names, glyph] of statuses) remember(names, glyph);
  const resolve = (drawing: Drawing): Glyph => {
    if (typeof drawing === 'object') {
      const base = resolve(Object.values(drawing)[0] as string).path!;
      if ('off' in drawing) return { path: slash, dim: base };
      return 'busy' in drawing ? { dim: base, path: 'M6 12h.01M12 12h.01M18 12h.01' } : { path: base, solid: dot };
    }
    if (!drawing.startsWith('@')) return { path: drawing };
    const glyph = known.get(drawing.slice(1));
    if (!glyph) throw new Error(`no drawing ${drawing}`);
    return glyph;
  };
  // Later rows may repeat drawings of any other list, so names are collected before drawing.
  const extras = [extraSubjects, documents, extraFlat, moreFlat, symbolicOnly];
  for (const rows of extras) for (const [names, drawing] of rows) if (typeof drawing === 'string' && drawing[0] !== '@') remember(names, { path: drawing });
  for (const rows of extras) for (const [names, drawing] of rows) remember(names, resolve(drawing));

  for (const [names, drawing] of extraSubjects) pair('apps', names, resolve(drawing).path!, tileIcon(looks.tile, resolve(drawing).path!));
  for (const [names, drawing] of documents) pair('mimetypes', names, resolve(drawing).path!, pageIcon(looks.page, resolve(drawing).path!));
  for (const [names, drawing] of symbolicOnly) symbolic(list(names), resolve(drawing));
  for (const [names, small, path] of folders) pair('places', names, small, folderIcon(looks.folder, path));
  for (const [names, path] of subjects) pair('apps', names, path, tileIcon(looks.tile, path));
  for (const [names, path, tone] of messages) {
    const look = looks[tone];
    pair('apps', names, path, tileIcon(look, path), 'outline' in look ? look.outline : looks.outline);
  }

  const flat: [string, string, Glyph][] = [
    ...statuses.map(([names, glyph]): [string, string, Glyph] => ['status', names, glyph]),
    ...actionIcons.map(([names, path]): [string, string, Glyph] => ['actions', names, { path }]),
    ...[...extraFlat, ...moreFlat].map(([names, drawing]): [string, string, Glyph] => ['status', names, resolve(drawing)]),
  ];
  for (const [context, names, glyph] of flat) {
    const data = svg(24, draw(glyph, looks.outline, looks.badge));
    for (const name of list(names)) claim(`scalable/${context}/${name}.svg`, data);
    symbolic(list(names), glyph);
  }

  // One name, two meanings: in the panel and Whisker Menu this button opens the window with all ways to leave,
  // and inside that window, where icons are large, it only logs out next to a separate power button.
  claim('small/apps/xfsm-logout.svg', svg(24, draw({ path: power }, looks.outline)));
  claim('scalable/apps/xfsm-logout.svg', svg(24, draw({ path: leave }, looks.outline)));
  symbolic(['xfsm-logout'], { path: power });

  const papirus = theme.mode === 'dark' ? 'Papirus-Dark' : 'Papirus-Light';
  const dirs = [
    // GTK 3 prefers a folder whose Size is not below the requested one, so Size equals MaxSize.
    { path: 'small/places', size: 24, min: 8, max: 24, context: 'Places' },
    { path: 'small/apps', size: 24, min: 8, max: 24, context: 'Applications' },
    { path: 'scalable/apps', size: 48, min: 25, max: 512, context: 'Applications' },
    { path: 'scalable/places', size: 48, min: 25, max: 512, context: 'Places' },
    { path: 'small/mimetypes', size: 24, min: 8, max: 24, context: 'MimeTypes' },
    { path: 'scalable/mimetypes', size: 48, min: 25, max: 512, context: 'MimeTypes' },
    { path: 'scalable/status', size: 24, min: 8, max: 512, context: 'Status' },
    { path: 'scalable/actions', size: 24, min: 8, max: 512, context: 'Actions' },
    ...symbolicSizes.map(({ size, min, max }) => ({ path: `symbolic/${size}`, size, min, max, context: 'Actions' })),
  ];
  files['index.theme'] = `[Icon Theme]
Name=${theme.name}-Icons${style === 'sharp' ? '-Sharp' : ''}
Comment=Material 3, ${theme.seed}, ${theme.mode}, ${theme.variant}
Inherits=${papirus},Papirus,hicolor
Directories=${dirs.map((d) => d.path).join(',')}
${dirs.map((d) => `\n[${d.path}]\nSize=${d.size}\nMinSize=${d.min}\nMaxSize=${d.max}\nType=Scalable\nContext=${d.context}\n`).join('')}`;
  files['fill.json'] = fillRules(styled, looks);
  return files;
}
