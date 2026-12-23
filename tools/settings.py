#!/usr/bin/env python3
"""Window with the settings of the themes. apply.sh adds it to the XFCE settings manager.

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
import theme_file
import gi
gi.require_version('Gdk', '3.0')
gi.require_version('Gtk', '3.0')
gi.require_version('PangoCairo', '1.0')
from gi.repository import Gdk, GdkPixbuf, Gio, GLib, Gtk, Pango, PangoCairo  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
LOGIN = os.path.expanduser('~/.config/autostart/onecoat-icons.desktop')
# apply.sh keeps the choices here; the program itself may be in /usr/share.
CHOICES = os.path.expanduser('~/.local/share/onecoat')
MODES = {'dark': 'Dark', 'light': 'Light', 'sun': 'By the sun', 'hours': 'By the clock'}

# Titles of rows are equally wide in every section.
COLUMN = Gtk.SizeGroup(mode=Gtk.SizeGroupMode.HORIZONTAL)


def language():
    """What translations.json has for the first language of the user that it knows; nothing for English."""
    table = json.load(open(f'{HERE}/translations.json', encoding='utf-8'))
    for name in GLib.get_language_names():
        name = {'zh_HK': 'zh_TW', 'nn': 'nb', 'no': 'nb', 'tl': 'fil'}.get(name, name)
        if name in table:
            return table[name]
        if name in ('en', 'C'):
            break
    return {}


WORDS = language()


def tr(text):
    return WORDS.get(text, text)


def output(*command):
    """What a command prints, or nothing when it fails or the system does not have it."""
    try:
        asked = subprocess.run(command, capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.TimeoutExpired):
        return ''
    return asked.stdout.strip() if asked.returncode == 0 else ''


# Where the settings of XFCE are on other desktops. The window works there too; apply.sh is still for XFCE.
ELSEWHERE = {('xsettings', '/Net/ThemeName'): 'gtk-theme', ('xsettings', '/Net/IconThemeName'): 'icon-theme'}


def setting(channel, name):
    found = output('xfconf-query', '-c', channel, '-p', name)
    if found or (channel, name) not in ELSEWHERE or shutil.which('xfconf-query'):
        return found
    schema = 'org.cinnamon.desktop.interface' if 'X-CINNAMON' in desktop() else 'org.gnome.desktop.interface'
    return output('gsettings', 'get', schema, ELSEWHERE[channel, name]).strip("'")


def desktop():
    """The names of the desktop, as XDG_CURRENT_DESKTOP lists them."""
    return [name.strip().upper() for name in os.environ.get('XDG_CURRENT_DESKTOP', '').split(':') if name.strip()]


def read(path):
    try:
        return open(path, encoding='utf-8').read()
    except (FileNotFoundError, NotADirectoryError):
        return ''


class Styles:
    """wheel.json: 24 colours, the styles with their options, and how every theme made from them looks.
    The generator makes these tables; the window uses them for the wheel, and for the preview where gjs does not run."""
    def __init__(self):
        with open(f'{HERE}/wheel.json', encoding='utf-8') as file:
            table = json.load(file)
        self.wheel, self.parts, self.signs, self.tweaks = table['colours'], table['preview'], table['signs'], table['tweaks']
        self.all = {style['id']: style for style in table['styles']}

    def options(self, style):
        """Everything but the colour, which has the wheel."""
        return [option for option in self.all[style]['options'] if option['type'] != 'colour']

    def look(self, style, index, mode, values):
        """Colours of the preview by their names."""
        key = [values[option['key']] for option in self.options(style) if not option.get('sizes')]
        row = self.all[style]['looks'][' '.join([mode, *key])][index]
        return {part: rgb(row[i * 7:i * 7 + 7]) for i, part in enumerate(self.parts)}

    def sizes(self, style, values):
        return ' '.join(values[option['key']] for option in self.options(style) if option.get('sizes'))

    def scene(self, style, values):
        """The steps of the preview for the options of size."""
        return self.all[style]['scenes'][self.sizes(style, values)]

    def tweaked(self, style, values, overrides):
        """The value of each tweak: the overrides, else the design for the options of size."""
        found = dict(self.all[style]['tweaks'][self.sizes(style, values)])
        for tweak in self.tweaks:
            if tweak['paths'][0] in overrides:
                found[tweak['key']] = overrides[tweak['paths'][0]]
        return found


class Generator:
    """The generator, running as long as the window: the preview of exactly the choice, with its overrides and a colour
    of one's own. Without gjs, or when it fails, preview() gives None and the window uses the tables of wheel.json."""
    def __init__(self, command=None):
        self.answers = {}
        try:
            self.process = subprocess.Popen(command or ['gjs', '-m', f'{HERE}/generator.js', 'preview'], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                            stderr=subprocess.DEVNULL, text=True, encoding='utf-8')
        except OSError:
            self.process = None

    def preview(self, choice, mode):
        key = json.dumps([choice, mode], sort_keys=True)
        if key not in self.answers:
            if len(self.answers) > 200:
                self.answers.clear()
            self.answers[key] = self.ask({'choice': choice, 'mode': mode})
        return self.answers[key]

    def ask(self, question):
        if not self.process:
            return None
        try:
            self.process.stdin.write(json.dumps(question) + '\n')
            self.process.stdin.flush()
            line = self.process.stdout.readline()
            answer = json.loads(line)
        except (OSError, ValueError):
            line = answer = None
        if not line:
            self.stop()
            return None
        # A choice that cannot be made is shown as the tables have it.
        return None if 'error' in answer else answer

    def stop(self):
        if self.process:
            self.process.kill()
            self.process.wait()
            for pipe in (self.process.stdin, self.process.stdout):
                try:
                    pipe.close()
                except OSError:
                    pass
            self.process = None


