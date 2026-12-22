#!/usr/bin/env python3
"""Window with the settings of the M3 themes. apply.sh adds it to the XFCE settings manager.

It only collects choices: apply.sh and picom.sh next to it do the work, so the rules stay in one place.
"""
import json
import locale
import math
import os
import re
import shutil
import subprocess

import cairo
import day_night
import gi
gi.require_version('Gdk', '3.0')
gi.require_version('Gtk', '3.0')
gi.require_version('PangoCairo', '1.0')
from gi.repository import Gdk, GdkPixbuf, Gio, GLib, Gtk, PangoCairo  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
LOGIN = os.path.expanduser('~/.config/autostart/m3-icons.desktop')
MODES = {'dark': ('Темна', 'Dark'), 'light': ('Світла', 'Light'), 'sun': ('За сонцем', 'By the sun'), 'hours': ('За годинами', 'By the clock')}
VARIANTS = {'tonal': ('Спокійні', 'Calm'), 'vibrant': ('Насичені', 'Vibrant')}
DENSITIES = {'compact': ('Звичайні', 'Normal'), 'comfortable': ('Просторі, для дотику', 'Large, for touch')}
TINTS = {0: ('Немає', 'None'), 1: ('Легке', 'Light'), 2: ('Помітне', 'Medium'), 3: ('Сильне', 'Strong')}

# Titles of rows are equally wide in every section.
COLUMN = Gtk.SizeGroup(mode=Gtk.SizeGroupMode.HORIZONTAL)


def tr(uk, en):
    return uk if UKRAINIAN else en


def setting(channel, name):
    asked = subprocess.run(['xfconf-query', '-c', channel, '-p', name], capture_output=True, text=True)
    return asked.stdout.strip() if asked.returncode == 0 else ''


def read(path):
    try:
        return open(path, encoding='utf-8').read()
    except (FileNotFoundError, NotADirectoryError):
        return ''


class Colours:
    """wheel.json: 24 colours, and how every theme made from them looks."""
    def __init__(self):
        table = json.load(open(f'{HERE}/wheel.json', encoding='utf-8'))
        self.wheel = table['colours']
        self.parts = table['preview']

    def look(self, colour, mode, variant, contrast, tint):
        row = colour['looks'][f'{mode} {variant} {contrast} {tint}']
        return {part: rgb(row[i * 7:i * 7 + 7]) for i, part in enumerate(self.parts)}


def rgb(colour):
    return tuple(int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5))


def parse(name):
    """What a theme name says, see src/wheel.ts."""
    found = re.fullmatch(r'M3-(\w+)-(Dark|Light)(-Vibrant)?(-Contrast)?(?:-Tint(\d))?(-Comfortable)?', name)
    return found and (found[1], found[2].lower(), 'vibrant' if found[3] else 'tonal', 'high' if found[4] else 'standard', int(found[5] or 1), 'comfortable' if found[6] else 'compact')


def oklab(colour):
    """Hue in degrees and colourfulness of an RGB colour, close to how eyes see them (Oklab)."""
    red, green, blue = (part / 12.92 if part <= 0.04045 else ((part + 0.055) / 1.055) ** 2.4 for part in colour)
    long = (0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue) ** (1 / 3)
    middle = (0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue) ** (1 / 3)
    short = (0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue) ** (1 / 3)
    a = 1.9779984951 * long - 2.428592205 * middle + 0.4505937099 * short
    b = 0.0259040371 * long + 0.7827717662 * middle - 0.808675766 * short
    return math.degrees(math.atan2(b, a)) % 360, math.hypot(a, b)


def main_colour(pixels, wheel):
    """Which colour of the wheel is closest to the main colour of a picture. None when the picture is almost grey."""
    hues = [oklab(rgb(colour['seed']))[0] for colour in wheel]
    weight = [0] * len(wheel)
    for pixel in pixels:
        hue, strength = oklab(pixel)
        if strength > 0.03:
            # Bright small things count as much as large pale ones.
            weight[min(range(len(hues)), key=lambda i: abs((hues[i] - hue + 180) % 360 - 180))] += strength
    if sum(weight) < 0.003 * len(pixels):
        return None
    # Neighbours support each other: one colour of the picture often lies between two parts of the wheel.
    return max(range(len(weight)), key=lambda i: weight[i] + (weight[i - 1] + weight[(i + 1) % len(weight)]) / 2)


