"""Window with GTK 4 widgets in every state. Usage: gtk4.py a|b SECONDS"""
import sys, gi
gi.require_version('Gtk', '4.0')
from gi.repository import Gtk, GLib, Graphene, Gdk, Gsk
S = Gtk.StateFlags
def chk(a, i=False): c = Gtk.CheckButton(label='Прапорець'); c.set_active(a); c.set_inconsistent(i); return c
def rad(a): c = Gtk.CheckButton(label='Перемикач'); o = Gtk.CheckButton(); c._o = o; c.set_group(o); c.set_active(a); return c
def cls(b, *c): [b.add_css_class(x) for x in c]; return b
def linked():
    b = cls(Gtk.Box(), 'linked')
    for i, x in enumerate(('Один', 'Два')): t = Gtk.ToggleButton(label=x); t.set_active(i == 0); b.append(t)
    return b
def lb(): l = Gtk.ListBox(); l.append(Gtk.Label(label='ListBox')); return l
def fb(): l = Gtk.FlowBox(); l.append(Gtk.Label(label='FlowBox')); return l
def nb():
    n = Gtk.Notebook(); [n.append_page(Gtk.Label(label=x), Gtk.Label(label='Вкл ' + x)) for x in 'АБ']; return n
def cbt(): c = Gtk.ComboBoxText.new_with_entry(); c.append_text('Вибір'); c.set_active(0); return c
def ent(t): e = Gtk.Entry(text=t, placeholder_text='Підказка'); return e
def lv():
    f = Gtk.SignalListItemFactory(); f.connect('bind', lambda _, i: i.set_child(Gtk.Label(label=i.get_item().get_string()))); return Gtk.ListView(model=Gtk.SingleSelection(model=Gtk.StringList.new(['Рядок'])), factory=f)
kinds = [('кнопка', lambda: Gtk.Button(label='Кнопка')), ('основна', lambda: cls(Gtk.Button(label='Гаразд'), 'suggested-action')), ('пласка', lambda: cls(Gtk.Button(label='Плаский'), 'flat')), ('значок', lambda: Gtk.Button(icon_name='folder-open-symbolic')), ('linked', linked), ('посилання', lambda: Gtk.LinkButton(uri='x:', label='Посилання')),
 ('прапорець', lambda: chk(False)), ('прапорець+', lambda: chk(True)), ('частково', lambda: chk(False, True)), ('radio', lambda: rad(False)), ('radio+', lambda: rad(True)), ('тумблер', lambda: Gtk.Switch()), ('тумблер+', lambda: Gtk.Switch(active=True)), ('поле', lambda: ent('')), ('поле з текстом', lambda: ent('Текст')), ('лічильник', lambda: Gtk.SpinButton.new_with_range(0, 9, 1)),
 ('dropdown', lambda: Gtk.DropDown.new_from_strings(['Вибір'])), ('MenuButton', lambda: Gtk.MenuButton(label='Меню', popover=Gtk.Popover())), ('combo з полем', cbt), ('повзунок', lambda: Gtk.Scale.new_with_range(0, 0, 9, 1)), ('розгортач', lambda: Gtk.Expander(label='Розгортач')), ('вкладки', nb), ('список', lb), ('FlowBox', fb), ('ListView', lv)]
half = sys.argv[1]; kinds = kinds[:13] if half == 'a' else kinds[13:]
states = [('звичайний', 0), ('наведення', S.PRELIGHT), ('фокус', 'f'), ('вимкнено', 'd')]
def leaves(w):
    yield w
    c = w.get_first_child()
    while c: yield from leaves(c); c = c.get_next_sibling()
cells = []
def act(app):
    win = Gtk.ApplicationWindow(application=app, title='GTK 4 ' + half); g = Gtk.Grid(column_spacing=16, row_spacing=14, margin_start=12, margin_top=12); 
    for x, (n, _) in enumerate(states): g.attach(Gtk.Label(label=n, xalign=0), x + 1, 0, 1, 1)
    for y, (n, mk) in enumerate(kinds):
        g.attach(Gtk.Label(label=n, xalign=0), 0, y + 1, 1, 1)
        for x, (_, st) in enumerate(states):
            b = Gtk.Box(); b.set_size_request(230, 30); w = mk(); w.set_valign(3); w.set_hexpand(n in ('повзунок', 'прапорець', 'список', 'FlowBox', 'ListView')); b.append(w); 
            if st == 'd': w.set_sensitive(False)
            elif st == S.PRELIGHT: [c.set_state_flags(st, False) for c in leaves(w)]
            if st == 'f':
                p = Gtk.Picture(); p.set_can_shrink(False); p.set_halign(1); o = Gtk.Overlay(); cells.append((w, b, p)); g.attach(b, x + 1, y + 1, 1, 1)
            else: g.attach(b, x + 1, y + 1, 1, 1)
    win.set_child(g); win.present()
    # Only one widget can have focus, so each focused cell is replaced by its snapshot.
    def step(i):
        if i: 
            w, b, p = cells[i - 1]; r = b.compute_bounds(g)[1]; s = Gtk.Snapshot(); Gtk.Widget.do_snapshot if 0 else None
            pw = Gtk.WidgetPaintable(widget=g); pw.snapshot(s, g.get_width(), g.get_height()); node = s.to_node()
            box = Graphene.Rect().init(r.get_x() - 6, r.get_y() - 6, r.get_width() + 6, r.get_height() + 12)
            t = win.get_renderer().render_texture(node, box); shots.append((t, r))
        if i < len(cells):
            w = cells[i][0]; w.child_focus(0); win.set_focus_visible(True); GLib.timeout_add(90, step, i + 1)
        else:
            win.set_focus(None)
            ov = Gtk.Overlay(); win.set_child(None); ov.set_child(g); fx = Gtk.Fixed(); fx.set_can_target(False); ov.add_overlay(fx); win.set_child(ov)
            for t, r in shots: p = Gtk.Picture.new_for_paintable(t); p.set_can_shrink(False); fx.put(cls(p, 'x'), r.get_x() + 12 - 6, r.get_y() + 12 - 6)
            for w, b, p in cells: b.set_opacity(0)
        return False
    shots = []; GLib.timeout_add(900, step, 0); GLib.timeout_add(int(sys.argv[2]) * 1000, app.quit)
a = Gtk.Application(application_id='x.states' + half); a.connect('activate', act); a.run([])
