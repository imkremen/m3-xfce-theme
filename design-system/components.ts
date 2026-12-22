type IconFn = (name: string, cls?: string) => string;
interface Component { name: string; group: string; height: number; html: string; text: string }

const state = (title: string, body: string): string => `<div class="m3-state">${body}<span class="m3-caption">${title}</span></div>`;
const row = (...items: string[]): string => `<div class="m3-row">${items.join('')}</div>`;

export function components(icon: IconFn): Component[] {
  const button = (kind: string, text: string, extra = ''): string => `<button class="m3-button ${kind}" ${extra}>${text}</button>`;
  const states = (kind: string, text: string): string =>
    row(
      state('Звичайна', button(kind, text)),
      state('Наведення', button(`${kind} is-hover`, text)),
      state('Натискання', button(`${kind} is-pressed`, text)),
      state('Фокус', button(`${kind} is-focus`, text)),
      state('Вимкнена', button(kind, text, 'disabled')),
    );
  const iconButton = (name: string, label: string, cls = '', extra = ''): string =>
    `<button class="m3-icon-button ${cls}" aria-label="${label}" title="${label}" ${extra}>${icon(name)}</button>`;
  const choice = (type: string, text: string, extra = ''): string => `<label class="m3-choice"><input type="${type}" ${extra}>${text}</label>`;
  const item = (name: string, text: string, cls = '', end = ''): string => `<div class="m3-menu-item ${cls}">${icon(name)}<span>${text}</span>${end}</div>`;
  const listRow = (name: string, text: string, end = '', extra = ''): string => `<div class="m3-list-row" ${extra}>${icon(name)}<span>${text}</span>${end}</div>`;
  const controls = iconButton('window-minimize', 'Згорнути') + iconButton('window-maximize', 'Розгорнути') + iconButton('window-close', 'Закрити', 'close');
  const accel = (text: string): string => `<small class="m3-caption">${text}</small>`;

  return [
    {
      name: 'Button', group: 'Дії', height: 304,
      html: `<div class="m3-stack">${states('primary', 'Зберегти')}${states('', 'Скасувати')}${states('outlined', 'Огляд')}${states('flat', 'Докладніше')}${states('danger', 'Видалити')}</div>`,
      text: `Кнопка з текстом для дії у вікні, діалозі чи панелі інструментів.

- \`primary\`: одна головна дія на вікно. Без класу: звичайна дія. \`outlined\`: другорядна поруч із полем. \`flat\`: дія в тексті чи списку. \`danger\`: незворотна дія.
- Передайте короткий текст-дієслово і, за потреби, значок 16 px ліворуч (\`with-icon\`).
- Не ставте дві \`primary\` поруч. Небезпечну дію називайте словом, а не лише кольором.
- У GTK: \`button\`, \`suggested-action\`, \`destructive-action\`, \`flat\`.`,
    },
    {
      name: 'IconButton', group: 'Дії', height: 80,
      html: row(
        state('Звичайна', iconButton('view-refresh', 'Оновити')), state('Наведення', iconButton('view-refresh', 'Оновити', 'is-hover')),
        state('Натискання', iconButton('view-refresh', 'Оновити', 'is-pressed')), state('Фокус', iconButton('view-refresh', 'Оновити', 'is-focus')),
        state('Увімкнена', iconButton('view-grid', 'Сітка', '', 'aria-pressed="true"')), state('Вимкнена', iconButton('go-next', 'Вперед', '', 'disabled')),
      ),
      text: `Кнопка 24×24 px лише зі значком: заголовок вікна, панель інструментів, панель XFCE.

- Передайте значок 16 px і назву дії: вона стає підказкою та назвою для читача екрана.
- Увімкнений перемикач має \`aria-pressed="true"\` і тло \`secondary-container\`.
- Якщо дію важко впізнати за значком, беріть \`Button\` з текстом.`,
    },
    {
      name: 'ButtonGroup', group: 'Дії', height: 64,
      html: `<div class="m3-group">${button('outlined', 'Список', 'aria-pressed="true"')}${button('outlined', 'Сітка')}${button('outlined', 'Стовпці')}</div>`,
      text: `Зчеплені кнопки для вибору одного з кількох подібних варіантів або для шляху в діалозі файлів.

- Передайте від двох до п'яти кнопок \`outlined\`; вибрана має \`aria-pressed="true"\`.
- Для різних за змістом дій ставте окремі кнопки. У GTK: клас \`linked\`.`,
    },
    {
      name: 'TextField', group: 'Введення', height: 150,
      html: `<div class="m3-stack">${row(
        state('Порожнє', '<input class="m3-field" placeholder="Назва теки" aria-label="Назва теки">'),
        state('Наведення', '<input class="m3-field is-hover" value="Документи" aria-label="Назва теки">'),
        state('Фокус', '<input class="m3-field is-focus" value="Документи" aria-label="Назва теки">'),
      )}${row(
        state('Помилка: така тека вже є', '<input class="m3-field" value="Музика" aria-invalid="true" aria-label="Назва теки">'),
        state('Вимкнене', '<input class="m3-field" value="Музика" disabled aria-label="Назва теки">'),
        state('Число', `<div class="m3-field m3-spin"><span>24</span>${iconButton('list-remove', 'Менше')}${iconButton('list-add', 'Більше')}</div>`),
      )}</div>`,
      text: `Поле для одного рядка тексту або числа, без рамки, з тлом \`surface-container-highest\`.

- Передайте видимий підпис поруч: текст-підказка в полі його не замінює.
- Фокус малюється всередині лінією \`primary\`, помилка лінією \`error\` разом із поясненням.
- Для числа з кроком беріть \`m3-spin\`. У GTK: \`entry\`, \`spinbutton\`.`,
    },
    {
      name: 'ComboBox', group: 'Введення', height: 80,
      html: row(...[['Звичайний', ''], ['Наведення', 'is-hover'], ['Фокус', 'is-focus']].map(([title, cls]) => state(title!, button(`outlined m3-combo ${cls}`, `<span>Українська</span>${icon('pan-down')}`)))),
      text: `Контурна кнопка, що відкриває список варіантів.

- Передайте поточне значення та варіанти; список відкривається як \`Menu\`.
- Для двох-трьох варіантів зручніші \`CheckRadio\` або \`ButtonGroup\`. У GTK: \`combobox\`.`,
    },
    {
      name: 'CheckRadio', group: 'Введення', height: 104,
      html: `<div class="m3-stack">${row(choice('checkbox', 'Вимкнено'), choice('checkbox', 'Увімкнено', 'checked'), choice('checkbox', 'Частково', 'class="mixed" aria-checked="mixed"'), choice('checkbox', 'Наведення', 'class="is-hover"'), choice('checkbox', 'Недоступно', 'checked disabled'))}${row(choice('radio', 'Темна', 'name="a" checked'), choice('radio', 'Світла', 'name="a"'), choice('radio', 'Недоступно', 'name="b" disabled'))}</div>`,
      text: `Прапорець для незалежних параметрів, перемикач-кружок для вибору одного варіанта.

- Передайте підпис: клацання по ньому теж змінює стан.
- Частковий стан показуйте лише для групи, де вибрано не все.
- Зміна діє після «Застосувати». Якщо відразу, беріть \`Switch\`.`,
    },
    {
      name: 'Switch', group: 'Введення', height: 80,
      html: row(...([['Вимкнено', ''], ['Наведення', 'class="m3-switch is-hover"'], ['Увімкнено', 'checked'], ['Фокус', 'checked class="m3-switch is-focus"'], ['Недоступно', 'checked disabled']] as const).map(([title, extra]) =>
        state(title, `<input type="checkbox" role="switch" aria-label="${title}" ${extra.includes('class=') ? '' : 'class="m3-switch"'} ${extra}>`))),
      text: `Тумблер 44×24 px для параметра, що діє відразу.

- Передайте підпис ліворуч, що називає параметр, а не стан: «Нічне світло».
- Не ставте тумблер у форму з кнопкою «Зберегти».`,
    },
    {
      name: 'Slider', group: 'Введення', height: 136,
      html: row(...[['Звичайний', ''], ['Наведення', 'is-hover'], ['Натискання', 'is-pressed']].map(([title, cls]) => state(title!, `<div class="m3-slider ${cls}" style="--value:.6" role="slider" aria-label="Гучність" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60"><i></i></div>`))),
      text: `Повзунок для приблизного значення: гучність, яскравість.

- Передайте межі, поточне значення й назву.
- Якщо потрібне точне число, додайте поруч \`TextField\` для чисел. У GTK: \`scale\`.`,
    },
    {
      name: 'Progress', group: 'Зворотний зв\'язок', height: 80,
      html: row(state('Копіювання, 45 %', '<div class="m3-progress" style="--value:.45" role="progressbar" aria-label="Копіювання" aria-valuenow="45"><i></i></div>'), state('Мало місця, 8 %', '<div class="m3-progress low" style="--value:.08" role="meter" aria-label="Вільне місце" aria-valuenow="8"><i></i></div>')),
      text: `Смуга виконання або рівня завтовшки 4 px.

- Передайте частку від 0 до 1 і підпис із числом: сама смуга точного значення не каже.
- \`low\` (колір \`error\`) лише для критично низького рівня, разом зі словом.`,
    },
    {
      name: 'InfoBar', group: 'Зворотний зв\'язок', height: 248,
      html: `<div class="m3-stack" style="justify-items:stretch"><div class="m3-infobar"><span>Щоб оновити значки в треї, увійдіть знову.</span></div><div class="m3-infobar warning"><span>На диску лишилося 2 ГБ.</span></div><div class="m3-infobar error"><span>Файл не збережено: на диску немає місця.</span></div><div class="m3-notification">${icon('document-save', 'large')}<div><b>Знімок збережено</b><div class="m3-caption">Картинки/знімок-1.png</div></div></div></div>`,
      text: `Смуга повідомлення у вікні та сповіщення на робочому столі.

- Звичайна смуга (\`secondary-container\`) пояснює стан, \`warning\` застерігає, \`error\` повідомляє про помилку. Вони лежать на всю ширину вікна над вмістом.
- Сповіщення (\`m3-notification\`) для подій поза вікном: передайте значок, заголовок і один рядок тексту.
- Напишіть, що сталося і що робити далі.`,
    },
    {
      name: 'Tooltip', group: 'Зворотний зв\'язок', height: 60,
      html: '<span class="m3-tooltip" role="tooltip">Гучність: 60 %</span>',
      text: `Підказка з назвою елемента або його станом, інверсні кольори \`on-surface\` і \`surface\`.

- Обов'язкова для кожної \`IconButton\` і значка в треї.
- Один короткий рядок. Важливого лише в підказці не ховайте.`,
    },
    {
      name: 'Dialog', group: 'Зворотний зв\'язок', height: 196,
      html: `<div style="padding:8px 20px 28px"><div class="m3-window m3-dialog" role="dialog" aria-label="Видалити теку?"><div class="m3-titlebar"><span>Видалити теку?</span>${iconButton('window-close', 'Закрити', 'close')}</div><div>Тека «Старі знімки» і 14 файлів у ній зникнуть назавжди.</div><div class="actions">${button('', 'Скасувати')}${button('danger', 'Видалити')}</div></div></div>`,
      text: `Вікно для рішення, без якого не можна продовжити, на \`surface-container-high\`.

- Передайте заголовок-запитання, наслідок одним реченням і одну-дві дії праворуч.
- Дія справа підтверджує, ліворуч від неї «Скасувати». Незворотна дія має клас \`danger\`.
- Про те, що вже сталося, повідомляйте через \`InfoBar\`.`,
    },
    {
      name: 'Tabs', group: 'Навігація', height: 64,
      html: '<div class="m3-tabs" role="tablist"><button class="m3-tab" role="tab" aria-selected="true">Стиль</button><button class="m3-tab is-hover" role="tab" aria-selected="false">Значки</button><button class="m3-tab is-focus" role="tab" aria-selected="false">Шрифти</button><button class="m3-tab" role="tab" aria-selected="false">Параметри</button></div>',
      text: `Вкладки перемикають розділи одного вікна.

- Передайте від двох до шести назв; вибрана має \`aria-selected="true"\` і тло \`secondary-container\`.
- Лінія фокуса лежить усередині, бо край смуги обрізав би її. У GTK: \`notebook\`.`,
    },
    {
      name: 'Menu', group: 'Навігація', height: 268,
      html: `<div class="m3-stack"><div class="m3-menubar"><span class="is-hover">Файл</span><span>Зміни</span><span>Вигляд</span><span>Довідка</span></div><div class="m3-menu" role="menu">${item('folder-new', 'Створити теку…', 'is-hover', accel('Ctrl+Shift+N'))}${item('document-open', 'Відкрити', '', accel('Ctrl+O'))}${item('edit-copy', 'Копіювати', '', accel('Ctrl+C'))}${item('edit-paste', 'Вставити', 'is-disabled', accel('Ctrl+V'))}<hr>${item('edit-delete', 'Перемістити в смітник', '', accel('Del'))}${item('view-list', 'Упорядкувати', '', icon('pan-end'))}</div></div>`,
      text: `Контекстне меню, спадний список і рядок меню вікна.

- Передайте пункти зі значком 16 px, назвою та скороченням клавіш. Три крапки означають, що відкриється діалог.
- Недоступний пункт лишайте на місці, вимкненим. Групи розділяйте лінією \`outline-variant\`.
- Тло вікна меню прозоре: інакше за радіусом \`radius-menu\` видно прямі кути.`,
    },
    {
      name: 'List', group: 'Навігація', height: 172,
      html: `<div style="display:grid;grid-template-columns:168px 1fr 14px;gap:8px"><div class="m3-list sidebar">${listRow('user-home', 'Домівка', '', 'aria-selected="true"')}${listRow('user-desktop', 'Стільниця')}${listRow('folder-download', 'Завантажене')}${listRow('folder-music', 'Музика')}${listRow('user-trash', 'Смітник')}</div><div class="m3-list"><div class="m3-list-head"><span>Назва</span><span>Змінено</span></div>${listRow('folder-documents', 'Документи', accel('Учора'))}${listRow('folder-pictures', 'Картинки', '<small>00:28</small>', 'aria-selected="true"')}<div class="m3-list-row is-hover">${icon('folder-videos')}<span>Відео</span>${accel('00:06')}</div></div><div class="m3-scrollbar"><i></i></div></div>`,
      text: `Рядки списку, таблиці та бічної панелі висотою 24 px, разом зі смугою прокрутки (видно 8 px, зона для миші 14 px).

- Передайте значок 16 px, назву та, за потреби, підпис праворуч.
- Вибраний рядок має \`aria-selected="true"\`; підпис у ньому успадковує \`on-secondary-container\`.
- Вміст лежить на \`surface-container-lowest\`, бічна панель (\`sidebar\`) на \`surface-container-low\`.`,
    },
    {
      name: 'WindowFrame', group: 'Стільниця', height: 180,
      html: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;padding:8px 12px 32px"><div class="m3-window"><div class="m3-titlebar"><span>Домівка</span>${controls}</div><div style="padding:12px;height:72px">Активне вікно</div></div><div class="m3-window inactive"><div class="m3-titlebar"><span>Термінал</span>${controls}</div><div style="padding:12px;height:72px">Неактивне вікно</div></div></div>`,
      text: `Рамка вікна: заголовок 32 px, кнопки 24×24 px, радіус 16 px на всіх кутах.

- Передайте назву вікна; кнопки йдуть у порядку «Згорнути», «Розгорнути», «Закрити».
- Активне вікно має заголовок \`surface-container\`, неактивне \`surface\` з текстом \`on-surface-variant\`.
- Контуру немає, від тла вікно відділяє \`shadow-window\`. Розгорнуте вікно прямокутне й без тіні.
- Усі чотири гладкі кути потребують композитора picom. Без нього заокруглені лише верхні.`,
    },
    {
      name: 'Panel', group: 'Стільниця', height: 64,
      html: `<div class="m3-panel">${iconButton('applications-other', 'Меню програм', 'accent')}<span class="m3-task active">${icon('user-home')}Домівка</span><span class="m3-task">${icon('view-list')}Термінал</span><span class="space"></span>${iconButton('audio-volume-high', 'Гучність')}${iconButton('network-wired', 'Мережа')}<span>00:28</span></div>`,
      text: `Панель XFCE 32 px: меню програм, відкриті вікна, трей, годинник.

- Кнопка меню єдина на панелі має значок кольору \`primary\`. Фону немає, доки на неї не навели або не відкрили меню.
- Під активним вікном позначка 12×2 px \`primary\`, під рештою 6×2 px \`on-surface-variant\`.
- Панель прямокутна й без рамки: плагіни є окремими вікнами, і рамка з'явилася б навколо кожного.
- На вертикальній панелі позначка стоїть біля лівого краю кнопки.`,
    },
    {
      name: 'WhiskerMenu', group: 'Стільниця', height: 280,
      html: `<div style="padding:4px 16px 28px"><div class="m3-launcher"><label class="m3-field search">${icon('edit-find')}<span class="m3-caption">Пошук програм</span></label><div class="body"><div class="m3-list">${listRow('user-home', 'Файли', '', 'aria-selected="true"')}${listRow('view-list', 'Термінал')}${listRow('preferences-system', 'Налаштування')}${listRow('edit-find', 'Пошук файлів')}</div><div class="m3-list">${listRow('applications-office', 'Офіс')}${listRow('applications-graphics', 'Графіка', '', 'aria-selected="true"')}${listRow('applications-internet', 'Інтернет')}${listRow('applications-system', 'Система')}</div></div><div class="m3-row" style="justify-content:flex-end;gap:4px;margin-top:8px">${iconButton('system-lock-screen', 'Заблокувати')}${iconButton('system-switch-user', 'Змінити користувача')}${iconButton('system-log-out', 'Вийти')}</div></div></div>`,
      text: `Меню програм: пошук, список програм, категорії, дії сеансу.

- Поле пошуку має висоту 32 px і повністю заокруглені краї.
- Передайте програми та категорії як рядки \`List\`, дії сеансу як \`IconButton\` з підказками.
- Вікно непрозоре: кути 16 px робить picom, без нього меню прямокутне.`,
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
<div class="words"><h1 class="name">M3 XFCE</h1><p class="line">Material 3 для класичного робочого столу з одного кольору.</p></div>
</div>
`;