def pixels(picture):
    data, row, channels = picture.get_pixels(), picture.get_rowstride(), picture.get_n_channels()
    return [tuple(part / 255 for part in data[y * row + x * channels:][:3]) for y in range(0, picture.get_height(), 4) for x in range(0, picture.get_width(), 4)]


class Wheel(Gtk.DrawingArea):
    """A ring of colours. A click or the arrow keys choose one, the pointer above another only shows it."""
    SIZE, INNER, OUTER = 228, 74, 104

    def __init__(self, colours, chosen, look, changed, pointed):
        super().__init__(can_focus=True, halign=Gtk.Align.CENTER, valign=Gtk.Align.CENTER)
        self.set_size_request(self.SIZE, self.SIZE)
        self.colours, self.chosen, self.look, self.changed = colours, chosen, look, changed
        self.pointed, self.pointed_changed = None, pointed
        self.add_events(Gdk.EventMask.BUTTON_PRESS_MASK | Gdk.EventMask.POINTER_MOTION_MASK | Gdk.EventMask.LEAVE_NOTIFY_MASK | Gdk.EventMask.KEY_PRESS_MASK)
        self.connect('draw', self.draw)
        self.connect('state-flags-changed', lambda *_: self.queue_draw())
        self.connect('button-press-event', self.press)
        self.connect('motion-notify-event', lambda _, event: self.point(self.at(event.x, event.y)))
        self.connect('leave-notify-event', lambda *_: self.point(None))
        self.connect('key-press-event', self.key)
        for event in ('focus-in-event', 'focus-out-event'):
            self.connect(event, lambda *_: self.queue_draw())
        self.tell()

    def name(self, index):
        colour = self.colours[index]
        return tr(colour['uk'], colour['name'])

    def tell(self):
        """For screen readers."""
        self.get_accessible().set_name(tr('Колір', 'Colour') + (f' {self.name(self.chosen)}' if self.chosen is not None else ''))

    def choose(self, index):
        self.chosen = index % len(self.colours)
        self.tell()
        self.changed()

    def shown(self):
        """The colour that the preview shows: the one under the pointer, else the chosen one."""
        return self.chosen if self.pointed is None else self.pointed

    def point(self, index):
        if index != self.pointed:
            self.pointed = index
            self.queue_draw()
            self.pointed_changed()

    def at(self, x, y):
        x, y = x - self.SIZE / 2, y - self.SIZE / 2
        if not self.INNER - 4 <= math.hypot(x, y) <= self.OUTER + 10:
            return None
        return round(math.degrees(math.atan2(x, -y)) / 360 * len(self.colours)) % len(self.colours)

    def press(self, _, event):
        self.grab_focus()
        index = self.at(event.x, event.y) if event.button == Gdk.BUTTON_PRIMARY else None
        if index is not None and index != self.chosen:
            self.choose(index)
        return True

    def key(self, _, event):
        step = {Gdk.KEY_Right: 1, Gdk.KEY_Down: 1, Gdk.KEY_Left: -1, Gdk.KEY_Up: -1}.get(event.keyval)
        if step:
            self.point(None)
            self.choose((self.chosen or 0) + step)
        return bool(step)

    def draw(self, _, context):
        text = self.get_style_context().get_color(self.get_state_flags())
        context.translate(self.SIZE / 2, self.SIZE / 2)
        context.push_group()
        turn = 2 * math.pi / len(self.colours)
        for index, colour in enumerate(self.colours):
            middle, chosen = index * turn - math.pi / 2, index == self.chosen
            # The chosen part is also larger, so it does not depend on telling colours apart.
            outer, inner = (self.OUTER + 8, self.INNER - 4) if chosen else (self.OUTER + 4, self.INNER) if index == self.pointed else (self.OUTER, self.INNER)
            gap = 1 / outer
            context.arc(0, 0, outer, middle - turn / 2 + gap, middle + turn / 2 - gap)
            context.arc_negative(0, 0, inner, middle + turn / 2 - gap, middle - turn / 2 + gap)
            context.close_path()
            context.set_source_rgb(*self.look(colour)['accent'])
            context.fill_preserve() if chosen else context.fill()
            if chosen:
                Gdk.cairo_set_source_rgba(context, text)
                context.set_line_width(2)
                context.stroke()
        if self.has_visible_focus():
            Gdk.cairo_set_source_rgba(context, text)
            context.set_line_width(2)
            context.arc(0, 0, self.INNER - 9, 0, 2 * math.pi)
            context.stroke()
        layout = self.create_pango_layout(self.name(self.shown()) if self.shown() is not None else tr('Власний', 'Custom'))
        _, size = layout.get_pixel_extents()
        context.move_to(-size.width / 2, -size.height / 2)
        Gdk.cairo_set_source_rgba(context, text)
        PangoCairo.show_layout(context, layout)
        context.pop_group_to_source()
        context.paint_with_alpha(1 if self.is_sensitive() else 0.38)


