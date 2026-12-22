"""Widgets of GTK 2 in their states, saved as a picture: gtk2.py FILE

Python has no GTK 2 any more, so this calls the library itself.
"""
import ctypes
import sys
from ctypes import c_char_p, c_double, c_int, c_void_p

try:
    gtk = ctypes.CDLL('libgtk-x11-2.0.so.0')
except OSError as error:
    print(error, file=sys.stderr)
    sys.exit(77)
pixbuf = ctypes.CDLL('libgdk_pixbuf-2.0.so.0')


def call(name, *values, lib=gtk):
    """Every function here takes pointers, texts, whole numbers and fractions, and returns a pointer or a number."""
    function = getattr(lib, name)
    function.restype = c_void_p
    kinds = {bytes: c_char_p, int: c_int, float: c_double, type(None): c_void_p}
    return function(*(value if isinstance(value, ctypes._SimpleCData) else kinds[type(value)](value) for value in values))


def new(name, *values):
    return c_void_p(call(name, *values))


def fraction():
    bar = new('gtk_progress_bar_new')
    call('gtk_progress_bar_set_fraction', bar, 0.4)
    call('gtk_widget_set_size_request', bar, 90, -1)
    return bar


def scale():
    made = new('gtk_hscale_new_with_range', 0.0, 100.0, 1.0)
    call('gtk_range_set_value', made, 40.0)
    call('gtk_scale_set_draw_value', made, 0)
    call('gtk_widget_set_size_request', made, 90, -1)
    return made


def entry():
    made = new('gtk_entry_new')
    call('gtk_entry_set_text', made, b'Field')
    call('gtk_entry_set_width_chars', made, 8)
    return made


def combo():
    made = new('gtk_combo_box_text_new')
    call('gtk_combo_box_text_append_text', made, b'Choice')
    call('gtk_combo_box_set_active', made, 0)
    return made


def ticked(kind, *values):
    made = new(kind, *values)
    call('gtk_toggle_button_set_active', made, 1)
    return made


def scrollbar():
    made = new('gtk_hscrollbar_new', c_void_p(call('gtk_adjustment_new', 20.0, 0.0, 100.0, 1.0, 10.0, 30.0)))
    call('gtk_widget_set_size_request', made, 90, -1)
    return made


def notebook():
    book = new('gtk_notebook_new')
    for text in (b'First', b'Second', b'Third'):
        call('gtk_notebook_append_page', book, new('gtk_label_new', text), new('gtk_label_new', text))
    return book


def menu_bar():
    bar = new('gtk_menu_bar_new')
    for text in (b'File', b'Edit'):
        call('gtk_menu_shell_append', bar, new('gtk_menu_item_new_with_label', text))
    return bar


SMALL = [
    lambda: new('gtk_button_new_with_label', b'Button'),
    lambda: ticked('gtk_toggle_button_new_with_label', b'Toggle'),
    lambda: new('gtk_check_button_new_with_label', b'Check'),
    lambda: ticked('gtk_check_button_new_with_label', b'Check'),
    lambda: new('gtk_radio_button_new_with_label', None, b'Radio'),
    entry, lambda: new('gtk_spin_button_new_with_range', 0.0, 10.0, 1.0), combo, scale, scrollbar, fraction, notebook, menu_bar,
    lambda: new('gtk_frame_new', b'Frame'),
]


def settle():
    while call('gtk_events_pending'):
        call('gtk_main_iteration')


def main():
    call('gtk_init', None, None)
    window = new('gtk_offscreen_window_new')
    table = new('gtk_table_new', len(SMALL), 5, 0)
    call('gtk_table_set_row_spacings', table, 8)
    call('gtk_table_set_col_spacings', table, 12)
    call('gtk_container_set_border_width', table, 16)
    call('gtk_container_add', window, table)
    states = []
    for y, make in enumerate(SMALL):
        # Normal, pressed, under the pointer, selected, disabled: the numbers of GtkStateType.
        for state in range(5):
            widget = make()
            states.append((widget, state))
            call('gtk_table_attach_defaults', table, widget, state, state + 1, y, y + 1)
    call('gtk_widget_show_all', window)
    settle()
    for widget, state in states:
        if state == 4:
            call('gtk_widget_set_sensitive', widget, 0)
        else:
            call('gtk_widget_set_state', widget, state)
    settle()
    picture = c_void_p(call('gtk_offscreen_window_get_pixbuf', window))
    if not call('gdk_pixbuf_savev', picture, sys.argv[1].encode(), b'png', None, None, None, lib=pixbuf):
        sys.exit('the picture was not saved')


main()
