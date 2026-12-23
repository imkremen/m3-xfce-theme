type IconFn = (name: string, cls?: string) => string;
interface Component { name: string; group: string; height: number; html: string; text: string }

const state = (title: string, body: string): string => `<div class="m3-state">${body}<span class="m3-caption">${title}</span></div>`;
const row = (...items: string[]): string => `<div class="m3-row">${items.join('')}</div>`;

export function components(icon: IconFn): Component[] {
  const button = (kind: string, text: string, extra = ''): string => `<button class="m3-button ${kind}" ${extra}>${text}</button>`;
  const states = (kind: string, text: string): string =>
    row(
      state('Normal', button(kind, text)),
      state('Hover', button(`${kind} is-hover`, text)),
      state('Pressed', button(`${kind} is-pressed`, text)),
      state('Focus', button(`${kind} is-focus`, text)),
      state('Disabled', button(kind, text, 'disabled')),
    );
  const iconButton = (name: string, label: string, cls = '', extra = ''): string =>
    `<button class="m3-icon-button ${cls}" aria-label="${label}" title="${label}" ${extra}>${icon(name)}</button>`;
  const choice = (type: string, text: string, extra = ''): string => `<label class="m3-choice"><input type="${type}" ${extra}>${text}</label>`;
  const item = (name: string, text: string, cls = '', end = ''): string => `<div class="m3-menu-item ${cls}">${icon(name)}<span>${text}</span>${end}</div>`;
  const listRow = (name: string, text: string, end = '', extra = ''): string => `<div class="m3-list-row" ${extra}>${icon(name)}<span>${text}</span>${end}</div>`;
  const controls = iconButton('window-minimize', 'Minimise') + iconButton('window-maximize', 'Maximise') + iconButton('window-close', 'Close', 'close');
  const accel = (text: string): string => `<small class="m3-caption">${text}</small>`;

  return [
    {
      name: 'Button', group: 'Actions', height: 304,
      html: `<div class="m3-stack">${states('primary', 'Save')}${states('', 'Cancel')}${states('outlined', 'Browse')}${states('flat', 'Details')}${states('danger', 'Delete')}</div>`,
      text: `A button with text for an action in a window, dialog or toolbar.

- \`primary\`: one main action per window. No class: a normal action. \`outlined\`: a secondary action next to a field. \`flat\`: an action in text or a list. \`danger\`: an action that cannot be undone.
- Give a short verb as text and, if needed, a 16 px icon on the left (\`with-icon\`).
- Do not put two \`primary\` buttons side by side. Name a dangerous action with a word, not only with a colour.
- In GTK: \`button\`, \`suggested-action\`, \`destructive-action\`, \`flat\`.`,
    },
    {
      name: 'IconButton', group: 'Actions', height: 80,
      html: row(
        state('Normal', iconButton('view-refresh', 'Refresh')), state('Hover', iconButton('view-refresh', 'Refresh', 'is-hover')),
        state('Pressed', iconButton('view-refresh', 'Refresh', 'is-pressed')), state('Focus', iconButton('view-refresh', 'Refresh', 'is-focus')),
        state('On', iconButton('view-grid', 'Grid', '', 'aria-pressed="true"')), state('Disabled', iconButton('go-next', 'Forward', '', 'disabled')),
      ),
      text: `A 24×24 px button with only an icon: title bar, toolbar, XFCE panel.

- Give a 16 px icon and the name of the action: it becomes the tooltip and the name for a screen reader.
- A switched-on toggle has \`aria-pressed="true"\` and the background \`secondary-container\`.
- If the action is hard to recognise by an icon, take a \`Button\` with text.`,
    },
    {
      name: 'ButtonGroup', group: 'Actions', height: 64,
      html: `<div class="m3-group">${button('outlined', 'List', 'aria-pressed="true"')}${button('outlined', 'Grid')}${button('outlined', 'Columns')}</div>`,
      text: `Linked buttons for choosing one of a few similar options, or for the path in the file dialog.

- Give two to five \`outlined\` buttons; the selected one has \`aria-pressed="true"\`.
- For actions of different kinds use separate buttons. In GTK: the class \`linked\`.`,
    },
    {
      name: 'TextField', group: 'Input', height: 150,
      html: `<div class="m3-stack">${row(
        state('Empty', '<input class="m3-field" placeholder="Folder name" aria-label="Folder name">'),
        state('Hover', '<input class="m3-field is-hover" value="Documents" aria-label="Folder name">'),
        state('Focus', '<input class="m3-field is-focus" value="Documents" aria-label="Folder name">'),
      )}${row(
        state('Error: this folder already exists', '<input class="m3-field" value="Music" aria-invalid="true" aria-label="Folder name">'),
        state('Disabled', '<input class="m3-field" value="Music" disabled aria-label="Folder name">'),
        state('Number', `<div class="m3-field m3-spin"><span>24</span>${iconButton('list-remove', 'Less')}${iconButton('list-add', 'More')}</div>`),
      )}</div>`,
      text: `A field for one line of text or a number, without a border, on the background \`surface-container-highest\`.

- Give a visible label next to it: the hint inside the field does not replace it.
- Focus is drawn inside with a \`primary\` line, an error with an \`error\` line together with an explanation.
- For a number with a step take \`m3-spin\`. In GTK: \`entry\`, \`spinbutton\`.`,
    },
    {
      name: 'ComboBox', group: 'Input', height: 80,
      html: row(...[['Normal', ''], ['Hover', 'is-hover'], ['Focus', 'is-focus']].map(([title, cls]) => state(title!, button(`outlined m3-combo ${cls}`, `<span>English</span>${icon('pan-down')}`)))),
      text: `An outlined button that opens a list of options.

- Give the current value and the options; the list opens as a \`Menu\`.
- For two or three options it is easier to use \`CheckRadio\` or \`ButtonGroup\`. In GTK: \`combobox\`.`,
    },
    {
      name: 'CheckRadio', group: 'Input', height: 104,
      html: `<div class="m3-stack">${row(choice('checkbox', 'Off'), choice('checkbox', 'On', 'checked'), choice('checkbox', 'Mixed', 'class="mixed" aria-checked="mixed"'), choice('checkbox', 'Hover', 'class="is-hover"'), choice('checkbox', 'Unavailable', 'checked disabled'))}${row(choice('radio', 'Dark', 'name="a" checked'), choice('radio', 'Light', 'name="a"'), choice('radio', 'Unavailable', 'name="b" disabled'))}</div>`,
      text: `A check box for independent settings, a radio button for choosing one option.

- Give a label: a click on it changes the state too.
- Show the mixed state only for a group where not everything is selected.
- The change works after "Apply". If it works at once, take a \`Switch\`.`,
    },
    {
      name: 'Switch', group: 'Input', height: 80,
      html: row(...([['Off', ''], ['Hover', 'class="m3-switch is-hover"'], ['On', 'checked'], ['Focus', 'checked class="m3-switch is-focus"'], ['Unavailable', 'checked disabled']] as const).map(([title, extra]) =>
        state(title, `<input type="checkbox" role="switch" aria-label="${title}" ${extra.includes('class=') ? '' : 'class="m3-switch"'} ${extra}>`))),
      text: `A 44×24 px switch for a setting that works at once.

- Give a label on the left that names the setting, not the state: "Night light".
- Do not put a switch in a form with a "Save" button.`,
    },
    {
      name: 'Slider', group: 'Input', height: 136,
      html: row(...[['Normal', ''], ['Hover', 'is-hover'], ['Pressed', 'is-pressed']].map(([title, cls]) => state(title!, `<div class="m3-slider ${cls}" style="--value:.6" role="slider" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60"><i></i></div>`))),
      text: `A slider for an approximate value: volume, brightness.

- Give the limits, the current value and a name.
- If an exact number is needed, add a \`TextField\` for numbers next to it. In GTK: \`scale\`.`,
    },
    {
      name: 'Progress', group: 'Feedback', height: 80,
      html: row(state('Copying, 45%', '<div class="m3-progress" style="--value:.45" role="progressbar" aria-label="Copying" aria-valuenow="45"><i></i></div>'), state('Little space, 8%', '<div class="m3-progress low" style="--value:.08" role="meter" aria-label="Free space" aria-valuenow="8"><i></i></div>')),
      text: `A bar of progress or level, 4 px thick.

- Give a share from 0 to 1 and a label with the number: the bar alone does not tell the exact value.
- \`low\` (the colour \`error\`) only for a critically low level, together with a word.`,
    },
    {
      name: 'InfoBar', group: 'Feedback', height: 248,
      html: `<div class="m3-stack" style="justify-items:stretch"><div class="m3-infobar"><span>To refresh the tray icons, log in again.</span></div><div class="m3-infobar warning"><span>2 GB are left on the disk.</span></div><div class="m3-infobar error"><span>The file was not saved: the disk is full.</span></div><div class="m3-notification">${icon('document-save', 'large')}<div><b>Screenshot saved</b><div class="m3-caption">Pictures/screenshot-1.png</div></div></div></div>`,
      text: `A message bar in a window and a notification on the desktop.

- A normal bar (\`secondary-container\`) explains a state, \`warning\` warns, \`error\` reports an error. They take the full width of the window above the content.
- A notification (\`m3-notification\`) is for events outside the window: give an icon, a title and one line of text.
- Write what happened and what to do next.`,
    },
    {
      name: 'Tooltip', group: 'Feedback', height: 60,
      html: '<span class="m3-tooltip" role="tooltip">Volume: 60%</span>',
      text: `A tooltip with the name of an element or its state, in the inverse colours \`on-surface\` and \`surface\`.

- Required for every \`IconButton\` and every tray icon.
- One short line. Do not hide anything important only in a tooltip.`,
    },
    {
      name: 'Dialog', group: 'Feedback', height: 196,
      html: `<div style="padding:8px 20px 28px"><div class="m3-window m3-dialog" role="dialog" aria-label="Delete the folder?"><div class="m3-titlebar"><span>Delete the folder?</span>${iconButton('window-close', 'Close', 'close')}</div><div>The folder "Old pictures" and the 14 files in it will be gone forever.</div><div class="actions">${button('', 'Cancel')}${button('danger', 'Delete')}</div></div></div>`,
      text: `A window for a decision without which one cannot go on, on \`surface-container-high\`.

- Give a question as the title, the consequence in one sentence and one or two actions on the right.
- The action on the right confirms, "Cancel" is on its left. An action that cannot be undone has the class \`danger\`.
- Report what has already happened with an \`InfoBar\`.`,
    },
    {
      name: 'Tabs', group: 'Navigation', height: 64,
      html: '<div class="m3-tabs" role="tablist"><button class="m3-tab" role="tab" aria-selected="true">Style</button><button class="m3-tab is-hover" role="tab" aria-selected="false">Icons</button><button class="m3-tab is-focus" role="tab" aria-selected="false">Fonts</button><button class="m3-tab" role="tab" aria-selected="false">Settings</button></div>',
      text: `Tabs switch between sections of one window.

- Give two to six names; the selected one has \`aria-selected="true"\` and the background \`secondary-container\`.
- The focus line lies inside, because the edge of the bar would cut it. In GTK: \`notebook\`.`,
    },
    {
      name: 'Menu', group: 'Navigation', height: 268,
      html: `<div class="m3-stack"><div class="m3-menubar"><span class="is-hover">File</span><span>Edit</span><span>View</span><span>Help</span></div><div class="m3-menu" role="menu">${item('folder-new', 'New folder…', 'is-hover', accel('Ctrl+Shift+N'))}${item('document-open', 'Open', '', accel('Ctrl+O'))}${item('edit-copy', 'Copy', '', accel('Ctrl+C'))}${item('edit-paste', 'Paste', 'is-disabled', accel('Ctrl+V'))}<hr>${item('edit-delete', 'Move to trash', '', accel('Del'))}${item('view-list', 'Arrange', '', icon('pan-end'))}</div></div>`,
      text: `A context menu, a drop-down list and the menu bar of a window.

- Give items with a 16 px icon, a name and a keyboard shortcut. Three dots mean that a dialog will open.
- Leave an unavailable item in place, disabled. Separate groups with a line of \`outline-variant\`.
- The background of the menu window is transparent: otherwise square corners show behind the radius \`radius-menu\`.`,
    },
    {
      name: 'List', group: 'Navigation', height: 172,
      html: `<div style="display:grid;grid-template-columns:168px 1fr 14px;gap:8px"><div class="m3-list sidebar">${listRow('user-home', 'Home', '', 'aria-selected="true"')}${listRow('user-desktop', 'Desktop')}${listRow('folder-download', 'Downloads')}${listRow('folder-music', 'Music')}${listRow('user-trash', 'Trash')}</div><div class="m3-list"><div class="m3-list-head"><span>Name</span><span>Changed</span></div>${listRow('folder-documents', 'Documents', accel('Yesterday'))}${listRow('folder-pictures', 'Pictures', '<small>00:28</small>', 'aria-selected="true"')}<div class="m3-list-row is-hover">${icon('folder-videos')}<span>Videos</span>${accel('00:06')}</div></div><div class="m3-scrollbar"><i></i></div></div>`,
      text: `Rows of a list, table and sidebar, 24 px high, together with a scroll bar (8 px visible, 14 px of area for the mouse).

- Give a 16 px icon, a name and, if needed, a caption on the right.
- The selected row has \`aria-selected="true"\`; the caption in it inherits \`on-secondary-container\`.
- The content lies on \`surface-container-lowest\`, the sidebar (\`sidebar\`) on \`surface-container-low\`.`,
    },
    {
      name: 'WindowFrame', group: 'Desktop', height: 180,
      html: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;padding:8px 12px 32px"><div class="m3-window"><div class="m3-titlebar"><span>Home</span>${controls}</div><div style="padding:12px;height:72px">Active window</div></div><div class="m3-window inactive"><div class="m3-titlebar"><span>Terminal</span>${controls}</div><div style="padding:12px;height:72px">Inactive window</div></div></div>`,
      text: `The window frame: title bar 32 px, buttons 24×24 px, radius 16 px at all corners.

- Give the title of the window; the buttons come in the order "Minimise", "Maximise", "Close".
- The active window has a \`surface-container\` title bar, an inactive one \`surface\` with the text \`on-surface-variant\`.
- There is no outline, \`shadow-window\` separates the window from the background. A maximised window is rectangular and has no shadow.
- Four smooth corners need the compositor picom. Without it only the top ones are rounded.`,
    },
    {
      name: 'Panel', group: 'Desktop', height: 64,
      html: `<div class="m3-panel">${iconButton('applications-other', 'Application menu', 'accent')}<span class="m3-task active">${icon('user-home')}Home</span><span class="m3-task">${icon('view-list')}Terminal</span><span class="space"></span>${iconButton('audio-volume-high', 'Volume')}${iconButton('network-wired', 'Network')}<span>00:28</span></div>`,
      text: `The XFCE panel, 32 px: application menu, open windows, tray, clock.

- The menu button is the only one on the panel with an icon in \`primary\`. It has no background until it is hovered or the menu is open.
- Under the active window there is a mark of 12×2 px in \`primary\`, under the others 6×2 px in \`on-surface-variant\`.
- The panel is rectangular and has no border: plugins are separate windows, and a border would appear around each.
- On a vertical panel the mark stands at the left edge of the button.`,
    },
    {
      name: 'WhiskerMenu', group: 'Desktop', height: 280,
      html: `<div style="padding:4px 16px 28px"><div class="m3-launcher"><label class="m3-field search">${icon('edit-find')}<span class="m3-caption">Search programs</span></label><div class="body"><div class="m3-list">${listRow('user-home', 'Files', '', 'aria-selected="true"')}${listRow('view-list', 'Terminal')}${listRow('preferences-system', 'Settings')}${listRow('edit-find', 'Search files')}</div><div class="m3-list">${listRow('applications-office', 'Office')}${listRow('applications-graphics', 'Graphics', '', 'aria-selected="true"')}${listRow('applications-internet', 'Internet')}${listRow('applications-system', 'System')}</div></div><div class="m3-row" style="justify-content:flex-end;gap:4px;margin-top:8px">${iconButton('system-lock-screen', 'Lock')}${iconButton('system-switch-user', 'Switch user')}${iconButton('system-log-out', 'Log out')}</div></div></div>`,
      text: `The application menu: search, list of programs, categories, session actions.

- The search field is 32 px high and has fully rounded ends.
- Give programs and categories as \`List\` rows, session actions as \`IconButton\` with tooltips.
- The window is opaque: picom makes the 16 px corners, without it the menu is rectangular.`,
    },
  ];
}

