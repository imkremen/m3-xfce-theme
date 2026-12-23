"""Window frames, the menu and the window switcher that a real Openbox draws, saved as a picture: openbox.py FILE"""
import ctypes
import os
import shutil
import subprocess
import sys
import tempfile

try:
    import gi
    gi.require_version('Gdk', '3.0')
    gi.require_version('Gtk', '3.0')
    from gi.repository import Gdk, GdkPixbuf, GLib, Gtk
except (ImportError, ValueError) as error:
    print(error, file=sys.stderr)
    sys.exit(77)
if not shutil.which('openbox'):
    print('openbox is not installed', file=sys.stderr)
    sys.exit(77)
if not os.path.exists(f"{os.environ['HOME']}/.themes/{os.environ['THEME']}/openbox-3/themerc"):
    print('this version makes no frames for Openbox', file=sys.stderr)
    sys.exit(77)

FONTS = ''.join(f'<font place="{place}"><name>DejaVu Sans</name><size>10</size></font>' for place in (
    'ActiveWindow', 'InactiveWindow', 'MenuHeader', 'MenuItem', 'ActiveOnScreenDisplay', 'InactiveOnScreenDisplay'))
CONFIG = f"""<?xml version="1.0" encoding="UTF-8"?>
<openbox_config xmlns="http://openbox.org/3.4/rc">
<theme><name>{os.environ['THEME']}</name><titleLayout>LDSIMC</titleLayout>{FONTS}</theme>
<keyboard><keybind key="F9"><action name="ShowMenu"><menu>root-menu</menu></action></keybind>
<keybind key="A-F8"><action name="NextWindow"><bar>no</bar><raise>no</raise></action></keybind></keyboard>
<menu><file>MENU</file></menu>
</openbox_config>"""
MENU = """<?xml version="1.0" encoding="UTF-8"?>
<openbox_menu xmlns="http://openbox.org/3.4/menu"><menu id="root-menu" label="Menu">
<separator label="Programs"/><item label="Terminal"><action name="Reconfigure"/></item><item label="Files"><action name="Reconfigure"/></item>
<separator/><menu id="more" label="More"><item label="One"><action name="Reconfigure"/></item></menu>
</menu></openbox_menu>"""
WIDTH = 480


def settle(milliseconds=150):
    GLib.timeout_add(milliseconds, Gtk.main_quit)
    Gtk.main()


def drawn(x, y, width, height):
    """A part of the screen once it no longer changes: a busy computer needs longer."""
    last = None
    for _ in range(50):
        settle()
        picture = Gdk.pixbuf_get_from_window(Gdk.get_default_root_window(), x, y, width, height)
        if last and picture.get_pixels() == last.get_pixels():
            return picture
        last = picture
    sys.exit('the screen keeps changing')


def window(title, x, y):
    one = Gtk.Window(title=title, default_width=360, default_height=60, resizable=True)
    one.move(x, y)
    one.show_all()
    return one


def key(name, *held):
    """Presses a key and lets it go, as a keyboard would; `held` stay down until the returned function is called."""
    x, test = ctypes.CDLL('libX11.so.6'), ctypes.CDLL('libXtst.so.6')
    x.XOpenDisplay.restype = ctypes.c_void_p
    display = ctypes.c_void_p(x.XOpenDisplay(None))
    x.XStringToKeysym.restype = ctypes.c_ulong

    def move(one, down):
        test.XTestFakeKeyEvent(display, x.XKeysymToKeycode(display, ctypes.c_ulong(x.XStringToKeysym(one.encode()))), down, 0)
        x.XFlush(display)

    for one in (*held, name):
        move(one, 1)
    move(name, 0)
    settle()
    return lambda: [move(one, 0) for one in held]


def main():
    settings = Gtk.Settings.get_default()
    settings.props.gtk_enable_animations = False
    settings.props.gtk_xft_dpi = 96 * 1024
    screen = Gdk.Screen.get_default()
    mouse = Gdk.Display.get_default().get_default_seat().get_pointer()
    root = Gdk.get_default_root_window()
    with tempfile.TemporaryDirectory() as work:
        for name, text in (('rc.xml', CONFIG.replace('MENU', f'{work}/menu.xml')), ('menu.xml', MENU)):
            with open(f'{work}/{name}', 'w', encoding='utf-8') as file:
                file.write(text)
        mouse.warp(screen, 900, 600)
        manager = subprocess.Popen(['openbox', '--sm-disable', '--config-file', f'{work}/rc.xml'])
        try:
            for _ in range(100):
                settle(50)
                if screen.get_window_manager_name() == 'Openbox':
                    break
            else:
                sys.exit('openbox did not start')
            window('No focus', 20, 20)
            settle()
            front = window('Window', 20, 160)
            for _ in range(100):
                settle(50)
                if front.is_active():
                    break
            pictures = [drawn(0, 0, WIDTH, 280)]
            frame = front.get_window().get_frame_extents()
            for button in range(3):
                mouse.warp(screen, frame.x + frame.width - 16 - button * 24, frame.y + 16)
                pictures.append(drawn(0, frame.y - 4, WIDTH, 40))
            mouse.warp(screen, 600, 100)
            settle()
            key('F9')
            pictures.append(drawn(500, 60, WIDTH, 160))
            key('Escape')
            release = key('F8', 'Alt_L')
            pictures.append(drawn(root.get_width() // 2 - WIDTH // 2, root.get_height() // 2 - 60, WIDTH, 120))
            release()
        finally:
            manager.terminate()
            manager.wait()
    whole = GdkPixbuf.Pixbuf.new(GdkPixbuf.Colorspace.RGB, False, 8, WIDTH, sum(one.get_height() for one in pictures))
    y = 0
    for one in pictures:
        one.copy_area(0, 0, WIDTH, one.get_height(), whole, 0, y)
        y += one.get_height()
    whole.savev(sys.argv[1], 'png', [], [])


main()
