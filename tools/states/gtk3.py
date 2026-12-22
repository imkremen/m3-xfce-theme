"""Contact sheet: every GTK 3 widget in every state. Usage: gtk3.py OUT.png [a|b]"""
import sys, cairo, gi
gi.require_version('Gtk', '3.0')
from gi.repository import Gtk, GLib, Gdk
S = Gtk.StateFlags
W, H = 230, 62
def tv():
    m = Gtk.ListStore(bool, str)
    for r in ((True, 'Рядок'),): m.append(r)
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
    for x in 'АБ': n.append_page(Gtk.Label(label=x), Gtk.Label(label='Вкл ' + x))
    return n
def combo(entry=False):
    c = Gtk.ComboBoxText.new_with_entry() if entry else Gtk.ComboBoxText()
    c.append_text('Вибір'); c.set_active(0); return c
def inc():
    c = Gtk.CheckButton(label='Частково'); c.set_inconsistent(True); return c
def tog(): b = Gtk.ToggleButton(label='Увімкнено'); b.set_active(True); return b
def flat(): b = Gtk.Button(label='Плаский'); b.set_relief(Gtk.ReliefStyle.NONE); return b
def cls(b, *c):
    for x in c: b.get_style_context().add_class(x)
    return b
def linked():
    b = Gtk.Box(); cls(b, 'linked')
    for x in ('Один', 'Два'): b.add(Gtk.ToggleButton(label=x))
    b.get_children()[0].set_active(True); return b
def toolb(): 
    t = Gtk.Toolbar(); t.insert(Gtk.ToolButton(icon_name='document-open', label='Відкрити'), 0); t.insert(Gtk.ToggleToolButton(icon_name='edit-find'), 1); return t
def mbar():
    m = Gtk.MenuBar(); m.append(Gtk.MenuItem(label='Файл')); m.append(Gtk.MenuItem(label='Зміни')); return m
def txt():
    t = Gtk.TextView(); t.set_size_request(-1, 24); t.get_buffer().set_text('TextView'); return t
def cal(): return Gtk.Calendar()
def chk(l, a): c = Gtk.CheckButton(label=l); c.set_active(a); return c
def radio(a):
    r = Gtk.RadioButton(label='Перемикач'); r2 = Gtk.RadioButton.new_from_widget(r); (r if a else r2).set_active(True); r._o = r2; return r
def sw(a): s = Gtk.Switch(); s.set_active(a); return s
def ent(t=''): e = Gtk.Entry(); e.set_text(t); e.set_placeholder_text('Підказка'); return e
def sw2(): s = Gtk.StackSwitcher(); st = Gtk.Stack(); st.add_titled(Gtk.Label(label='a'), 'a', 'Один'); st.add_titled(Gtk.Label(label='b'), 'b', 'Два'); st.show_all(); s.set_stack(st); s._s = st; return s
def vol(): return Gtk.VolumeButton()
def exp(): return Gtk.Expander(label='Розгортач')
kinds = [('кнопка', lambda: Gtk.Button(label='Кнопка')), ('основна', lambda: cls(Gtk.Button(label='Гаразд'), 'suggested-action')), ('небезпечна', lambda: cls(Gtk.Button(label='Вилучити'), 'destructive-action')),
 ('пласка', flat), ('перемикальна', tog), ('значок', lambda: Gtk.Button.new_from_icon_name('folder-open', 4)), ('MenuButton', lambda: Gtk.MenuButton(label='Меню', popover=Gtk.Popover())), ('linked', linked), ('StackSwitcher', sw2),
 ('посилання', lambda: Gtk.LinkButton(uri='x:', label='Посилання')), ('прапорець', lambda: chk('Прапорець', False)), ('прапорець+', lambda: chk('Прапорець', True)), ('частково', inc), ('radio', lambda: radio(False)), ('radio+', lambda: radio(True)),
 ('тумблер', lambda: sw(False)), ('тумблер+', lambda: sw(True)), ('поле', ent), ('поле з текстом', lambda: ent('Текст')), ('пошук', lambda: Gtk.SearchEntry()), ('лічильник', lambda: Gtk.SpinButton.new_with_range(0, 9, 1)),
 ('combo', combo), ('combo з полем', lambda: combo(True)), ('файл', lambda: Gtk.FileChooserButton(title='x')), ('колір', Gtk.ColorButton), ('шрифт', Gtk.FontButton), ('повзунок', lambda: Gtk.Scale.new_with_range(0, 0, 9, 1)),
 ('поступ', lambda: Gtk.ProgressBar(fraction=.4)), ('рівень', lambda: Gtk.LevelBar(value=.5)), ('розгортач', exp), ('вкладки', nb), ('список', lb), ('FlowBox', fb), ('TreeView', tv), ('IconView', iv), ('TextView', txt), ('toolbar', toolb), ('меню', mbar), ('гучність', vol), ('календар', cal)]
half = sys.argv[2] if len(sys.argv) > 2 else 'a'
kinds = kinds[:20] if half == 'a' else kinds[20:]
states = [('звичайний', 0), ('наведення', S.PRELIGHT), ('натиснуто', S.PRELIGHT | S.ACTIVE), ('фокус', 'f'), ('вимкнено', 'd'), ('без фокуса', S.BACKDROP), ('виділено+фокус', 's')]
win = Gtk.Window(title='Стани'); win.set_default_size(1700, 860); grid = Gtk.Grid(column_spacing=0, row_spacing=0); sc = Gtk.ScrolledWindow(); sc.add(grid); win.add(sc)
cells = []
def leaves(w):
    yield w
    if isinstance(w, Gtk.Container):
        for c in w.get_children(): yield from leaves(c)
for y, (n, mk) in enumerate(kinds):
    for x, (sn, st) in enumerate(states):
        b = Gtk.Box(); b.set_size_request(W, 180 if n == 'календар' else H if n in ('вкладки','IconView') else 40); w = mk(); w.set_valign(Gtk.Align.CENTER); w.set_margin_start(10); w.set_margin_end(10); b.pack_start(w, n in ('повзунок','поступ','рівень','прапорець','список','FlowBox','TreeView','TextView'), True, 0); grid.attach(b, x, y, 1, 1); cells.append((b, w, st)); st == 'd' and w.set_sensitive(False)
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
