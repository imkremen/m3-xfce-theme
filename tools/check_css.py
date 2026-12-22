"""Parse theme CSS with the installed GTK libraries and, for GTK 3, render sample widgets.

Usage: python3 tools/check_css.py 3|4 gtk.css [preview.png]
Needs only the GTK shared libraries and a display, not PyGObject.
"""
import ctypes as C
import os
import sys
import tempfile

version, path = sys.argv[1], os.path.abspath(sys.argv[2])
if len(sys.argv) > 3:
    # Load the theme by name so that nothing from Adwaita shows through.
    data = tempfile.mkdtemp()
    os.mkdir(f"{data}/themes")
    os.symlink(os.path.dirname(os.path.dirname(path)), f"{data}/themes/Preview")
    os.environ.update(XDG_DATA_HOME=data, GTK_THEME="Preview")
gtk = C.CDLL("libgtk-3.so.0" if version == "3" else "libgtk-4.so.1")
gobject = C.CDLL("libgobject-2.0.so.0")
P = C.c_void_p


class GError(C.Structure):
    _fields_ = [("domain", C.c_uint32), ("code", C.c_int), ("message", C.c_char_p)]


def call(name, *args, res=P, lib=gtk):
    f = getattr(lib, name)
    f.restype = res
    return f(*args)


errors = []


@C.CFUNCTYPE(None, P, P, C.POINTER(GError), P)
def on_error(provider, section, error, data):
    line_of = "gtk_css_section_get_start_line" if version == "3" else None
    line = call(line_of, P(section), res=C.c_uint) + 1 if line_of else "?"
    errors.append(f"{line}: {error.contents.message.decode()}")


ok = call("gtk_init_check", None, None, res=C.c_int) if version == "3" else call("gtk_init_check", res=C.c_int)
if not ok:
    sys.exit("no display")
provider = P(call("gtk_css_provider_new"))
gobject.g_signal_connect_data.argtypes = [P, C.c_char_p, P, P, P, C.c_int]
gobject.g_signal_connect_data(provider, b"parsing-error", C.cast(on_error, P), None, None, 0)
if version == "3":
    call("gtk_css_provider_load_from_path", provider, path.encode(), None, res=C.c_int)
else:
    call("gtk_css_provider_load_from_path", provider, path.encode(), res=None)
for e in errors:
    print(e)
print(f"GTK {version}: {len(errors)} errors in {sys.argv[2]}")

if version == "3" and len(sys.argv) > 3:
    cairo = C.CDLL("libcairo.so.2")
    settings = P(call("gtk_settings_get_default"))
    gobject.g_object_set(settings, b"gtk-font-name", b"Roboto 10", None)
    gobject.g_object_set(settings, b"gtk-enable-animations", C.c_int(0), None)

    def ctx(w, *classes):
        for k in classes:
            call("gtk_style_context_add_class", P(call("gtk_widget_get_style_context", w)), k.encode(), res=None)
        return w

    def add(box, w):
        call("gtk_box_pack_start", box, w, 0, 0, 0, res=None)
        call("gtk_widget_set_valign", w, 3, res=None)
        return w

    def new(name, *a):
        return P(call(name, *a))

    PRELIGHT, ACTIVE, INSENSITIVE = 2, 1, 8
    window = new("gtk_offscreen_window_new")
    column = ctx(new("gtk_box_new", 1, 8), "background")
    call("gtk_container_set_border_width", column, 20, res=None)
    call("gtk_container_add", window, column, res=None)
    measured = []

    def row(label, make):
        line = new("gtk_box_new", 0, 14)
        call("gtk_box_pack_start", column, line, 0, 0, 0, res=None)
        text = add(line, new("gtk_label_new", label.encode()))
        call("gtk_widget_set_size_request", text, 90, -1, res=None)
        for flag in (0, PRELIGHT, ACTIVE, INSENSITIVE):
            w = add(line, make())
            if flag:
                call("gtk_widget_set_state_flags", w, flag, 0, res=None)
                if flag == INSENSITIVE:
                    call("gtk_widget_set_sensitive", w, 0, res=None)
            if flag == 0:
                measured.append((label, w))

    def button(*classes):
        return lambda: ctx(new("gtk_button_new_with_label", "Кнопка".encode()), *classes)

    def toggled(name):
        def make():
            w = new(name, None) if "radio" in name else new(name)
            call("gtk_toggle_button_set_active", w, 1, res=None)
            return w
        return make

    def entry():
        w = new("gtk_entry_new")
        call("gtk_entry_set_text", w, "Текст".encode(), res=None)
        call("gtk_entry_set_width_chars", w, 8, res=None)
        return w

    def switch(on):
        def make():
            w = new("gtk_switch_new")
            call("gtk_switch_set_state", w, on, res=None)
            call("gtk_switch_set_active", w, on, res=None)
            return w
        return make

    def scale():
        gtk.gtk_scale_new_with_range.argtypes = [C.c_int, C.c_double, C.c_double, C.c_double]
        w = P(call("gtk_scale_new_with_range", 0, 0.0, 100.0, 1.0))
        gtk.gtk_range_set_value.argtypes = [P, C.c_double]
        gtk.gtk_range_set_value(w, 60.0)
        call("gtk_scale_set_draw_value", w, 0, res=None)
        call("gtk_widget_set_size_request", w, 90, -1, res=None)
        return w

    def progress():
        w = new("gtk_progress_bar_new")
        gtk.gtk_progress_bar_set_fraction.argtypes = [P, C.c_double]
        gtk.gtk_progress_bar_set_fraction(w, 0.45)
        call("gtk_widget_set_size_request", w, 90, -1, res=None)
        return w

    row("primary", button("suggested-action"))
    row("tonal", button())
    row("outlined", button("outlined"))
    row("flat", button("flat"))
    row("danger", button("destructive-action"))
    row("entry", entry)
    row("check", toggled("gtk_check_button_new"))
    row("check off", lambda: new("gtk_check_button_new"))
    row("radio", toggled("gtk_radio_button_new"))
    row("switch", switch(1))
    row("switch off", switch(0))
    row("scale", scale)
    row("progress", progress)

    def task(active):
        def make():
            panel = ctx(new("gtk_box_new", 0, 0), "xfce4-panel", "background")
            tasks = ctx(new("gtk_box_new", 0, 0), "tasklist")
            w = new("gtk_toggle_button_new_with_label", "Файли".encode())
            call("gtk_toggle_button_set_active", w, active, res=None)
            call("gtk_container_add", tasks, w, res=None)
            call("gtk_container_add", panel, tasks, res=None)
            return panel
        return make

    row("task on", task(1))
    row("task", task(0))
    call("gtk_widget_show_all", window, res=None)
    for _ in range(300):
        while call("gtk_events_pending", res=C.c_int):
            call("gtk_main_iteration", res=C.c_int)
    for label, w in measured:
        print(f"  {label}: {call('gtk_widget_get_allocated_width', w, res=C.c_int)}x{call('gtk_widget_get_allocated_height', w, res=C.c_int)}")
    surface = P(call("gtk_offscreen_window_get_surface", window))
    call("cairo_surface_write_to_png", surface, os.path.abspath(sys.argv[3]).encode(), res=C.c_int, lib=cairo)

sys.exit(1 if errors else 0)
