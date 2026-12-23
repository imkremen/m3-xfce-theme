"""Contact sheet: every GTK 3 widget in every state. Usage: gtk3.py OUT.png [a|b]"""
import sys, cairo, gi
gi.require_version('Gtk', '3.0')
from gi.repository import Gtk, GLib, Gdk
S = Gtk.StateFlags
W, H = 230, 62
def tv():
    m = Gtk.ListStore(bool, str)
    for r in ((True, 'Row'),): m.append(r)
    v = Gtk.TreeView(model=m); v.set_headers_visible(False)
    v.append_column(Gtk.TreeViewColumn('', Gtk.CellRendererToggle(), active=0)); v.append_column(Gtk.TreeViewColumn('', Gtk.CellRendererText(), text=1)); return v
def lb():
    l = Gtk.ListBox(); l.add(Gtk.Label(label='ListBox')); return l
def fb():
    l = Gtk.FlowBox(); l.add(Gtk.Label(label='FlowBox')); return l
def iv():
    m = Gtk.ListStore(str); m.append(['IconView']); v = Gtk.IconView(model=m); v.set_text_column(0); return v
def nb():
    n = Gtk.Notebook()
    for x in 'AB': n.append_page(Gtk.Label(label=x), Gtk.Label(label='Tab ' + x))
    return n
def combo(entry=False):
    c = Gtk.ComboBoxText.new_with_entry() if entry else Gtk.ComboBoxText()
    c.append_text('Choice'); c.set_active(0); return c
def inc():
    c = Gtk.CheckButton(label='Mixed'); c.set_inconsistent(True); return c
def tog(): b = Gtk.ToggleButton(label='On'); b.set_active(True); return b
def flat(): b = Gtk.Button(label='Flat'); b.set_relief(Gtk.ReliefStyle.NONE); return b
def cls(b, *c):
    for x in c: b.get_style_context().add_class(x)
    return b
def linked():
    b = Gtk.Box(); cls(b, 'linked')
    for x in ('One', 'Two'): b.add(Gtk.ToggleButton(label=x))
    b.get_children()[0].set_active(True); return b
def toolb(): 
    t = Gtk.Toolbar(); t.insert(Gtk.ToolButton(icon_name='document-open', label='Open'), 0); t.insert(Gtk.ToggleToolButton(icon_name='edit-find'), 1); return t
def mbar():
    m = Gtk.MenuBar(); m.append(Gtk.MenuItem(label='File')); m.append(Gtk.MenuItem(label='Edit')); return m
def txt():
    t = Gtk.TextView(); t.set_size_request(-1, 24); t.get_buffer().set_text('TextView'); return t
def cal(): return Gtk.Calendar()
def chk(l, a): c = Gtk.CheckButton(label=l); c.set_active(a); return c
def radio(a):
    r = Gtk.RadioButton(label='Radio button'); r2 = Gtk.RadioButton.new_from_widget(r); (r if a else r2).set_active(True); r._o = r2; return r
def sw(a): s = Gtk.Switch(); s.set_active(a); return s
def ent(t=''): e = Gtk.Entry(); e.set_text(t); e.set_placeholder_text('Hint'); return e
def sw2(): s = Gtk.StackSwitcher(); st = Gtk.Stack(); st.add_titled(Gtk.Label(label='a'), 'a', 'One'); st.add_titled(Gtk.Label(label='b'), 'b', 'Two'); st.show_all(); s.set_stack(st); s._s = st; return s
def vol(): return Gtk.VolumeButton()
def exp(): return Gtk.Expander(label='Expander')
kinds = [('button', lambda: Gtk.Button(label='Button')), ('primary', lambda: cls(Gtk.Button(label='OK'), 'suggested-action')), ('danger', lambda: cls(Gtk.Button(label='Delete'), 'destructive-action')),
 ('flat', flat), ('toggle', tog), ('icon', lambda: Gtk.Button.new_from_icon_name('folder-open', 4)), ('MenuButton', lambda: Gtk.MenuButton(label='Menu', popover=Gtk.Popover())), ('linked', linked), ('StackSwitcher', sw2),
 ('link', lambda: Gtk.LinkButton(uri='x:', label='Link')), ('check', lambda: chk('Check box', False)), ('check+', lambda: chk('Check box', True)), ('mixed', inc), ('radio', lambda: radio(False)), ('radio+', lambda: radio(True)),
 ('switch', lambda: sw(False)), ('switch+', lambda: sw(True)), ('field', ent), ('field with text', lambda: ent('Text')), ('search', lambda: Gtk.SearchEntry()), ('spin', lambda: Gtk.SpinButton.new_with_range(0, 9, 1)),
 ('combo', combo), ('combo with field', lambda: combo(True)), ('file', lambda: Gtk.FileChooserButton(title='x')), ('colour', Gtk.ColorButton), ('font', Gtk.FontButton), ('slider', lambda: Gtk.Scale.new_with_range(0, 0, 9, 1)),
 ('progress', lambda: Gtk.ProgressBar(fraction=.4)), ('level', lambda: Gtk.LevelBar(value=.5)), ('expander', exp), ('tabs', nb), ('list', lb), ('FlowBox', fb), ('TreeView', tv), ('IconView', iv), ('TextView', txt), ('toolbar', toolb), ('menu', mbar), ('volume', vol), ('calendar', cal)]