def wallpaper(width, height):
    """The picture on the user's desktop, large enough to cover the given size, or None."""
    listed = subprocess.run(['xfconf-query', '-c', 'xfce4-desktop', '-l', '-v'], capture_output=True, text=True).stdout
    # Until the user picks a picture, nothing is stored, and xfdesktop shows its own xfce-x.svg (MX puts another picture there).
    for path in re.findall(r'/last-image\s+(/.*)', listed) + ['/usr/share/backgrounds/xfce/xfce-x.svg']:
        try:
            _, wide, high = GdkPixbuf.Pixbuf.get_file_info(path)
            scale = max(width / wide, height / high)
            return GdkPixbuf.Pixbuf.new_from_file_at_scale(path, math.ceil(wide * scale), math.ceil(high * scale), False)
        except (GLib.Error, TypeError, ZeroDivisionError):
            continue
    return None


def rounded(context, x, y, width, height, radius):
    context.new_sub_path()
    for cx, cy, start in ((x + width - radius, y + radius, -90), (x + width - radius, y + height - radius, 0), (x + radius, y + height - radius, 90), (x + radius, y + radius, 180)):
        context.arc(cx, cy, radius, math.radians(start), math.radians(start + 90))
    context.close_path()


class Preview(Gtk.DrawingArea):
    """A small desktop in the chosen look. It is only a drawing: nothing changes before Apply."""
    WIDTH, HEIGHT = 356, 228

    def __init__(self, look):
        super().__init__(halign=Gtk.Align.CENTER, valign=Gtk.Align.CENTER)
        self.set_size_request(self.WIDTH, self.HEIGHT)
        self.look = look
        self.wallpaper = wallpaper(self.WIDTH, self.HEIGHT)
        self.get_accessible().set_name(tr('Попередній перегляд', 'Preview'))
        self.connect('draw', self.draw)
        self.connect('state-flags-changed', lambda *_: self.queue_draw())

    def text(self, context, x, y, words, colour, bold=False, middle=False):
        layout = self.create_pango_layout('')
        layout.set_markup(f'<span size="8500"{" weight=" + chr(34) + "bold" + chr(34) if bold else ""}>{GLib.markup_escape_text(words)}</span>')
        _, size = layout.get_pixel_extents()
        context.move_to(x - size.width / 2 if middle else x, y - size.height / 2)
        context.set_source_rgb(*colour)
        PangoCairo.show_layout(context, layout)

    def sign(self, context, kind, x, y, size, colour):
        """An outline on a 24 px grid, like the icons of the theme."""
        context.save()
        context.translate(x, y)
        context.scale(size / 24, size / 24)
        context.set_source_rgb(*colour)
        context.set_line_width(2)
        sharp = self.sharp
        context.set_line_cap(cairo.LINE_CAP_SQUARE if sharp else cairo.LINE_CAP_ROUND)
        context.set_line_join(cairo.LINE_JOIN_MITER if sharp else cairo.LINE_JOIN_ROUND)
        lines = {
            'folder': [(3, 19, 3, 5, 10, 5, 12, 8, 21, 8, 21, 19, 3, 19)],
            'terminal': [(3, 4, 21, 4, 21, 20, 3, 20, 3, 4), (7, 9, 10, 12, 7, 15), (13, 15, 17, 15)],
            'sliders': [(4, 8, 20, 8), (4, 16, 20, 16), (15, 5, 15, 11), (9, 13, 9, 19)],
            'grid': [(x, y, x + 6, y, x + 6, y + 6, x, y + 6, x, y) for x in (4, 14) for y in (4, 14)],
            'close': [(7, 7, 17, 17), (17, 7, 7, 17)],
            'check': [(5, 12, 10, 17, 19, 7)],
            'play': [(9, 7, 17, 12, 9, 17, 9, 7)],
        }[kind]
        for points in lines:
            context.move_to(*points[:2])
            for i in range(2, len(points), 2):
                context.line_to(*points[i:i + 2])
            if points[:2] == points[-2:]:
                context.close_path()
            context.stroke()
        if kind == 'play':
            context.arc(12, 12, 9, 0, 2 * math.pi)
            context.stroke()
        context.restore()

    def draw(self, _, context):
        looks, *rest = self.look()
        context.push_group()
        rounded(context, 0, 0, self.WIDTH, self.HEIGHT, 8)
        context.clip()
        self.desktop(context, looks[0], *rest)
        if len(looks) > 1:
            # Day and night: the second one below the diagonal. It is a picture of its own,
            # because cairo draws lines past a slanting clip.
            context.push_group()
            self.desktop(context, looks[1], *rest)
            context.pop_group_to_source()
            context.new_path()
            context.move_to(self.WIDTH * 0.72, 0)
            context.line_to(self.WIDTH, 0)
            context.line_to(self.WIDTH, self.HEIGHT)
            context.line_to(self.WIDTH * 0.4, self.HEIGHT)
            context.close_path()
            context.fill()
        context.pop_group_to_source()
        context.paint_with_alpha(1 if self.is_sensitive() else 0.38)

    def desktop(self, context, c, sharp, coloured, menu_icons, smooth, large):
        self.sharp = sharp
        if self.wallpaper:
            Gdk.cairo_set_source_pixbuf(context, self.wallpaper, (self.WIDTH - self.wallpaper.get_width()) / 2, (self.HEIGHT - self.wallpaper.get_height()) / 2)
        else:
            context.set_source_rgb(*c['tile'])
        context.paint()

        context.rectangle(0, 0, 28, self.HEIGHT)
        context.set_source_rgb(*c['raised'])
        context.fill()
        for i, kind in enumerate(('folder', 'terminal', 'sliders', 'play')):
            self.sign(context, kind, 6, 10 + i * 26, 16, c['text'])
        # Marks of open windows; the first one is active.
        for i, (long, colour) in enumerate(((8, 'accent'), (4, 'dim'))):
            context.rectangle(1, 18 + i * 26 - long / 2, 1.5, long)
            context.set_source_rgb(*c[colour])
            context.fill()
        self.sign(context, 'grid', 6, self.HEIGHT - 24, 16, c['accent'])

        left, top, width, height = 42, 14, 300, 200
        if smooth:
            for i in range(6):
                rounded(context, left - i, top + 3 - i, width + 2 * i, height + 2 * i, 12 + i)
                context.set_source_rgba(0, 0, 0, 0.05)
                context.fill()
        rounded(context, left, top, width, height, 12)
        context.set_source_rgb(*c['window'])
        context.fill()
        context.save()
        rounded(context, left, top, width, height, 12)
        context.clip()
        context.rectangle(left, top, width, 26)
        context.set_source_rgb(*c['raised'])
        context.fill()
        context.restore()
        self.text(context, left + 14, top + 13, tr('Файли', 'Files'), c['text'])
        self.sign(context, 'close', left + width - 24, top + 6, 14, c['text'])

        rounded(context, left + 10, top + 34, 104, 122, 6)
        context.set_source_rgb(*c['list'])
        context.fill()
        # Height of a row and of a button.
        line, tall = (32, 30) if large else (26, 24)
        rounded(context, left + 14, top + 38, 96, line - 4, 6)
        context.set_source_rgb(*c['tile'])
        context.fill()
        rows = ((tr('Документи', 'Documents'), 'folder'), (tr('Музика', 'Music'), 'play'), (tr('Термінал', 'Terminal'), 'terminal'))
        for i, (words, kind) in enumerate(rows):
            colour = c['mark'] if i == 0 else c['text']
            if menu_icons:
                self.sign(context, kind, left + 19, top + 38 + (line - 4) / 2 - 7 + i * line, 14, colour)
            self.text(context, left + (39 if menu_icons else 21), top + 38 + (line - 4) / 2 + i * line, words, colour)

        for i, kind in enumerate(('folder', 'sliders', 'play')):
            x, y = left + 126 + i * 56, top + 36
            rounded(context, x, y, 44, 44, 0.01 if self.sharp else 12)
            context.set_source_rgb(*(c['accent'] if kind == 'folder' else c['tile']))
            context.fill()
            if kind == 'play' and coloured:
                # Stands for the logo of a program.
                context.arc(x + 22, y + 22, 14, 0, 2 * math.pi)
                context.set_source_rgb(0.95, 0.45, 0.1)
                context.fill()
                self.sign(context, 'play', x + 10, y + 10, 24, (1, 1, 1))
            else:
                self.sign(context, kind, x + 10, y + 10, 24, c['onAccent'] if kind == 'folder' else c['mark'])

        rounded(context, left + 127, top + 95, 16, 16, 4)
        context.set_source_rgb(*c['accent'])
        context.fill()
        self.sign(context, 'check', left + 129, top + 97, 12, c['onAccent'])
        self.text(context, left + 150, top + 103, tr('Звичайний текст', 'Plain text'), c['text'])
        self.text(context, left + 150, top + 120, tr('Другорядний текст', 'Secondary text'), c['dim'])
        rounded(context, left + 126, top + 140, 160, 4, 2)
        context.set_source_rgb(*c['line'])
        context.fill()
        rounded(context, left + 126, top + 140, 96, 4, 2)
        context.set_source_rgb(*c['accent'])
        context.fill()

        for x, wide, words, ground, mark in ((left + 126, 74, tr('Закрити', 'Close'), 'button', 'onButton'), (left + 206, 84, tr('Зберегти', 'Save'), 'accent', 'onAccent')):
            rounded(context, x, top + height - 10 - tall, wide, tall, tall / 2)
            context.set_source_rgb(*c[ground])
            context.fill()
            self.text(context, x + wide / 2, top + height - 10 - tall / 2, words, c[mark], middle=True)


