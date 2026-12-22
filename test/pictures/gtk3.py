"""Every widget of GTK 3 in its states, saved as a picture: gtk3.py FILE"""
import os
import sys

try:
    import gi
    gi.require_version('Gtk', '3.0')
    from gi.repository import GLib, Gtk
except (ImportError, ValueError) as error:
    print(error, file=sys.stderr)
    sys.exit(77)

S = Gtk.StateFlags
STATES = [S.NORMAL, S.PRELIGHT, S.PRELIGHT | S.ACTIVE, S.FOCUSED, S.CHECKED, S.INSENSITIVE, S.BACKDROP]


def styled(widget, *classes):
    for name in classes:
        widget.get_style_context().add_class(name)
    return widget


def linked():
    box = styled(Gtk.Box(), 'linked')
    for text in ('One', 'Two', 'Three'):
        box.add(Gtk.ToggleButton(label=text, active=text == 'Two'))
    return box


def path_bar():
    """The address bar of Thunar, whose arrows get a narrow width of their own."""
    box = styled(Gtk.Box(), 'path-bar', 'linked')
    for text in ('', 'usr', 'share', ''):
        button = styled(Gtk.ToggleButton(active=text == 'share'), 'location-button', 'path-bar-button')
        if text:
            button.add(Gtk.Label(label=text))
        else:
            button.add(Gtk.Image.new_from_icon_name('pan-start-symbolic', Gtk.IconSize.BUTTON))
        box.add(button)
    return box


def spin():
    return Gtk.SpinButton(adjustment=Gtk.Adjustment(value=5, upper=10, step_increment=1), width_chars=4)


def combo(entry=False):
    box = Gtk.ComboBoxText(has_entry=entry)
    box.append_text('Choice')
    box.set_active(0)
    return box


SMALL = [
    lambda: Gtk.Button(label='Button'),
    lambda: styled(Gtk.Button(label='Main'), 'suggested-action'),
    lambda: styled(Gtk.Button(label='Danger'), 'destructive-action'),
    lambda: styled(Gtk.Button(label='Flat'), 'flat'),
    lambda: Gtk.Button.new_from_icon_name('document-open-symbolic', Gtk.IconSize.BUTTON),
    lambda: Gtk.ToggleButton(label='Toggle'),
    lambda: Gtk.CheckButton(label='Check'),
    lambda: Gtk.RadioButton(label='Radio'),
    lambda: Gtk.Switch(halign=Gtk.Align.START),
    lambda: Gtk.Entry(text='Field', width_chars=8),
    lambda: Gtk.SearchEntry(text='Find', width_chars=8),
    spin,
    combo,
    lambda: combo(True),
    lambda: Gtk.Scale(adjustment=Gtk.Adjustment(value=40, upper=100), width_request=90, draw_value=False),
    lambda: Gtk.ProgressBar(fraction=0.4, width_request=90, valign=Gtk.Align.CENTER),
    lambda: Gtk.LevelBar(value=0.4, width_request=90, valign=Gtk.Align.CENTER),
    lambda: Gtk.Scrollbar(adjustment=Gtk.Adjustment(value=20, upper=100, page_size=30), width_request=90),
    lambda: Gtk.LinkButton(uri='file:///', label='Link'),
    lambda: Gtk.Expander(label='More'),
]


def notebook():
    book = Gtk.Notebook()
    for text in ('First', 'Second', 'Third'):
        book.append_page(Gtk.Label(label=f'{text} page', margin=12), Gtk.Label(label=text))
    return book


def table():
    store = Gtk.ListStore(bool, str, int)
    for row in ((True, 'Documents', 20), (False, 'Music', 60), (True, 'Pictures', 90), (False, 'Videos', 0)):
        store.append(row)
    view = Gtk.TreeView(model=store)
    view.append_column(Gtk.TreeViewColumn('On', Gtk.CellRendererToggle(), active=0))
    view.append_column(Gtk.TreeViewColumn('Name', Gtk.CellRendererText(), text=1))
    view.append_column(Gtk.TreeViewColumn('Done', Gtk.CellRendererProgress(), value=2))
    view.get_selection().select_path(1)
    window = Gtk.ScrolledWindow(shadow_type=Gtk.ShadowType.IN, width_request=240, height_request=120)
    window.add(view)
    return window


def menu_bar():
    bar = Gtk.MenuBar()
    for text in ('File', 'Edit', 'View'):
        bar.append(Gtk.MenuItem(label=text))
    return bar


def tool_bar():
    bar = Gtk.Toolbar(show_arrow=False)
    for icon in ('document-new', 'document-open', 'document-save'):
        bar.insert(Gtk.ToolButton(icon_name=icon), -1)
    bar.insert(Gtk.SeparatorToolItem(), 1)
    bar.insert(Gtk.ToggleToolButton(icon_name='edit-find', active=True), -1)
    return bar


def header():
    bar = Gtk.HeaderBar(title='Title', subtitle='Subtitle')
    bar.pack_start(Gtk.Button(label='Open'))
    bar.pack_end(styled(Gtk.Button(label='Save'), 'suggested-action'))
    return bar


def text():
    view = Gtk.TextView(cursor_visible=False, width_request=160)
    view.get_buffer().set_text('Some text\nin two lines')
    view.get_buffer().select_range(view.get_buffer().get_start_iter(), view.get_buffer().get_iter_at_offset(4))
    return view


def info(kind):
    bar = Gtk.InfoBar(message_type=kind)
    bar.get_content_area().add(Gtk.Label(label=kind.value_nick))
    bar.add_button('Fine', 1)
    return bar


def rows():
    box = Gtk.ListBox()
    for name in ('Row', 'Chosen', 'Row'):
        box.add(Gtk.Label(label=name, xalign=0))
    box.select_row(box.get_row_at_index(1))
    return box


def calendar():
    return Gtk.Calendar(year=2026, month=5, day=15)


LARGE = [notebook, table, menu_bar, tool_bar, header, text, rows, calendar, linked, path_bar, *(lambda kind=kind: info(kind) for kind in (
    Gtk.MessageType.INFO, Gtk.MessageType.QUESTION, Gtk.MessageType.WARNING, Gtk.MessageType.ERROR))]


def put(widget, state):
    if state & S.INSENSITIVE:
        widget.set_sensitive(False)
    elif state:
        widget.set_state_flags(state, False)
        # A window without focus is that for everything in it.
        if state & S.BACKDROP and isinstance(widget, Gtk.Container):
            widget.forall(put, state)


def settle():
    """Lets the window draw, then waits until even the least urgent work, such as the layout of texts, is done."""
    GLib.timeout_add(300, lambda: GLib.idle_add(Gtk.main_quit, priority=1000) and False)
    Gtk.main()


def drawn(window):
    """The picture of the window once it no longer changes: a busy computer needs longer."""
    last = None
    for _ in range(50):
        settle()
        picture = window.get_pixbuf()
        if picture and last and picture.get_pixels() == last.get_pixels():
            return picture
        last = picture
    sys.exit('the window keeps changing')


def main():
    settings = Gtk.Settings.get_default()
    settings.props.gtk_enable_animations = False
    settings.props.gtk_font_name = 'DejaVu Sans 10'
    settings.props.gtk_icon_theme_name = os.environ['THEME'] + '-Icons'
    settings.props.gtk_xft_dpi = 96 * 1024
    window = Gtk.OffscreenWindow()
    page = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16, margin=16)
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
    page.add(small)
    page.add(large)
    window.add(page)
    window.show_all()
    drawn(window)
    for widget, state in states:
        put(widget, state)
    drawn(window).savev(sys.argv[1], 'png', [], [])


main()