half = sys.argv[2] if len(sys.argv) > 2 else 'a'
kinds = kinds[:20] if half == 'a' else kinds[20:]
states = [('normal', 0), ('hover', S.PRELIGHT), ('pressed', S.PRELIGHT | S.ACTIVE), ('focus', 'f'), ('disabled', 'd'), ('no focus', S.BACKDROP), ('selected+focus', 's')]
win = Gtk.Window(title='States'); win.set_default_size(1700, 860); grid = Gtk.Grid(column_spacing=0, row_spacing=0); sc = Gtk.ScrolledWindow(); sc.add(grid); win.add(sc)
cells = []
def leaves(w):
    yield w
    if isinstance(w, Gtk.Container):
        for c in w.get_children(): yield from leaves(c)
for y, (n, mk) in enumerate(kinds):
    for x, (sn, st) in enumerate(states):
        b = Gtk.Box(); b.set_size_request(W, 180 if n == 'calendar' else H if n in ('tabs','IconView') else 40); w = mk(); w.set_valign(Gtk.Align.CENTER); w.set_margin_start(10); w.set_margin_end(10); b.pack_start(w, n in ('slider','progress','level','check','list','FlowBox','TreeView','TextView'), True, 0); grid.attach(b, x, y, 1, 1); cells.append((b, w, st)); st == 'd' and w.set_sensitive(False)
win.show_all()
def focusable(w):
    for c in leaves(w):
        if c.get_can_focus() and c.get_mapped(): return c
def shot():
    head, side = 24, 120
    total = grid.get_allocated_height(); out = cairo.ImageSurface(0, side + W * len(states), head + total); cr = cairo.Context(out)
    ctx = win.get_style_context(); Gtk.render_background(ctx, cr, 0, 0, out.get_width(), out.get_height()); fg = ctx.get_color(S.NORMAL)
    Gdk.cairo_set_source_rgba(cr, fg); cr.set_font_size(13)
    for x, (sn, _) in enumerate(states): cr.move_to(side + x * W + 10, 16); cr.show_text(sn)
    for i, (b, w, st) in enumerate(cells):
        x, y = i % len(states), i // len(states); a = b.get_allocation()
        if st == 'f' or st == 's':
            f = w
            if isinstance(w, (Gtk.TreeView,)) and st == 'f': w.get_selection().unselect_all()
            win.set_focus(None); w.child_focus(Gtk.DirectionType.TAB_FORWARD)
            if st == 's':
                if isinstance(w, Gtk.TreeView): w.set_cursor(Gtk.TreePath(0)); w.get_selection().select_path(0)
                elif isinstance(w, Gtk.ListBox): w.select_row(w.get_row_at_index(0))
                elif isinstance(w, Gtk.FlowBox): w.select_child(w.get_child_at_index(0))
                elif isinstance(w, Gtk.IconView): w.select_path(Gtk.TreePath(0))
            win.set_focus_visible(True)
        elif st == 'd': w.set_sensitive(False)
        elif st:
            for c in leaves(w): c.set_state_flags(st, False)
        while Gtk.events_pending(): Gtk.main_iteration()
        cr.save(); cr.translate(side + a.x, head + a.y); cr.rectangle(0, 0, a.width, a.height); cr.clip(); b.draw(cr); cr.restore()
        if x == 0: Gdk.cairo_set_source_rgba(cr, fg); cr.move_to(4, head + a.y + a.height / 2 + 4); cr.show_text(kinds[y][0])
    out.write_to_png(sys.argv[1]); Gtk.main_quit()
Gtk.Settings.get_default().set_property('gtk-enable-animations', False)
GLib.timeout_add(1500, shot); GLib.timeout_add(20000, Gtk.main_quit); Gtk.main()
