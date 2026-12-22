"""Widgets of GTK 4 in their states, saved as a picture: gtk4.py FILE"""
import os
import sys

try:
    import gi
    gi.require_version('Gsk', '4.0')
    gi.require_version('Gtk', '4.0')
    from gi.repository import GLib, Gsk, Gtk
except (ImportError, ValueError) as error:
    print(error, file=sys.stderr)
    sys.exit(77)

S = Gtk.StateFlags
STATES = [S.NORMAL, S.PRELIGHT, S.PRELIGHT | S.ACTIVE, S.FOCUSED | S.FOCUS_VISIBLE, S.CHECKED, S.INSENSITIVE, S.BACKDROP]


def styled(widget, *classes):
    for name in classes:
        widget.add_css_class(name)
    return widget


SMALL = [
    lambda: Gtk.Button(label='Button'),
    lambda: styled(Gtk.Button(label='Main'), 'suggested-action'),
    lambda: styled(Gtk.Button(label='Danger'), 'destructive-action'),
    lambda: styled(Gtk.Button(label='Flat'), 'flat'),
    lambda: Gtk.Button(icon_name='document-open-symbolic'),
    lambda: Gtk.ToggleButton(label='Toggle'),
    lambda: Gtk.CheckButton(label='Check'),
    lambda: Gtk.Switch(halign=Gtk.Align.START, valign=Gtk.Align.CENTER),
    lambda: Gtk.Entry(text='Field', width_chars=8, max_width_chars=8),
    lambda: Gtk.SearchEntry(text='Find', width_chars=8, max_width_chars=8),
    lambda: Gtk.SpinButton(adjustment=Gtk.Adjustment(value=5, upper=10, step_increment=1), width_chars=3, max_width_chars=3),
    lambda: Gtk.DropDown.new_from_strings(['Choice', 'Other']),
    lambda: Gtk.MenuButton(label='Menu', popover=Gtk.Popover()),
    lambda: Gtk.Scale(adjustment=Gtk.Adjustment(value=40, upper=100), width_request=90),
    lambda: Gtk.ProgressBar(fraction=0.4, width_request=90, valign=Gtk.Align.CENTER),
    lambda: Gtk.LevelBar(value=0.4, width_request=90, valign=Gtk.Align.CENTER),
    lambda: Gtk.Scrollbar(adjustment=Gtk.Adjustment(value=20, upper=100, page_size=30), width_request=90),
    lambda: Gtk.LinkButton(uri='file:///', label='Link'),
    lambda: Gtk.Expander(label='More'),
]


def notebook():
    book = Gtk.Notebook()
    for text in ('First', 'Second', 'Third'):
        book.append_page(Gtk.Label(label=f'{text} page', margin_top=12, margin_bottom=12), Gtk.Label(label=text))
    return book


def rows(*classes):
    box = styled(Gtk.ListBox(), *classes)
    for name in ('Row', 'Chosen', 'Row'):
        box.append(Gtk.Label(label=name, xalign=0))
    box.select_row(box.get_row_at_index(1))
    return box


def header():
    bar = Gtk.HeaderBar(show_title_buttons=False)
    bar.pack_start(Gtk.Button(label='Open'))
    bar.pack_end(styled(Gtk.Button(label='Save'), 'suggested-action'))
    return bar


def linked():
    box = styled(Gtk.Box(), 'linked')
    for text in ('One', 'Two', 'Three'):
        box.append(Gtk.ToggleButton(label=text, active=text == 'Two'))
    return box


def text():
    view = Gtk.TextView(cursor_visible=False, width_request=160)
    view.get_buffer().set_text('Some text\nin two lines')
    return view


def calendar():
    view = Gtk.Calendar()
    view.select_day(GLib.DateTime.new_utc(2026, 6, 15, 0, 0, 0))
    return view


LARGE = [notebook, rows, lambda: rows('boxed-list'), header, linked, text, calendar, lambda: Gtk.Frame(label='Frame', child=Gtk.Label(label='Inside'))]


def put(widget, state):
    if state & S.INSENSITIVE:
        widget.set_sensitive(False)
        return
    if not state:
        return
    widget.set_state_flags(state, False)
    child = widget.get_first_child() if state & S.BACKDROP else None
    while child:
        put(child, state)
        child = child.get_next_sibling()


def settle():
    """Lets the window draw, then waits until even the least urgent work, such as the layout of texts, is done."""
    GLib.timeout_add(300, lambda: GLib.idle_add(loop.quit, priority=1000) and False)
    loop.run()


def drawn(window, renderer):
    """The picture of the window once it no longer changes: a busy computer needs longer, also for the first frame."""
    last = None
    for _ in range(50):
        settle()
        snapshot = Gtk.Snapshot()
        Gtk.WidgetPaintable(widget=window).snapshot(snapshot, window.get_width(), window.get_height())
        node = snapshot.to_node()
        picture = renderer.render_texture(node, None).save_to_png_bytes().get_data() if node else None
        if picture and picture == last:
            return picture
        last = picture
    sys.exit('the window keeps changing')


loop = GLib.MainLoop()


def main():
    if not Gtk.init_check():
        sys.exit('no display')
    settings = Gtk.Settings.get_default()
    settings.props.gtk_enable_animations = False
    settings.props.gtk_font_name = 'DejaVu Sans 10'
    settings.props.gtk_icon_theme_name = os.environ['THEME'] + '-Icons'
    settings.props.gtk_xft_dpi = 96 * 1024
    window = Gtk.Window(decorated=False)
    page = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16, margin_top=16, margin_bottom=16, margin_start=16, margin_end=16)
    small, large = Gtk.Grid(row_spacing=8, column_spacing=12), Gtk.Grid(row_spacing=12, column_spacing=16)
    states = []
    for y, new in enumerate(SMALL):
        for x, state in enumerate(STATES):
            states.append((new(), state))
            small.attach(states[-1][0], x, y, 1, 1)
    for y, new in enumerate(LARGE):
        for x, state in enumerate((S.NORMAL, S.INSENSITIVE, S.BACKDROP)):
            states.append((new(), state))
            large.attach(states[-1][0], x, y, 1, 1)
    page.append(small)
    page.append(large)
    window.set_child(page)
    renderer = Gsk.CairoRenderer()
    renderer.realize(None)
    window.present()
    drawn(window, renderer)
    window.set_focus(None)
    for widget, state in states:
        put(widget, state)
    with open(sys.argv[1], 'wb') as file:
        file.write(drawn(window, renderer))
    renderer.unrealize()


main()