def rgb(colour):
    return tuple(int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5))


def icon_sets():
    """Icon themes of the system that are not ours. A set with a light and a dark half counts once."""
    found = {}
    for folder in ('/usr/share/icons', os.path.expanduser('~/.icons'), os.path.expanduser('~/.local/share/icons')):
        for name in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
            index = read(f'{folder}/{name}/index.theme')
            # Those without folders for icons hold only mouse pointers.
            if 'Directories=' not in index or 'Hidden=true' in index or name in ('hicolor', 'default') or os.path.exists(f'{folder}/{name}/fill.json'):
                continue
            base = re.sub('-(dark|light)$', '', name, flags=re.I)
            if base not in found or name == base:
                found[base] = name
    return sorted(found.values(), key=str.lower)


def chosen_before():
    """The choice behind the theme in use, or the beginning of a new one."""
    try:
        choice = theme_file.load(setting('xsettings', '/Net/ThemeName'))
    except (OSError, ValueError):
        choice = None
    return choice or {'format': 1, 'style': 'material', 'options': {'seed': '#6750A4'}, 'mode': 'dark'}


def oklab(colour):
    """Hue in degrees and colourfulness of an RGB colour, close to how eyes see them (Oklab)."""
    red, green, blue = (part / 12.92 if part <= 0.04045 else ((part + 0.055) / 1.055) ** 2.4 for part in colour)
    long = (0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue) ** (1 / 3)
    middle = (0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue) ** (1 / 3)
    short = (0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue) ** (1 / 3)
    a = 1.9779984951 * long - 2.428592205 * middle + 0.4505937099 * short
    b = 0.0259040371 * long + 0.7827717662 * middle - 0.808675766 * short
    return math.degrees(math.atan2(b, a)) % 360, math.hypot(a, b)