class Choice:
    """A row of radio buttons."""
    def __init__(self, grid, row, title, options, chosen, changed=lambda: None):
        label = Gtk.Label(label=title, xalign=0)
        COLUMN.add_widget(label)
        grid.attach(label, 0, row, 1, 1)
        box = Gtk.Box(spacing=16)
        grid.attach(box, 1, row, 1, 1)
        self.buttons = {}
        first = None
        for value, words in options.items():
            text = tr(*words)
            button = Gtk.RadioButton.new_with_label_from_widget(first, text)
            first = first or button
            button.get_accessible().set_name(f'{title} {text}')
            button.set_active(value == chosen)
            button.connect('toggled', lambda b: b.get_active() and changed())
            box.add(button)
            self.buttons[value] = button

    def get(self):
        return next(value for value, button in self.buttons.items() if button.get_active())


class Window(Gtk.ApplicationWindow):
    def __init__(self, application):
        super().__init__(application=application, title=tr('Тема M3', 'M3 Theme'), icon_name='preferences-desktop-theme', resizable=False)
        outside = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16, margin=16)
        self.add(outside)
        # Two columns, so that the window fits a screen 768 px high.
        columns = Gtk.Box(spacing=32)
        outside.add(columns)
        icons = setting('xsettings', '/Net/IconThemeName')
        self.picom_was = '-Picom' in setting('xfwm4', '/general/theme')
        self.colours = Colours()
        names = [colour['name'] for colour in self.colours.wheel]
        current = parse(setting('xsettings', '/Net/ThemeName')) or ('Violet', 'dark', 'tonal', 'standard', 1, 'compact')
        # A colour of one's own stays until another one is chosen.
        self.own, mode, variant, contrast, tint, density = current
        self.schedule = day_night.read(day_night.CHOICE).strip()
        if self.schedule:
            mode = 'sun' if self.schedule == 'sun' else 'hours'
        chosen = names.index(self.own) if self.own in names else None

        looks = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
        page = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12)
        columns.add(looks)
        columns.add(page)
        self.wheel = Wheel(self.colours.wheel, chosen, self.look, self.show_choice, lambda: self.preview.queue_draw())
        self.preview = Preview(lambda: ([self.look(self.colours.wheel[self.wheel.shown() or 0], shown) for shown in self.shown()], self.corners.get() == 'sharp', self.logos.get() == 'color', self.menus.get_active(), self.picom.get_active(), self.density.get() == 'comfortable'))
        looks.add(self.wheel)
        find = Gtk.Button(label=tr('Колір зі шпалер', 'Colour of the wallpaper'), halign=Gtk.Align.CENTER)
        find.connect('clicked', self.find_colour)
        looks.add(find)
        looks.add(self.preview)

        grid = self.section(page, tr('Кольори', 'Colours'))
        self.mode = Choice(grid, 0, tr('Тема', 'Theme'), MODES, mode, self.show_choice)
        if not isinstance(day_night.hours('sun'), (tuple, str)):
            self.mode.buttons['sun'].set_sensitive(False)
            self.mode.buttons['sun'].set_tooltip_text(tr('Часовий пояс системи не має міста', 'The time zone of the system has no city'))
        # Always there, so that the window does not jump.
        self.when = Gtk.Stack(hhomogeneous=False, margin_start=8)
        fixed = Gtk.Label(label=tr('Сама не змінюється', 'Never changes by itself'), xalign=0)
        fixed.get_style_context().add_class('dim-label')
        self.when.add_named(fixed, 'fixed')
        self.today = Gtk.Label(xalign=0)
        self.when.add_named(self.today, 'sun')
        clock = Gtk.Box(spacing=8)
        found = re.fullmatch(r'(\d\d:\d\d)-(\d\d:\d\d)', self.schedule)
        self.light_from, self.light_to = self.time(found[1] if found else '07:00'), self.time(found[2] if found else '20:00')
        for part in (Gtk.Label(label=tr('Світла з', 'Light from')), self.light_from, Gtk.Label(label=tr('до', 'to')), self.light_to):
            clock.add(part)
        self.when.add_named(clock, 'hours')
        grid.attach(self.when, 1, 1, 1, 1)
        self.variant = Choice(grid, 2, tr('Кольори', 'Colours'), VARIANTS, variant, self.show_choice)
        self.tint = Choice(grid, 3, tr('Тонування фонів', 'Background tint'), TINTS, tint, self.show_choice)
        self.density = Choice(grid, 4, tr('Кнопки й рядки', 'Buttons and rows'), DENSITIES, density, self.show_choice)
        self.contrast = self.tick(grid, 5, tr('Високий контраст', 'High contrast'), contrast == 'high')

        grid = self.section(page, tr('Значки', 'Icons'))
        self.corners = Choice(grid, 0, tr('Кути', 'Corners'), {'rounded': ('Заокруглені', 'Rounded'), 'sharp': ('Прямі', 'Sharp')}, 'sharp' if icons.endswith('-Sharp') else 'rounded', self.show_choice)
        self.logos = Choice(grid, 1, tr('Великі логотипи', 'Large logos'), {'mono': ('Одноколірні', 'One colour'), 'color': ('Кольорові', 'Full colour')}, 'color' if read(f'{HERE}/logos').strip() == 'color' else 'mono', self.show_choice)
        self.menus = self.tick(grid, 2, tr('Значки в меню', 'Icons in menus'), setting('xsettings', '/Gtk/MenuImages') != 'false')
        self.login = self.tick(grid, 3, tr('Оформлювати нові програми під час входу', 'Give new programs the common look at login'), os.path.exists(LOGIN) and 'Hidden=true' not in read(LOGIN))

        grid = self.section(page, tr('Вікна', 'Windows'))
        self.picom = self.tick(grid, 0, tr('Згладжені кути й м\'які тіні (picom)', 'Smooth corners and soft shadows (picom)'), self.picom_was)
        if not shutil.which('picom') and not self.picom_was:
            self.picom.set_sensitive(False)
            self.picom.set_label(tr('Згладжені кути: спершу встановіть пакет picom', 'Smooth corners: install the picom package first'))
        self.system = self.tick(grid, 1, tr('Також для програм адміністратора (попросить пароль)', 'Also for administrator programs (asks for the password)'), False)

        bottom = Gtk.Box(spacing=8)
        outside.pack_end(bottom, False, False, 0)
        self.spinner = Gtk.Spinner()
        self.status = Gtk.Label(xalign=0, wrap=True, max_width_chars=40)
        self.apply = Gtk.Button(label=tr('Застосувати', 'Apply'))
        self.apply.get_style_context().add_class('suggested-action')
        self.apply.connect('clicked', self.start)
        close = Gtk.Button(label=tr('Закрити', 'Close'))
        close.connect('clicked', lambda _: self.close())
        bottom.pack_start(self.spinner, False, False, 0)
        bottom.pack_start(self.status, True, True, 0)
        bottom.pack_end(self.apply, False, False, 0)
        bottom.pack_end(close, False, False, 0)
        self.sections = [columns]
        self.connect('show', lambda _: self.show_choice())
        # Closing in the middle would leave the theme half switched.
        self.connect('delete-event', lambda *_: self.spinner.get_property('active'))

    def section(self, page, title):
        page.add(Gtk.Label(label=f'<b>{title}</b>', use_markup=True, xalign=0))
        grid = Gtk.Grid(row_spacing=8, column_spacing=24, margin_start=12)
        page.add(grid)
        return grid

    def tick(self, grid, row, text, active):
        button = Gtk.CheckButton(label=text, active=active)
        button.connect('toggled', lambda _: self.show_choice())
        grid.attach(button, 0, row, 2, 1)
        return button

    def time(self, chosen):
        box = Gtk.ComboBoxText()
        for text in sorted({f'{hour:02}:{minute:02}' for hour in range(24) for minute in (0, 30)} | {chosen}):
            box.append(text, text)
        box.set_active_id(chosen)
        box.connect('changed', lambda _: self.show_choice())
        return box

    def find_colour(self, _):
        picture = self.preview.wallpaper
        found = picture and main_colour(pixels(picture), self.colours.wheel)
        if found is None:
            self.status.set_text(tr('Шпалери майже без кольору', 'The wallpaper has almost no colour'))
        else:
            self.wheel.choose(found)

    def wish(self):
        """The schedule as apply.sh takes it."""
        mode = self.mode.get()
        return 'off' if mode in ('dark', 'light') else 'sun' if mode == 'sun' else f'{self.light_from.get_active_id()}-{self.light_to.get_active_id()}'

    def shown(self):
        """Modes in the preview: both when a schedule changes them."""
        return ['light', 'dark'] if self.mode.get() in ('sun', 'hours') else [self.mode.get()]

    def mode_now(self):
        return day_night.wanted(self.wish()) or 'light' if self.wish() != 'off' else self.mode.get()

    def look(self, colour, mode=None):
        return self.colours.look(colour, mode or self.mode_now(), self.variant.get(), 'high' if self.contrast.get_active() else 'standard', self.tint.get())

    def theme(self):
        """The name says how to make the theme."""
        colour = self.own if self.wheel.chosen is None else self.colours.wheel[self.wheel.chosen]['name']
        tint = self.tint.get()
        return ''.join((f'M3-{colour}-{self.mode_now().title()}', '-Vibrant' if self.variant.get() == 'vibrant' else '', '-Contrast' if self.contrast.get_active() else '',
                        '' if tint == 1 else f'-Tint{tint}', '-Comfortable' if self.density.get() == 'comfortable' else ''))

    def show_choice(self):
        # The parts of the window call this while it is still being built.
        if not hasattr(self, 'status'):
            return
        mode = self.mode.get()
        self.when.set_visible_child_name(mode if mode in ('sun', 'hours') else 'fixed')
        light = day_night.hours('sun') if mode == 'sun' else None
        self.today.set_text(
            tr('Сьогодні світла з {} до {}', 'Today light from {} to {}').format(*(time.strftime('%H:%M') for time in light)) if isinstance(light, tuple)
            else tr('Сонце сьогодні не заходить', 'The sun does not set today') if light == 'light' else tr('Сонце сьогодні не сходить', 'The sun does not rise today'))
        possible = mode != 'hours' or self.light_from.get_active_id() != self.light_to.get_active_id()
        self.apply.set_sensitive(possible)
        self.status.set_text('' if possible else tr('Початок і кінець однакові', 'The start and the end are the same'))
        self.wheel.queue_draw()
        self.preview.queue_draw()

    def busy(self, active):
        self.spinner.set_property('active', active)
        for part in [*self.sections, self.apply]:
            part.set_sensitive(not active)

    def start(self, _):
        picom = self.picom.get_active()
        steps = [['sh', f'{HERE}/picom.sh', 'on' if picom else 'off']] if picom != self.picom_was else []
        steps.append([
            'sh', f'{HERE}/apply.sh', '--icons', self.corners.get(), '--logos', self.logos.get(),
            '--menu-icons' if self.menus.get_active() else '--no-menu-icons',
            '--login-icons' if self.login.get_active() else '--no-login-icons',
            '--schedule', self.wish(),
            *(['--picom'] if picom else []), *(['--system'] if self.system.get_active() else []),
            self.theme(),
        ])
        self.busy(True)
        self.status.set_text(tr('Застосовую…', 'Applying…'))
        self.run(steps)

    def run(self, steps):
        launcher = Gio.SubprocessLauncher.new(Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_MERGE)
        # There is no terminal for sudo to ask in.
        launcher.setenv('M3_ROOT', 'pkexec', True)

        def done(process, result):
            try:
                _, output, _ = process.communicate_utf8_finish(result)
            except GLib.Error as error:
                return self.finish(False, error.message)
            if process.get_successful():
                if 'picom.sh' in steps[0][1]:
                    self.picom_was = steps[0][2] == 'on'
                return self.run(steps[1:]) if steps[1:] else self.finish(True, '')
            if process.get_if_exited() and process.get_exit_status() in (126, 127) and '--system' in steps[0]:
                output = tr('Тему застосовано, але пароль не введено: програми адміністратора лишилися зі старою.', 'The theme is on, but without the password administrator programs keep the old one.')
            self.finish(False, output)
        launcher.spawnv(steps[0]).communicate_utf8_async(None, None, done)

    def finish(self, good, text):
        self.busy(False)
        self.status.set_text(tr('Готово', 'Done') if good else tr('Не все вдалося', 'Not everything worked'))
        if not good:
            box = Gtk.MessageDialog(transient_for=self, modal=True, message_type=Gtk.MessageType.WARNING, buttons=Gtk.ButtonsType.CLOSE, text=tr('Не все вдалося', 'Not everything worked'), secondary_text=text.strip()[-600:])
            box.run()
            box.destroy()


class Settings(Gtk.Application):
    def do_activate(self):
        window = self.get_active_window() or Window(self)
        window.show_all()
        window.present()


if __name__ == '__main__':
    try:
        locale.setlocale(locale.LC_ALL, '')
    except locale.Error:
        pass
    UKRAINIAN = (locale.getlocale(locale.LC_MESSAGES)[0] or '').startswith('uk')
    GLib.set_prgname('m3-theme-settings')
    # GTK took the name of the file when it was imported; the panel finds the menu entry by this class.
    Gdk.set_program_class('m3-theme-settings')
    Settings(application_id='local.m3.ThemeSettings').run()
