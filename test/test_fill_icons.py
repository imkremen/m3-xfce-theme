"""fill-icons.py with a small theme, a small Papirus and a few programs of its own; nothing of this computer is read."""
import contextlib
import importlib.util
import io
import json
import os
import shutil
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PIXEL = b'\x89PNG\r\n\x1a\n and the rest'
DRAWING = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d"><path d="M1 1h2" id="%s"/></svg>'
RULES = {
    'tile': '<svg>tile %s</svg>', 'small': '<svg>small %s</svg>', 'line': '<svg stroke="#111111">line %s</svg>',
    'outlines': {'terminal': '<svg>our small terminal</svg>'},
    'mono': {'logo': '<svg>mono %s</svg>', 'line': '<svg stroke="#222222">mono line %s</svg>', 'outlines': {'terminal': '<svg>our large terminal</svg>'}},
    'documents': [['^image-', 'image-x-generic'], ['', 'text-x-generic']],
}


def read(path):
    with open(path, encoding='utf-8') as file:
        return file.read()


class FillIcons(unittest.TestCase):
    def setUp(self):
        self.base = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.base)
        spec = importlib.util.spec_from_file_location('fill_icons', f'{ROOT}/tools/fill-icons.py')
        self.script = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.script)
        self.icons, self.share = f'{self.base}/icons', f'{self.base}/share'
        self.script.ICONS, self.script.PIXMAPS = self.icons, f'{self.base}/pixmaps'
        self.script.SHARES, self.script.SETTINGS = [self.share], f'{self.base}/settings'
        self.theme = f'{self.base}/theme'
        for name in ('places/folder', 'places/folder-music', 'mimetypes/text-x-generic', 'mimetypes/image-x-generic',
                     'apps/preferences-system', 'apps/multimedia-audio-player', 'apps/files'):
            for size in ('small', 'scalable'):
                self.write(f'{self.theme}/v1/{size}/{name}.svg', f'{size} {name}')
        self.write(f'{self.theme}/v1/scalable/actions/go-up.svg', 'go-up')
        for size in ('16', '24', '48'):
            self.write(f'{self.theme}/v1/symbolic/{size}/go-up-symbolic.symbolic.png', 'go-up')
        self.write(f'{self.theme}/index.theme', '[Icon Theme]\nInherits=Papirus-Dark,hicolor\nDirectories=v1/small/apps,v1/scalable/apps\n')
        self.write(f'{self.theme}/fill.json', json.dumps(RULES))
        self.write(f'{self.theme}/links.json', json.dumps({'scalable/apps/file-manager.svg': 'files.svg'}))
        # The script goes through this folder even if nothing in it is missing from the theme.
        self.papirus('16x16/symbolic/actions/go-up-symbolic')

    def write(self, path, data):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as file:
            file.write(data if isinstance(data, bytes) else data.encode())

    def papirus(self, name, link=None):
        path = f'{self.icons}/Papirus/{name}.svg'
        if link:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            os.symlink(f'{link}.svg', path)
        else:
            self.write(path, DRAWING % (48, 48, os.path.basename(name)))

    def program(self, icon, categories=''):
        self.write(f'{self.share}/applications/{os.path.basename(icon)}.desktop', f'[Desktop Entry]\nIcon={icon}\nCategories={categories}\n')

    def fill(self):
        with contextlib.redirect_stdout(io.StringIO()) as said:
            self.script.complete(self.theme)
        return said.getvalue()

    def icon(self, name, size='scalable', context='apps'):
        path = f'{self.theme}/v1/{size}/{context}/{name}.svg'
        return read(path) if os.path.exists(path) else None

    def test_names_that_share_a_drawing_are_linked(self):
        self.fill()
        self.assertEqual(self.icon('file-manager'), 'scalable apps/files')

    def test_places_take_the_nearest_drawing(self):
        for name in ('folder-blue-music', 'folder-unheard-of'):
            self.papirus(f'48x48/places/{name}')
        self.papirus('48x48/places/my-songs', link='folder-music')
        self.fill()
        self.assertEqual(self.icon('folder-blue-music', context='places'), 'scalable places/folder-music')
        self.assertEqual(self.icon('folder-unheard-of', context='places'), 'scalable places/folder')
        self.assertEqual(self.icon('my-songs', 'small', 'places'), 'small places/folder-music')

    def test_documents_follow_the_first_rule_that_fits(self):
        for name in ('image-odd', 'application-odd'):
            self.papirus(f'48x48/mimetypes/{name}')
        self.fill()
        self.assertEqual(self.icon('image-odd', context='mimetypes'), 'scalable mimetypes/image-x-generic')
        self.assertEqual(self.icon('application-odd', context='mimetypes'), 'scalable mimetypes/text-x-generic')

    def test_settings_share_one_drawing(self):
        self.papirus('48x48/apps/preferences-odd')
        self.fill()
        self.assertEqual(self.icon('preferences-odd'), 'scalable apps/preferences-system')

    def test_a_logo_gets_the_tile_in_one_colour_unless_asked_otherwise(self):
        self.papirus('48x48/apps/odd-program')
        self.papirus('64x64/apps/odd-program')
        self.fill()
        self.assertRegex(self.icon('odd-program'), '^<svg>mono <g .*id="odd-program"')
        self.assertRegex(self.icon('odd-program', 'small'), '^<svg>small <g ')
        self.assertEqual(read(f'{self.theme}/logos'), 'mono\n')

    def test_a_logo_in_full_colour(self):
        self.write(f'{self.base}/settings/logos', 'color\n')
        self.papirus('48x48/apps/odd-program')
        self.papirus('48x48/apps/terminal')
        self.fill()
        self.assertRegex(self.icon('odd-program'), '^<svg>tile <g ')
        self.assertRegex(self.icon('terminal'), '^<svg>tile <g ')
        self.assertEqual(self.icon('terminal', 'small'), '<svg>our small terminal</svg>')
        self.assertEqual(read(f'{self.theme}/logos'), 'color\n')

    def test_an_outline_of_ours_comes_before_the_logo(self):
        self.papirus('48x48/apps/terminal')
        self.papirus('48x48/apps/other-terminal', link='terminal')
        self.fill()
        self.assertEqual(self.icon('terminal'), '<svg>our large terminal</svg>')
        self.assertEqual(self.icon('other-terminal'), '<svg>our large terminal</svg>')

    def test_the_tray_drawing_of_papirus_is_copied(self):
        self.papirus('48x48/apps/odd-program')
        self.write(f'{self.icons}/Papirus-Dark/24x24/panel/odd-program.svg', 'tray')
        self.fill()
        self.assertEqual(self.icon('odd-program', 'small'), 'tray')
        self.assertFalse(os.path.islink(f'{self.theme}/v1/small/apps/odd-program.svg'))

    def test_installed_programs(self):
        self.program('odd-player', 'AudioVideo;Audio;')
        self.program('odd-thing')
        self.program('/opt/thing/logo.png')
        self.program('no-picture')
        self.write(f'{self.share}/icons/hicolor/48x48/apps/odd-player.png', PIXEL)
        self.write(f'{self.share}/icons/hicolor/48x48/apps/odd-player-tray.png', PIXEL)
        self.write(f'{self.share}/icons/hicolor/16x16/apps/odd-thing.png', b'small and broken')
        self.write(f'{self.share}/icons/hicolor/scalable/apps/odd-thing.svg', DRAWING % (24, 12, 'thing'))
        said = self.fill()
        # Without an outline a program gets the drawing of what it is for.
        self.assertEqual(self.icon('odd-player'), 'scalable apps/multimedia-audio-player')
        self.assertEqual(self.icon('odd-player-tray'), 'scalable apps/multimedia-audio-player')
        self.assertIn('id="thing"', self.icon('odd-thing'))
        self.assertIn('/opt/thing/logo.png, no-picture', said)

    def test_symbolic_names_of_papirus(self):
        self.papirus('16x16/symbolic/actions/up-symbolic', link='go-up-symbolic')
        self.papirus('16x16/symbolic/actions/odd-symbolic')
        said = self.fill()
        self.assertEqual(read(f'{self.theme}/v1/symbolic/24/up-symbolic.symbolic.png'), 'go-up')
        self.assertIn('symbolic icons without our drawing: odd\n', said)

    def test_a_second_run_adds_nothing(self):
        self.papirus('48x48/apps/odd-program')
        self.papirus('48x48/places/folder-unheard-of')
        self.program('odd-thing')
        self.write(f'{self.share}/icons/hicolor/scalable/apps/odd-thing.svg', DRAWING % (24, 24, 'thing'))
        self.assertNotIn('icons: 0 added', self.fill())
        self.assertIn('icons: 0 added', self.fill())

    def test_names_come_in_the_same_order_every_time(self):
        # A set would give another file and other links to it on each run, and apply.sh would switch the theme again.
        for name in ('hp_logo', 'hplip', 'hp-logo', 'assistant-qt6', 'qtassistant'):
            self.papirus(f'48x48/apps/{name}')
        self.assertEqual(self.script.names(f'{self.icons}/Papirus/48x48/apps'), ['assistant-qt6', 'hp-logo', 'hp_logo', 'hplip', 'qtassistant'])

    def test_without_papirus(self):
        shutil.rmtree(self.icons)
        self.program('odd-thing')
        self.write(f'{self.share}/icons/hicolor/scalable/apps/odd-thing.svg', DRAWING % (24, 24, 'thing'))
        self.fill()
        self.assertIn('id="thing"', self.icon('odd-thing'))

    def test_a_drawing_is_centred_and_30_px_large(self):
        path = f'{self.base}/one.svg'
        self.write(path, DRAWING % (60, 30, 'one'))
        self.assertIn('translate(9.000 16.500) scale(0.50000)', self.script.inline(path))
        for broken in ('<svg viewBox="0 0 0 0"></svg>', '<svg></svg>', 'nothing', '<!ENTITY a "b"><svg viewBox="0 0 1 1"></svg>'):
            self.write(path, broken)
            self.assertIsNone(self.script.inline(path))


if __name__ == '__main__':
    unittest.main()