export const cover = `<!-- @dsCard height=288 -->
<style>
body{padding:0;background:var(--surface)}
.cover{position:relative;width:960px;height:288px;overflow:hidden;background:var(--surface)}
.cover svg{position:absolute;inset:0}
.words{position:absolute;left:32px;bottom:32px;width:440px}
.name{margin:0;font:500 96px/.95 var(--font-sans);letter-spacing:-.02em;color:var(--on-surface)}
.line{margin:16px 0 0;font:400 13px/1.2 var(--font-sans);color:var(--on-surface-variant)}
.w{rx:var(--radius-window)}
.a{fill:var(--primary)}.b{fill:var(--primary-container)}.c{fill:var(--tertiary-container)}.d{fill:var(--secondary-container)}
.on{fill:var(--on-primary)}.run{fill:var(--on-primary-container)}
</style>
<div class="cover">
<!--
blocks: primary 224x240, primary-container 224x144, tertiary-container 96x112, secondary-container 112x112
arrangement: tiled windows bleeding off the top, right and bottom edges, split by one 16px gutter
pattern: pills, one long and the rest short, because the panel marks the active window with 12x2 and the others with 6x2
scales: gutter and corners radius-window (16), pill pitch bar-height (32)
-->
<svg viewBox="0 0 960 288" width="960" height="288" aria-hidden="true">
<rect class="a w" x="496" y="-16" width="224" height="256"/>
<rect class="b w" x="736" y="-16" width="240" height="160"/>
<rect class="c w" x="736" y="160" width="96" height="144"/>
<rect class="d w" x="848" y="160" width="128" height="144"/>
<g class="on">${[0, 1, 2, 3, 4].map((y) => [0, 1, 2, 3].map((x) => (y === 2 && x === 1 ? '<rect x="576" y="104" width="72" height="8" rx="4"/>' : y === 2 && x === 2 ? '' : `<rect x="${528 + x * 48}" y="${40 + y * 32}" width="24" height="8" rx="4"/>`)).join('')).join('')}</g>
</svg>
<div class="words"><h1 class="name">M3 XFCE</h1><p class="line">Material 3 for the classic desktop from one colour.</p></div>
</div>
`;
