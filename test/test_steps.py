"""The steps of a theme and the journal, without apply.sh. The commands of the desktop are the stand-ins in test/bin."""
import json
import os
import shutil
import sys
import tempfile
import unittest
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../tools'))
sys.dont_write_bytecode = True
import journal  # noqa: E402
import steps  # noqa: E402

THEME = 'Blue-Dark-123456'


class Steps(unittest.TestCase):
    def setUp(self):
        self.home = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.home)
        for module, name, value in ((journal, 'HELPER', f'{self.home}/.local/share/onecoat'), (journal, 'JOURNAL', f'{self.home}/.local/share/onecoat/journal.json'), (steps, 'THEMES', f'{self.home}/.themes')):
            self.addCleanup(setattr, module, name, getattr(module, name))
            setattr(module, name, value)
        before = dict(os.environ)
        self.addCleanup(lambda: (os.environ.clear(), os.environ.update(before)))
        os.environ.update(HOME=self.home, STORE=f'{self.home}/.store', PATH=f'{HERE}/bin:{os.environ["PATH"]}', XDG_CURRENT_DESKTOP='XFCE')

    def theme(self, *wanted):
        os.makedirs(f'{self.home}/.themes/{THEME}', exist_ok=True)
        for name, text in (('theme.json', json.dumps({'format': 1, 'steps': [{'target': 'one', 'desktops': [], **step} for step in wanted]})), ('colours.json', '{}')):
            with open(f'{self.home}/.themes/{THEME}/{name}', 'w') as file:
                file.write(text)

    def test_a_file_that_was_replaced_halfway_is_still_ours(self):
        place, sources = '~/.config/kitty/themes/onecoat.conf', [f'{self.home}/{name}' for name in ('one', 'two')]
        for source in sources:
            with open(source, 'w') as file:
                file.write(source)
        journal.place('file', place, sources[0], 'terminal')
        with mock.patch.object(shutil, 'copyfile', side_effect=KeyboardInterrupt), self.assertRaises(KeyboardInterrupt):
            journal.place('file', place, sources[1], 'terminal')
        journal.undo()
        self.assertFalse(os.path.exists(f'{self.home}/.config'))
        self.assertFalse(os.path.exists(journal.JOURNAL))

    def test_a_theme_of_someone_else_cannot_touch_anything_but_the_look(self):
        for wrong in (
            {'do': 'xfconf', 'channel': 'xfce4-keyboard-shortcuts', 'property': '/commands/custom/a', 'value': 'sh'},
            {'do': 'xfconf', 'channel': 'xsettings', 'property': '/Net/ThemeName/../x', 'value': 'x'},
            {'do': 'gsettings', 'schema': 'org.gnome.settings-daemon.plugins.media-keys', 'key': 'custom-keybindings', 'value': '[]'},
            {'do': 'file', 'from': 'colours.json', 'to': 'config:autostart/x.desktop'},
            {'do': 'file', 'from': 'colours.json', 'to': 'data:onecoat/apply.sh'},
            {'do': 'file', 'from': 'colours.json', 'to': 'home:.profile'},
            {'do': 'file', 'from': '../../.ssh/key', 'to': 'data:onecoat/colours.json'},
            {'do': 'folder', 'from': '.', 'to': 'data:flatpak/extension/org.gtk.Gtk3theme.a/../3.22'},
            {'do': 'css', 'from': 'colours.json', 'to': 'config:gtk-4.0/gtk.css', 'beside': '../x.css'},
            {'do': 'adapter', 'name': 'sh', 'values': ['-c']},
            {'do': 'adapter', 'name': 'corners', 'values': ['$(id)']},
            {'do': 'run', 'command': 'id'},
            {'do': 'xfconf'},
        ):
            self.theme({'do': 'xfconf', 'channel': 'xsettings', 'property': '/Net/ThemeName', 'value': '{theme}'}, wrong)
            with self.assertRaises(ValueError, msg=str(wrong)):
                steps.apply(THEME, '', 'Papirus', False)
            self.assertIsNone(journal.current('xsettings', '/Net/ThemeName'), wrong)
        with self.assertRaises(ValueError):
            steps.load('../x')

    def test_a_theme_without_steps_says_what_to_do(self):
        os.makedirs(f'{self.home}/.themes/{THEME}')
        with open(f'{self.home}/.themes/{THEME}/theme.json', 'w') as file:
            file.write('{"format": 1}')
        with self.assertRaisesRegex(ValueError, 'make it again'):
            steps.load(THEME)

    def test_a_file_of_someone_else_stays(self):
        self.theme({'do': 'file', 'from': 'colours.json', 'to': 'config:gtk-4.0/other.css'})
        os.makedirs(f'{self.home}/.config/gtk-4.0')
        path = f'{self.home}/.config/gtk-4.0/other.css'
        with open(path, 'w') as file:
            file.write('theirs')
        steps.apply(THEME, '', '', False)
        journal.undo()
        with open(path) as file:
            self.assertEqual(file.read(), 'theirs')

    def test_an_undo_that_stopped_halfway_goes_on(self):
        for prop in ('/Net/ThemeName', '/Net/IconThemeName'):
            journal.put('xsettings', prop, 'string', 'Before')
            journal.set_value('xsettings', prop, 'string', 'Ours', 'one')
        real = journal.put

        def broken(channel, prop, kind, value):
            if prop == '/Net/ThemeName':
                raise OSError('the power went off')
            real(channel, prop, kind, value)
        journal.put = broken
        try:
            with self.assertRaises(OSError):
                journal.undo()
        finally:
            journal.put = real
        # The last change went back first, and its note is gone.
        self.assertEqual([name.split('\t')[1] for name in journal.read()], ['/Net/ThemeName'])
        self.assertEqual(journal.current('xsettings', '/Net/IconThemeName'), 'Before')
        journal.undo()
        self.assertEqual(journal.current('xsettings', '/Net/ThemeName'), 'Before')
        self.assertFalse(os.path.exists(journal.JOURNAL))

    def test_a_change_that_never_happened_is_not_undone(self):
        journal.put('xsettings', '/Net/ThemeName', 'string', 'Before')
        notes = {}
        journal.note(notes, 'xsettings', '/Net/ThemeName', 'string', 'Before', 'Ours', 'one')
        journal.write(notes)
        journal.undo()
        self.assertEqual(journal.current('xsettings', '/Net/ThemeName'), 'Before')


if __name__ == '__main__':
    unittest.main()