def main_colours(pixels, wheel, most=4):
    """Which colours of the wheel are closest to the main colours of a picture, the strongest first; at most four that are
    not neighbours. None at all when the picture is almost grey."""
    hues = [oklab(rgb(colour['seed']))[0] for colour in wheel]
    weight = [0] * len(wheel)
    for pixel in pixels:
        hue, strength = oklab(pixel)
        if strength > 0.03:
            # Bright small things count as much as large pale ones.
            weight[min(range(len(hues)), key=lambda i: abs((hues[i] - hue + 180) % 360 - 180))] += strength
    if sum(weight) < 0.003 * len(pixels):
        return []
    # Neighbours support each other: one colour of the picture often lies between two parts of the wheel.
    strength = [weight[i] + (weight[i - 1] + weight[(i + 1) % len(weight)]) / 2 for i in range(len(weight))]
    found = []
    for i in sorted(range(len(weight)), key=lambda i: -strength[i]):
        # 45 degrees apart, and not a few pixels only.
        if len(found) < most and strength[i] > 0.05 * sum(weight) and all(min((i - j) % len(weight), (j - i) % len(weight)) >= len(weight) // 8 for j in found):
            found.append(i)
    return found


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
        return tr(colour['name'])

    def tell(self):
        """For screen readers."""
        self.get_accessible().set_name(tr('Colour') + (f' {self.name(self.chosen)}' if self.chosen is not None else ''))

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
            context.set_source_rgb(*self.look(index)['accent'])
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
        layout = self.create_pango_layout(self.name(self.shown()) if self.shown() is not None else tr('Custom'))
        size = fit(layout, 2 * self.INNER - 24)
        context.move_to(-size.width / 2 - size.x, -size.height / 2)
        Gdk.cairo_set_source_rgba(context, text)
        PangoCairo.show_layout(context, layout)
        context.pop_group_to_source()
        context.paint_with_alpha(1 if self.is_sensitive() else 0.38)


def wallpaper(width, height):
    """The picture on the user's desktop, large enough to cover the given size, or None."""
    listed = output('xfconf-query', '-c', 'xfce4-desktop', '-l', '-v')
    # Other desktops keep it as an address. The dark one of GNOME first: the preview is more often dark.
    others = [output('gsettings', 'get', schema, key).strip("'") for schema in ('org.cinnamon.desktop.background', 'org.gnome.desktop.background') for key in ('picture-uri-dark', 'picture-uri')] if not listed else []
    others = [GLib.filename_from_uri(uri)[0] for uri in others if uri.startswith('file://')]
    # Until the user picks a picture, nothing is stored, and xfdesktop shows its own xfce-x.svg (MX puts another picture there).
    for path in re.findall(r'/last-image\s+(/.*)', listed) + others + ['/usr/share/backgrounds/xfce/xfce-x.svg']:
        try:
            _, wide, high = GdkPixbuf.Pixbuf.get_file_info(path)
            scale = max(width / wide, height / high)
            return GdkPixbuf.Pixbuf.new_from_file_at_scale(path, math.ceil(wide * scale), math.ceil(high * scale), False)
        except (GLib.Error, TypeError, ZeroDivisionError):
            continue
    return None


def fit(layout, room):
    """Some languages need more room than a drawing has: cut the text with dots. Returns the size."""
    if layout.get_pixel_extents()[1].width > room:
        layout.set_width(int(room * Pango.SCALE))
        layout.set_ellipsize(Pango.EllipsizeMode.END)
    return layout.get_pixel_extents()[1]


def rounded(context, x, y, width, height, radius):
    context.new_sub_path()
    for cx, cy, start in ((x + width - radius, y + radius, -90), (x + width - radius, y + height - radius, 0), (x + radius, y + height - radius, 90), (x + radius, y + radius, 180)):
        context.arc(cx, cy, radius, math.radians(start), math.radians(start + 90))
    context.close_path()


class Preview(Gtk.DrawingArea):
    """A small desktop in the chosen look. It is only a drawing: nothing changes before Apply.
    What it shows comes from the generator (scene in src/targets/preview.ts); this only paints the steps."""
    WIDTH, HEIGHT = 356, 228

    def __init__(self, look, signs):
        super().__init__(halign=Gtk.Align.CENTER, valign=Gtk.Align.CENTER)
        self.set_size_request(self.WIDTH, self.HEIGHT)
        self.look, self.signs = look, signs
        self.wallpaper = wallpaper(self.WIDTH, self.HEIGHT)
        self.get_accessible().set_name(tr('Preview'))
        self.connect('draw', self.draw)
        self.connect('state-flags-changed', lambda *_: self.queue_draw())

    def text(self, context, x, y, room, words, colour, middle=False):
        layout = self.create_pango_layout('')
        layout.set_markup(f'<span size="8500">{GLib.markup_escape_text(words)}</span>')
        size = fit(layout, room)
        context.move_to((x - size.width / 2 if middle else x) - size.x, y - size.height / 2)
        context.set_source_rgb(*colour)
        PangoCairo.show_layout(context, layout)

    def sign(self, context, kind, x, y, size, colour, sharp):
        """An outline on a 24 px grid, like the icons of the theme."""
        context.save()
        context.translate(x, y)
        context.scale(size / 24, size / 24)
        context.set_source_rgb(*colour)
        context.set_line_width(2)
        context.set_line_cap(cairo.LINE_CAP_SQUARE if sharp else cairo.LINE_CAP_ROUND)
        context.set_line_join(cairo.LINE_JOIN_MITER if sharp else cairo.LINE_JOIN_ROUND)
        for points in self.signs[kind]:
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
        looks, flags = self.look()
        context.push_group()
        rounded(context, 0, 0, self.WIDTH, self.HEIGHT, 8)
        context.clip()
        self.paint(context, *looks[0], flags)
        if len(looks) > 1:
            # Day and night: the second one below the diagonal. It is a picture of its own,
            # because cairo draws lines past a slanting clip.
            context.push_group()
            self.paint(context, *looks[1], flags)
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

    def paint(self, context, colours, steps, flags):
        """The steps of the generator. Colours go by name; one that starts with # is a colour of its own."""
        def colour(name):
            return colours[name] if name in colours else rgb(name)

        def shape(x, y, width, height, radius):
            if radius > 0:
                rounded(context, x, y, width, height, radius)
            else:
                context.rectangle(x, y, width, height)

        for step in steps:
            when = step.get('when', '')
            if when and flags.get(when.lstrip('!'), False) == when.startswith('!'):
                continue
            kind = step['do']
            if kind == 'wallpaper':
                if self.wallpaper:
                    Gdk.cairo_set_source_pixbuf(context, self.wallpaper, (self.WIDTH - self.wallpaper.get_width()) / 2, (self.HEIGHT - self.wallpaper.get_height()) / 2)
                else:
                    context.set_source_rgb(*colour(step['colour']))
                context.paint()
            elif kind == 'rect':
                context.save()
                if 'clip' in step:
                    shape(*step['clip'])
                    context.clip()
                shape(*step['at'], step['radius'])
                context.set_source_rgb(*colour(step['fill']))
                if 'line' in step:
                    context.fill_preserve()
                    context.set_source_rgb(*colour(step['line']))
                    context.set_line_width(1)
                    context.stroke()
                else:
                    context.fill()
                context.restore()
            elif kind == 'shadow':
                x, y, width, height = step['at']
                for i in range(6):
                    rounded(context, x - i, y + 3 - i, width + 2 * i, height + 2 * i, step['radius'] + i)
                    context.set_source_rgba(0, 0, 0, 0.05)
                    context.fill()
            elif kind == 'circle':
                context.arc(*step['at'], 0, 2 * math.pi)
                context.set_source_rgb(*colour(step['fill']))
                context.fill()
            elif kind == 'text':
                self.text(context, *step['at'], tr(step['words']), colour(step['colour']), middle=step.get('middle', False))
            elif kind == 'sign':
                self.sign(context, step['kind'], *step['at'], colour(step['colour']), flags.get('sharp', False))


class Choice:
    """A row of radio buttons."""
    def __init__(self, grid, row, title, options, chosen, changed=lambda: None, translated=True):
        label = Gtk.Label(label=title, xalign=0)
        COLUMN.add_widget(label)
        grid.attach(label, 0, row, 1, 1)
        box = Gtk.Box(spacing=16)
        grid.attach(box, 1, row, 1, 1)
        self.buttons = {}
        first = None
        for value, words in options.items():
            text = tr(words) if translated else words
            button = Gtk.RadioButton.new_with_label_from_widget(first, text)
            first = first or button
            button.get_accessible().set_name(f'{title} {text}')
            button.set_active(value == chosen)
            button.connect('toggled', lambda b: b.get_active() and changed())
            box.add(button)
            self.buttons[value] = button

    def get(self):
        return next(value for value, button in self.buttons.items() if button.get_active())

    def set(self, value):
        if value in self.buttons:
            self.buttons[value].set_active(True)


class Tick:
    """An option with two values as a check box."""
    def __init__(self, button, off, on):
        self.button, self.off, self.on = button, off, on

    def get(self):
        return self.on if self.button.get_active() else self.off

    def set(self, value):
        self.button.set_active(value == self.on)


def picom_runs():
    return subprocess.run(['pgrep', '-x', '-u', str(os.getuid()), 'picom'], stdout=subprocess.DEVNULL, check=False).returncode == 0


def picom_step(wanted, was, runs):
    """What picom.sh has to do, if anything. The window frame made for picom does not mean that it still runs:
    without it the windows have square corners."""
    if wanted:
        return None if was and runs else 'on'
    return 'off' if was else None


def room_for_options():
    """How high the options may be on this screen: the rest is the title bar, the margins and the buttons."""
    screen = Gdk.Display.get_default()
    monitor = screen and (screen.get_primary_monitor() or screen.get_monitor(0))
    return max(300, monitor.get_workarea().height - 140) if monitor else 600


class Window(Gtk.ApplicationWindow):
    def __init__(self, application):
        # An icon theme of others does not have the icon, and the hicolor one only after apply.sh or the package.
        Gtk.IconTheme.get_default().append_search_path(HERE)
        super().__init__(application=application, title='Onecoat', icon_name='onecoat', resizable=False)
        outside = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16, margin=16)
        self.add(outside)
        # Two columns, so that the window fits a screen 768 px high.
        columns = Gtk.Box(spacing=32)
        outside.add(columns)
        self.picom_was = '-Picom' in setting('xfwm4', '/general/theme')
        self.styles = Styles()
        self.generator = Generator()
        self.connect('destroy', lambda _: self.generator.stop())
        seeds = [colour['seed'] for colour in self.styles.wheel]
        self.before = chosen_before()
        style = self.before['style'] if self.before.get('style') in self.styles.all else 'material'
        given = self.before.get('options', {})
        # A colour of one's own stays until another one is chosen.
        self.own, mode = given.get('seed'), self.before.get('mode', 'dark')
        self.schedule = day_night.read(day_night.CHOICE).strip()
        if self.schedule:
            mode = 'sun' if self.schedule == 'sun' else 'hours'
        chosen = seeds.index(self.own) if self.own in seeds else None

        looks = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
        page = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        columns.add(looks)
        # On a low screen the options scroll, so that the buttons under them always stay in sight.
        self.scrolled = Gtk.ScrolledWindow(hscrollbar_policy=Gtk.PolicyType.NEVER, propagate_natural_height=True, propagate_natural_width=True)
        self.scrolled.set_max_content_height(room_for_options())
        self.scrolled.add(page)
        columns.add(self.scrolled)
        self.wheel = Wheel(self.styles.wheel, chosen, self.look, self.show_choice, lambda: self.preview.queue_draw())
        self.preview = Preview(lambda: (
            [self.pictured(mode) for mode in self.shown()],
            {'sharp': self.corners.get() == 'sharp', 'coloured': self.logos.get() == 'color', 'menuIcons': self.menus.get_active(), 'smooth': self.picom.get_active()}),
            self.styles.signs)
        looks.add(self.wheel)
        find = Gtk.Button(label=tr('Colours of the wallpaper'), halign=Gtk.Align.CENTER)
        find.connect('clicked', self.find_colour)
        # The colours that were found appear next to the button, so its row is always as high as they are.
        row = Gtk.Box(spacing=8, halign=Gtk.Align.CENTER)
        row.add(find)
        self.found = Gtk.Box(spacing=4, no_show_all=True)
        row.add(self.found)
        looks.add(row)
        looks.add(self.preview)

        # The first rows are for every style, the rest is what the chosen one declares.
        grid = self.section(page, tr('Colours'))
        self.style = Choice(grid, 0, tr('Style'), {name: one['title'] for name, one in self.styles.all.items()}, style, self.change_style, translated=False)
        self.mode = Choice(grid, 1, tr('Theme'), MODES, mode, self.show_choice)
        if not isinstance(day_night.hours('sun'), (tuple, str)):
            self.mode.buttons['sun'].set_sensitive(False)
            self.mode.buttons['sun'].set_tooltip_text(tr('The time zone of the system has no city'))
        # Always there, so that the window does not jump.
        self.when = Gtk.Stack(hhomogeneous=False, margin_start=8)
        fixed = Gtk.Label(label=tr('Never changes by itself'), xalign=0)
        fixed.get_style_context().add_class('dim-label')
        self.when.add_named(fixed, 'fixed')
        self.today = Gtk.Label(xalign=0)
        self.when.add_named(self.today, 'sun')
        clock = Gtk.Box(spacing=8)
        found = re.fullmatch(r'(\d\d:\d\d)-(\d\d:\d\d)', self.schedule)
        self.light_from, self.light_to = self.time(found[1] if found else '07:00'), self.time(found[2] if found else '20:00')
        for part in (Gtk.Label(label=tr('Light from')), self.light_from, Gtk.Label(label=tr('to')), self.light_to):
            clock.add(part)
        self.when.add_named(clock, 'hours')
        grid.attach(self.when, 1, 2, 1, 1)
        # A stack is as high as its highest page, so the window keeps its size.
        self.pages, self.forms = Gtk.Stack(), {}
        for name in self.styles.all:
            form = Gtk.Grid(row_spacing=5, column_spacing=24, margin_start=12, margin_top=8)
            self.pages.add_named(form, name)
            self.forms[name] = {option['key']: self.option(form, row, option, given.get(option['key'])) for row, option in enumerate(self.styles.options(name))}
        page.add(self.pages)

        grid = self.section(page, tr('Icons'))
        self.set = Gtk.ComboBoxText(margin_start=8)
        self.set.append('own', 'Onecoat')
        for name in icon_sets():
            self.set.append(name, name)
        if not self.set.set_active_id(read(f'{CHOICES}/icon-set').strip() or 'own'):
            self.set.set_active_id('own')
        grid.attach(Gtk.Label(label=tr('Icon set'), xalign=0), 0, 0, 1, 1)
        grid.attach(self.set, 1, 0, 1, 1)
        self.corners = Choice(grid, 1, tr('Corners'), {'rounded': 'Rounded', 'sharp': 'Sharp'}, 'sharp' if os.path.isdir(os.path.expanduser('~/.local/share/icons/') + (setting('xsettings', '/Net/ThemeName') or '?') + '-Icons-Sharp') else 'rounded', self.show_choice)
        self.logos = Choice(grid, 2, tr('Large logos'), {'mono': 'One colour', 'color': 'Full colour'}, 'color' if read(f'{CHOICES}/logos').strip() == 'color' else 'mono', self.show_choice)
        # These two are only about ours.
        def own_icons(*_):
            for choice in (self.corners, self.logos):
                for button in choice.buttons.values():
                    button.set_sensitive(self.set.get_active_id() == 'own')
        self.set.connect('changed', own_icons)
        own_icons()
        self.menus = self.tick(grid, 3, tr('Icons in menus'), setting('xsettings', '/Gtk/MenuImages') != 'false')
        self.login = self.tick(grid, 4, tr('Give new programs the common look at login'), os.path.exists(LOGIN) and 'Hidden=true' not in read(LOGIN))

        grid = self.section(page, tr('Windows'))
        self.picom = self.tick(grid, 0, tr('Smooth corners and soft shadows (picom)'), self.picom_was)
        if not shutil.which('picom') and not self.picom_was:
            self.picom.set_sensitive(False)
            self.picom.set_label(tr('Smooth corners: install the picom package first'))
        self.system = self.tick(grid, 1, tr('Also for administrator programs (asks for the password)'), False)

        # Only where one of them can take the colours; apply.sh looks again.
        self.programs = self.tick(grid, 2, tr('Terminal and text editor in the colours of the theme'), os.path.exists(f'{CHOICES}/programs'))
        self.programs.set_sensitive(any(map(shutil.which, ('xfce4-terminal', 'kitty', 'mousepad'))))

        # Single places of the design, hidden at first: they stay in the theme file as overrides.
        self.overrides = dict(self.before.get('overrides') or {}) if style == self.before.get('style') else {}
        self.quiet = False
        # GTK puts the label of an expander that is wider than it on the wrong side, cut off, where people read from the right.
        # So this one is only as wide as its label, and what it opens stands below it.
        more = Gtk.Expander(label=tr('Individual parts'), halign=Gtk.Align.START)
        page.add(more)
        parts = Gtk.Revealer(transition_type=Gtk.RevealerTransitionType.NONE)
        more.bind_property('expanded', parts, 'reveal-child')
        more.connect('notify::expanded', lambda *_: self.reveal(more))
        grid = Gtk.Grid(row_spacing=5, column_spacing=24, margin_start=12, margin_top=8)
        parts.add(grid)
        page.add(parts)
        grid.attach(Gtk.Label(label=f'<b>{tr("Corners")}</b>', use_markup=True, xalign=0), 0, 0, 4, 1)
        self.spins = {}
        # Two in a row, so that the window still fits a screen 768 px high when this is open.
        for place, tweak in enumerate(self.styles.tweaks):
            row, column = 1 + place // 2, place % 2 * 2
            label = Gtk.Label(label=tr(tweak['title']), xalign=0)
            spin = Gtk.SpinButton.new_with_range(tweak['min'], tweak['max'], 1)
            spin.get_accessible().set_name(f'{tr("Corners")} {tr(tweak["title"])}')
            spin.connect('value-changed', lambda button, tweak=tweak: self.tweak(tweak, button.get_value_as_int()))
            grid.attach(label, column, row, 1, 1)
            grid.attach(spin, column + 1, row, 1, 1)
            self.spins[tweak['key']] = spin
        default = Gtk.Button(label=tr('Default'), halign=Gtk.Align.START)
        default.connect('clicked', lambda _: self.untweak())
        grid.attach(default, 0, 2 + (len(self.styles.tweaks) - 1) // 2, 2, 1)

        bottom = Gtk.Box(spacing=8)
        outside.pack_end(bottom, False, False, 0)
        self.spinner = Gtk.Spinner()
        self.status = Gtk.Label(xalign=0, wrap=True, max_width_chars=40)
        self.apply = Gtk.Button(label=tr('Apply'))
        self.apply.get_style_context().add_class('suggested-action')
        self.apply.connect('clicked', self.start)
        close = Gtk.Button(label=tr('Close'))
        close.connect('clicked', lambda _: self.close())
        bottom.pack_start(self.spinner, False, False, 0)
        bottom.pack_start(self.status, True, True, 0)
        bottom.pack_end(self.apply, False, False, 0)
        bottom.pack_end(close, False, False, 0)
        self.sections = [columns]
        self.connect('show', lambda _: (self.pages.set_visible_child_name(self.style.get()), self.show_choice()))
        # Closing in the middle would leave the theme half switched.
        self.connect('delete-event', lambda *_: self.spinner.get_property('active'))

    def section(self, page, title):
        page.add(Gtk.Label(label=f'<b>{title}</b>', use_markup=True, xalign=0))
        grid = Gtk.Grid(row_spacing=5, column_spacing=24, margin_start=12)
        page.add(grid)
        return grid

    def option(self, grid, row, option, value):
        """The widget for an option of a style, by its type."""
        value = str(value)
        if option['type'] == 'switch':
            return Tick(self.tick(grid, row, tr(option['title']), value == option['on']), option['off'], option['on'])
        values = {one['value']: one['title'] for one in option['values']}
        return Choice(grid, row, tr(option['title']), values, value if value in values else option['default'], self.show_choice)

    def values(self, style=None):
        return {key: widget.get() for key, widget in self.forms[style or self.style.get()].items()}

    def change_style(self):
        """What both styles have, such as the size of buttons, goes along."""
        if not hasattr(self, 'status'):
            return
        style = self.style.get()
        for key, value in self.values(self.pages.get_visible_child_name()).items():
            if key in self.forms[style]:
                self.forms[style][key].set(value)
        self.pages.set_visible_child_name(style)
        # Places of one style mean something else in another.
        self.overrides = dict(self.before.get('overrides') or {}) if style == self.before.get('style') else {}
        self.show_choice()

    def reveal(self, more):
        """Scrolls down to what an expander has just opened, once it has its place."""
        if more.get_expanded():
            place = self.scrolled.get_vadjustment()
            GLib.timeout_add(100, lambda: place.set_value(place.get_upper()))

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
        found = main_colours(pixels(picture), self.styles.wheel) if picture else []
        for button in self.found.get_children():
            button.destroy()
        for index in found if len(found) > 1 else []:
            self.found.add(self.swatch(index))
        self.found.set_visible(len(found) > 1)
        if found:
            self.wheel.choose(found[0])
            return
        # Grey pictures go well with a palette that is almost grey, where the style has one.
        variant = self.forms[self.style.get()].get('variant')
        if picture and variant:
            variant.set('neutral')
        self.status.set_text(tr('The wallpaper has almost no colour'))

    def swatch(self, index):
        """A small round button in a colour of the wheel, as the wheel shows it. The chosen one has a ring."""
        button = Gtk.Button(relief=Gtk.ReliefStyle.NONE, valign=Gtk.Align.CENTER, tooltip_text=self.wheel.name(index))
        button.get_accessible().set_name(self.wheel.name(index))
        # GTK gives this class to buttons with only a picture, and themes make those square.
        button.get_style_context().add_class('image-button')
        area = Gtk.DrawingArea(halign=Gtk.Align.CENTER, valign=Gtk.Align.CENTER)
        area.set_size_request(24, 24)

        def draw(_, context):
            context.set_source_rgb(*self.look(index)['accent'])
            context.arc(12, 12, 8, 0, 2 * math.pi)
            context.fill()
            if index == self.wheel.chosen:
                Gdk.cairo_set_source_rgba(context, self.get_style_context().get_color(self.get_state_flags()))
                context.set_line_width(2)
                context.arc(12, 12, 11, 0, 2 * math.pi)
                context.stroke()
        area.connect('draw', draw)
        button.add(area)
        button.connect('clicked', lambda _: self.wheel.choose(index))
        button.show_all()
        return button

    def wish(self):
        """The schedule as apply.sh takes it."""
        mode = self.mode.get()
        return 'off' if mode in ('dark', 'light') else 'sun' if mode == 'sun' else f'{self.light_from.get_active_id()}-{self.light_to.get_active_id()}'

    def shown(self):
        """Modes in the preview: both when a schedule changes them."""
        return ['light', 'dark'] if self.mode.get() in ('sun', 'hours') else [self.mode.get()]

    def mode_now(self):
        return day_night.wanted(self.wish()) or 'light' if self.wish() != 'off' else self.mode.get()

    def look(self, index, mode=None):
        return self.styles.look(self.style.get(), index, mode or self.mode_now(), self.values())

    def choice(self, index=None):
        """The theme file of the choice, with the colour of the wheel at index, else the chosen one."""
        style = self.style.get()
        index = self.wheel.chosen if index is None else index
        seed = self.own if index is None else self.styles.wheel[index]['seed']
        choice = {'format': 1, 'style': style, 'options': {'seed': seed or self.styles.wheel[0]['seed'], **self.values()}}
        if style == self.before.get('style') and 'name' in self.before:
            # The window does not show it, so it must not lose it.
            choice['name'] = self.before['name']
        if self.overrides:
            choice['overrides'] = dict(self.overrides)
        return choice

    def tweak(self, tweak, value):
        if self.quiet:
            return
        self.overrides.update({path: value for path in tweak['paths']})
        self.preview.queue_draw()

    def untweak(self):
        for tweak in self.styles.tweaks:
            for path in tweak['paths']:
                self.overrides.pop(path, None)
        self.show_choice()

    def show_tweaks(self):
        answer = self.generator.preview(self.choice(), self.mode_now())
        values = answer['tweaks'] if answer else self.styles.tweaked(self.style.get(), self.values(), self.overrides)
        self.quiet = True
        for key, spin in self.spins.items():
            spin.set_value(values.get(key, 0))
        self.quiet = False

    def pictured(self, mode):
        """Colours and steps of the preview: from the generator, else from the tables."""
        index = self.wheel.shown()
        answer = self.generator.preview(self.choice(index), mode)
        if answer:
            return {name: rgb(value) for name, value in answer['colours'].items()}, answer['scene']
        return self.look(index or 0, mode), self.styles.scene(self.style.get(), self.values())

    def theme(self):
        """Writes the choice as a theme file for apply.sh."""
        choice = {**self.choice(), 'mode': self.mode_now()}
        os.makedirs(CHOICES, exist_ok=True)
        path = f'{CHOICES}/choice.json'
        with open(path, 'w', encoding='utf-8') as file:
            json.dump(choice, file, indent=1)
        return path

    def show_choice(self):
        # The parts of the window call this while it is still being built.
        if not hasattr(self, 'status'):
            return
        mode = self.mode.get()
        self.when.set_visible_child_name(mode if mode in ('sun', 'hours') else 'fixed')
        light = day_night.hours('sun') if mode == 'sun' else None
        self.today.set_text(
            tr('Today light from {} to {}').format(*(time.strftime('%H:%M') for time in light)) if isinstance(light, tuple)
            else tr('The sun does not set today') if light == 'light' else tr('The sun does not rise today'))
        possible = mode != 'hours' or self.light_from.get_active_id() != self.light_to.get_active_id()
        self.apply.set_sensitive(possible)
        self.status.set_text('' if possible else tr('The start and the end are the same'))
        self.show_tweaks()
        self.wheel.queue_draw()
        self.found.queue_draw()
        self.preview.queue_draw()

    def busy(self, active):
        self.spinner.set_property('active', active)
        for part in [*self.sections, self.apply]:
            part.set_sensitive(not active)

    def start(self, _):
        picom = self.picom.get_active()
        change = picom_step(picom, self.picom_was, picom_runs())
        steps = [['sh', f'{HERE}/picom.sh', change]] if change else []
        steps.append([
            'sh', f'{HERE}/apply.sh', '--icons', self.corners.get(), '--icon-set', self.set.get_active_id(), '--logos', self.logos.get(),
            '--menu-icons' if self.menus.get_active() else '--no-menu-icons',
            '--login-icons' if self.login.get_active() else '--no-login-icons',
            '--schedule', self.wish(), '--programs', 'on' if self.programs.get_active() else 'off',
            *(['--picom'] if picom else []), *(['--system'] if self.system.get_active() else []),
            self.theme(),
        ])
        self.busy(True)
        self.status.set_text(tr('Applying…'))
        self.run(steps)

    def run(self, steps):
        launcher = Gio.SubprocessLauncher.new(Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_MERGE)
        # There is no terminal for sudo to ask in.
        launcher.setenv('ONECOAT_ROOT', 'pkexec', True)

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
                output = tr('The theme is on, but without the password administrator programs keep the old one.')
            self.finish(False, output)
        launcher.spawnv(steps[0]).communicate_utf8_async(None, None, done)

    def finish(self, good, text):
        self.busy(False)
        self.status.set_text(f"{tr('Done')}. {tr('Open Qt and GTK 4 programs change after a restart')}." if good else tr('Not everything worked'))
        if not good:
            box = Gtk.MessageDialog(transient_for=self, modal=True, message_type=Gtk.MessageType.WARNING, buttons=Gtk.ButtonsType.CLOSE, text=tr('Not everything worked'), secondary_text=text.strip()[-600:])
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
    GLib.set_prgname('onecoat-settings')
    # GTK took the name of the file when it was imported; the panel finds the menu entry by this class.
    Gdk.set_program_class('onecoat-settings')
    Settings(application_id='local.onecoat.Settings').run()
