"""Window frames as Cinnamon draws them from the theme of GTK 3, saved as a picture: cinnamon.py FILE

Cinnamon itself does not run here. This repeats what its window manager does (muffin, src/ui/theme.c): the same nodes
and classes, the sizes from the same properties. The shadow under a window is not here: muffin draws it on its own.
"""
import math
import os
import sys

try:
    import cairo
    import gi
    gi.require_version('Gtk', '3.0')
    gi.require_version('PangoCairo', '1.0')
    from gi.repository import Gtk, Pango, PangoCairo
except (ImportError, ValueError) as error:
    print(error, file=sys.stderr)
    sys.exit(77)

S = Gtk.StateFlags
WIDTH, CLIENT, INVISIBLE = 420, 60, 12
BUTTONS = {'minimize': 'window-minimize-symbolic', 'maximize': 'window-maximize-symbolic', 'close': 'window-close-symbolic'}
# Two shades of a chessboard under the windows, so that everything transparent or half transparent can be seen.
BOARD = (0.75, 0.9)


def node(parent, kind, name, *classes):
    path = parent.get_path().copy() if parent else Gtk.WidgetPath()
    path.append_type(kind)
    path.iter_set_object_name(-1, name)
    for one in classes:
        path.iter_add_class(-1, one)
    style = Gtk.StyleContext()
    if parent:
        style.set_parent(parent)
    style.set_path(path)
    return style


def nodes(flags, state):
    window = node(None, Gtk.Window, 'window', 'background', 'ssd')
    frame = node(window, Gtk.Window, 'decoration')
    bar = node(frame, Gtk.HeaderBar, 'headerbar', 'titlebar', 'horizontal', 'default-decoration')
    title = node(bar, Gtk.Label, 'label', 'title')
    button = node(bar, Gtk.Button, 'button', 'titlebutton')
    image = node(button, Gtk.Image, 'image')
    for style in (window, frame, bar, title, button, image):
        for flag in flags:
            style.add_class(flag)
        style.set_state(state)
    return frame, bar, title, button, image


def around(style, *names):
    """The sum of the padding, border or margin on each side: top, right, bottom, left."""
    found = [getattr(style, f'get_{name}')(style.get_state()) for name in names]
    return [sum(getattr(one, side) for one in found) for side in ('top', 'right', 'bottom', 'left')]


def least(style):
    state = style.get_state()
    return style.get_property('min-width', state), style.get_property('min-height', state)


def fill(style, cr, *box):
    Gtk.render_background(style, cr, *box)
    Gtk.render_frame(style, cr, *box)


def window(cr, text, flags, state, pointed):
    """One window at (INVISIBLE, INVISIBLE). Returns the height of its title bar and the sizes of its buttons."""
    frame, bar, title, button, image = nodes(flags, state)
    layout = PangoCairo.create_layout(cr)
    layout.set_font_description(Pango.FontDescription('DejaVu Sans Bold 10'))
    layout.set_text(text, -1)
    edge, inside, label = around(frame, 'padding', 'border'), around(bar, 'padding', 'border'), around(title, 'margin')
    pad, gap = around(button, 'padding', 'border'), around(button, 'margin')
    wide, high = (max(size, 16) for size in least(button))
    wide, high = wide + pad[1] + pad[3], high + pad[0] + pad[2]
    tall = max(least(bar)[1], layout.get_pixel_size()[1] + label[0] + label[2], high + gap[0] + gap[2]) + inside[0] + inside[2]
    left, top = INVISIBLE, INVISIBLE
    height = edge[0] + tall + CLIENT + edge[2]
    # The place where the mouse takes the edge of the window is larger than what is seen: what the theme paints outside the
    # window can show there.
    fill(frame, cr, left, top, WIDTH, height)
    # muffin cuts the corners by the radius of the decoration, whatever is painted there.
    radius = frame.get_property('border-radius', state)
    cr.new_path()
    cr.arc(left + radius, top + radius, radius, math.pi, 1.5 * math.pi)
    cr.arc(left + WIDTH - radius, top + radius, radius, 1.5 * math.pi, 0)
    cr.line_to(left + WIDTH, top + height)
    cr.line_to(left, top + height)
    cr.clip()
    fill(bar, cr, left + edge[3], top + edge[0], WIDTH - edge[1] - edge[3], tall)
    end = left + WIDTH - edge[1] - inside[1]
    for name in reversed(BUTTONS):
        button.add_class(name)
        if name == pointed:
            button.set_state(state | S.PRELIGHT)
        end -= wide + gap[1]
        y = top + edge[0] + (tall - high) / 2
        fill(button, cr, end, y, wide, high)
        info = Gtk.IconTheme.get_default().lookup_icon(BUTTONS[name], 16, 0)
        if info:
            # The colour of the image is that of the button, because it inherits it.
            mark, _ = info.load_symbolic(button.get_color(button.get_state()))
            Gtk.render_icon(image, cr, mark, end + (wide - 16) / 2, y + (high - 16) / 2)
        button.remove_class(name)
        button.set_state(state)
        end -= gap[3]
    size = layout.get_pixel_size()
    Gtk.render_layout(title, cr, left + (WIDTH - size[0]) / 2, top + edge[0] + (tall - size[1]) / 2, layout)
    cr.set_source_rgb(0.5, 0.5, 0.5)
    cr.rectangle(left + edge[3], top + edge[0] + tall, WIDTH - edge[1] - edge[3], CLIENT)
    cr.fill()
    return tall, (wide, high)


def main():
    settings = Gtk.Settings.get_default()
    settings.props.gtk_enable_animations = False
    settings.props.gtk_icon_theme_name = os.environ['THEME'] + '-Icons'
    shown = [
        ('Window', [], S.NORMAL, None), ('Close', [], S.NORMAL, 'close'), ('Minimize', [], S.NORMAL, 'minimize'),
        ('No focus', [], S.BACKDROP, None), ('Maximized', ['maximized'], S.NORMAL, None), ('Tiled', ['tiled'], S.NORMAL, None),
    ]
    step = 160
    picture = cairo.ImageSurface(cairo.FORMAT_ARGB32, WIDTH + 2 * INVISIBLE, step * len(shown))
    cr = cairo.Context(picture)
    for y in range(0, picture.get_height(), 8):
        for x in range(0, picture.get_width(), 8):
            cr.set_source_rgb(*[BOARD[(x + y) // 8 % 2]] * 3)
            cr.rectangle(x, y, 8, 8)
            cr.fill()
    for row, one in enumerate(shown):
        cr.save()
        cr.translate(0, row * step)
        cr.rectangle(0, 0, WIDTH + 2 * INVISIBLE, step)
        cr.clip()
        print(one[0], *window(cr, *one))
        cr.restore()
    picture.write_to_png(sys.argv[1])


main()
