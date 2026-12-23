"""apply.sh and restore.sh in an empty home folder. The commands of the desktop are the stand-ins in test/bin."""
import json
import os
import re
import shutil
import subprocess
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DARK, LIGHT = 'M3-Violet-Dark', 'M3-Violet-Light'
EARLIER = {
    'xsettings/Net/ThemeName': 'Greybird', 'xsettings/Net/IconThemeName': 'Papirus', 'xsettings/Gtk/MenuImages': 'true',
    'xfwm4/general/theme': 'Greybird', 'xfwm4/general/title_alignment': 'center', 'gsettings/color-scheme': 'default',
}

# The notes of version 0.3 about EARLIER.
NOTES = ('xsettings\t/Net/ThemeName\tstring\tGreybird\nxsettings\t/Net/IconThemeName\tstring\tPapirus\nxsettings\t/Gtk/MenuImages\tbool\ttrue\n'
         'xfwm4\t/general/theme\tstring\tGreybird\nxfwm4\t/general/title_alignment\tstring\tcenter\ngsettings\torg.gnome.desktop.interface color-scheme\tstring\tdefault\n')


def read(path):
    with open(path) as file:
        return file.read()


class Scripts(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.built = tempfile.mkdtemp()
        cls.addClassCleanup(shutil.rmtree, cls.built)
        # Makes the same folders as gjs does on the user's computer.
        script = ("import './src/hosts/node.ts'; import { folders, make } from './src/generate.ts';"
                  "import { mkdirSync, writeFileSync } from 'node:fs'; import { dirname } from 'node:path';"
                  "for (const style of ['material', 'pearl']) for (const mode of ['dark', 'light']) {"
                  " const made = make({ style, options: {} }, mode); const root = `${process.argv[1]}/${style}-${mode}`;"
                  " for (const [folder, files] of Object.entries(folders(made))) for (const [file, data] of Object.entries(files)) {"
                  " const path = `${root}/${folder}/${file}`; mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, data); }"
                  " writeFileSync(`${root}.name`, `${made.theme.name}\\n`); }")
        subprocess.run(['node', '--import', 'tsx', '--input-type=module', '-e', script, cls.built], cwd=ROOT, check=True)
        cls.dark, cls.light, cls.pearl = (read(f'{cls.built}/{name}.name').strip() for name in ('material-dark', 'material-light', 'pearl-dark'))

    def setUp(self):
        self.home = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.home)
        self.store = f'{self.home}/.store'
        self.helper = f'{self.home}/.local/share/onecoat'
        self.env = {'HOME': self.home, 'PATH': f'{ROOT}/test/bin:{os.environ["PATH"]}', 'STORE': self.store, 'BUILT': self.built, 'LANG': 'C.UTF-8', 'ONECOAT_ROOT': 'false', 'PYTHONDONTWRITEBYTECODE': '1'}
        for name, value in EARLIER.items():
            self.set(name, value)

    def set(self, name, value):
        os.makedirs(os.path.dirname(f'{self.store}/{name}'), exist_ok=True)
        with open(f'{self.store}/{name}.value', 'w') as file:
            file.write(value)

    def get(self, name):
        try:
            return read(f'{self.store}/{name}.value')
        except FileNotFoundError:
            return None

    def run_script(self, *words, tools=f'{ROOT}/tools'):
        done = subprocess.run(['sh', f'{tools}/{words[0]}', *words[1:]], env=self.env, capture_output=True, text=True, timeout=60)
        self.assertEqual(done.returncode, 0, done.stderr)
        return done

    def settings(self):
        return {name: self.get(name) for name in EARLIER}

    def test_restore_brings_everything_back(self):
        self.run_script('apply.sh', DARK)
        self.assertEqual(self.get('xsettings/Net/ThemeName'), self.dark)
        self.assertEqual(self.get('gsettings/color-scheme'), 'prefer-dark')
        self.run_script('restore.sh')
        self.assertEqual(self.settings(), EARLIER)
        left = [os.path.join(folder, file) for folder, _, files in os.walk(self.home) for file in files if not folder.startswith(self.store)]
        self.assertEqual(left, [])

    def test_settings_that_do_not_exist_yet(self):
        for name in EARLIER:
            os.remove(f'{self.store}/{name}.value')
        self.run_script('apply.sh', DARK)
        self.assertEqual(self.get('xfwm4/general/title_alignment'), 'left')
        self.run_script('restore.sh')
        self.assertEqual(self.settings(), dict.fromkeys(EARLIER))

    def test_a_change_of_only_the_gtk_theme_does_not_lose_the_earlier_icons(self):
        self.run_script('apply.sh', DARK)
        self.set('xsettings/Net/ThemeName', 'Adwaita')
        self.run_script('apply.sh', LIGHT)
        self.run_script('restore.sh')
        self.assertEqual(self.settings(), {**EARLIER, 'xsettings/Net/ThemeName': 'Adwaita'})

    def write(self, path, text):
        path = f'{self.home}/{path}'
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w') as file:
            file.write(text)
        return path

    def test_a_style_sheet_of_the_user_gets_one_line_and_loses_it_again(self):
        line = '@import url("onecoat.css");'
        for text, expected in (('/* mine */\n', f'{line}\n/* mine */\n'),
                               ('@import \'colors.css\';\nbutton { color: red; }', f'@import \'colors.css\';\n{line}\nbutton {{ color: red; }}'),
                               ('', f'{line}\n')):
            own = self.write('.config/gtk-4.0/gtk.css', text)
            self.run_script('apply.sh', DARK)
            self.run_script('apply.sh', LIGHT)
            self.assertEqual(read(own), expected)
            self.assertIn(self.light, read(f'{self.home}/.config/gtk-4.0/onecoat.css'))
            self.run_script('restore.sh')
            self.assertEqual(read(own), text)
            self.assertEqual(os.listdir(f'{self.home}/.config/gtk-4.0'), ['gtk.css'])

    def test_what_the_user_wrote_into_their_style_sheet_since_then_stays(self):
        own = self.write('.config/gtk-4.0/gtk.css', '/* mine */\n')
        self.run_script('apply.sh', DARK)
        with open(own, 'a') as file:
            file.write('/* more */\n')
        self.run_script('restore.sh')
        self.assertEqual(read(own), '/* mine */\n/* more */\n')

    def test_a_style_sheet_that_cannot_be_written_stops_nothing(self):
        # As on NixOS: a link to a file that is not the user's.
        store = self.write('store.css', '/* theirs */\n')
        os.chmod(store, 0o444)
        os.makedirs(f'{self.home}/.config/gtk-4.0')
        os.symlink(store, f'{self.home}/.config/gtk-4.0/gtk.css')
        if os.access(store, os.W_OK):
            self.skipTest('root may write everything')
        self.assertIn('kept your own', self.run_script('apply.sh', DARK).stderr)
        self.assertEqual(self.get('xsettings/Net/ThemeName'), self.dark)
        self.run_script('restore.sh')
        self.assertEqual(self.settings(), EARLIER)

    def test_the_same_theme_again_changes_nothing(self):
        self.run_script('apply.sh', DARK)
        folder = f'{self.home}/.themes/{self.dark}'
        before = os.stat(folder).st_ino
        self.env['CHANGES'] = f'{self.home}/.changes'
        self.run_script('apply.sh', DARK)
        self.assertFalse(os.path.exists(self.env['CHANGES']))
        self.assertEqual(os.stat(folder).st_ino, before)
        # Files that are different have to be read again, which takes another name for a moment.
        os.remove(f'{folder}/gtk-3.0/gtk.css')
        self.run_script('apply.sh', DARK)
        self.assertIn('/Net/ThemeName=Adwaita', read(self.env['CHANGES']))
        self.assertEqual(self.get('xsettings/Net/ThemeName'), self.dark)
        self.assertTrue(os.path.exists(f'{folder}/gtk-3.0/gtk.css'))

    def test_what_was_left_halfway_goes_away(self):
        self.write('.local/share/onecoat/work.old/x', '')
        self.run_script('apply.sh', DARK)
        self.assertEqual([name for name in os.listdir(self.helper) if name.startswith('work')], [])

    def test_the_portal_of_xfce_and_flatpak_are_served_where_they_are(self):
        os.makedirs(f'{self.store}/gsettings/org.x.apps.portal')
        self.programs('flatpak')
        extensions = f'{self.home}/.local/share/flatpak/extension'
        self.run_script('apply.sh', DARK)
        self.assertEqual(self.get('gsettings/org.x.apps.portal/color-scheme'), 'prefer-dark')
        self.assertEqual(os.listdir(extensions), [f'org.gtk.Gtk3theme.{self.dark}'])
        found = [folder for folder, _, files in os.walk(extensions) if 'gtk.css' in files]
        self.assertEqual([os.path.basename(folder) for folder in found], ['3.22'])
        self.run_script('apply.sh', LIGHT)
        self.assertEqual(os.listdir(extensions), [f'org.gtk.Gtk3theme.{self.light}'])
        self.assertEqual(self.get('gsettings/org.x.apps.portal/color-scheme'), 'default')
        self.run_script('restore.sh')
        self.assertIsNone(self.get('gsettings/org.x.apps.portal/color-scheme'))
        self.assertFalse(os.path.exists(f'{self.home}/.local/share/flatpak'))

    def programs(self, *names):
        commands = f'{self.home}/bin'
        os.makedirs(commands, exist_ok=True)
        for name in names:
            os.symlink('/bin/true', f'{commands}/{name}')
        self.env['PATH'] = f'{commands}:{self.env["PATH"]}'

    def test_terminals_and_editors_take_the_colours_only_when_asked(self):
        self.programs('xfce4-terminal', 'kitty', 'mousepad')
        self.set('xfce4-terminal/color-background', '#000000')
        self.set('gsettings/org.xfce.mousepad.preferences.view/color-scheme', 'none')
        theirs = self.write('.config/kitty/kitty.conf', 'font_size 12\n')
        seen = lambda: (self.get('xfce4-terminal/color-background'), self.get('xfce4-terminal/color-palette'), self.get('gsettings/org.xfce.mousepad.preferences.view/color-scheme'),
                        sorted(os.listdir(f'{self.home}/.config/kitty')))
        before = ('#000000', None, 'none', ['kitty.conf', 'themes'])
        self.run_script('apply.sh', DARK)
        self.assertEqual(seen(), before)
        # Among the presets of the programs they are anyway.
        for path in ('xfce4/terminal/colorschemes/onecoat.theme', 'gtksourceview-4/styles/onecoat.xml'):
            self.assertIn('Onecoat', read(f'{self.home}/.local/share/{path}'))
        self.run_script('apply.sh', '--programs', 'on', DARK)
        background, palette, editor, files = seen()
        self.assertIn(f'ColorBackground={background}\n', read(f'{self.home}/.local/share/xfce4/terminal/colorschemes/onecoat.theme'))
        self.assertEqual((palette.count('#'), editor, files), (16, 'onecoat', ['dark-theme.auto.conf', 'kitty.conf', 'no-preference-theme.auto.conf', 'themes']))
        self.run_script('apply.sh', LIGHT)
        self.assertNotEqual(seen()[0], background)
        self.assertEqual(seen()[3], ['kitty.conf', 'light-theme.auto.conf', 'no-preference-theme.auto.conf', 'themes'])
        self.run_script('apply.sh', '--programs', 'off', LIGHT)
        self.assertEqual(seen(), before)
        self.run_script('restore.sh')
        self.assertEqual(read(theirs), 'font_size 12\n')
        self.assertEqual(os.listdir(f'{self.home}/.config/kitty'), ['kitty.conf'])
        self.assertFalse(os.path.exists(f'{self.home}/.local/share/xfce4'))

    def test_one_target_can_be_undone_without_the_others(self):
        self.run_script('apply.sh', DARK)
        subprocess.run(['python3', f'{ROOT}/tools/steps.py', 'undo', 'xfwm4', 'kvantum'], env=self.env, check=True)
        self.assertEqual(self.settings(), {**self.settings(), 'xfwm4/general/theme': 'Greybird', 'xfwm4/general/title_alignment': 'center', 'xsettings/Net/ThemeName': self.dark})
        self.assertFalse(os.path.exists(f'{self.home}/.config/Kvantum'))
        self.run_script('restore.sh')
        self.assertEqual(self.settings(), EARLIER)

    def test_cinnamon_without_any_xfce(self):
        schemas = {'org.cinnamon.desktop.interface/gtk-theme': 'Mint-Y', 'org.cinnamon.desktop.interface/icon-theme': 'Mint-Y', 'org.cinnamon.theme/name': 'Mint-Y',
                   'org.cinnamon.desktop.wm.preferences/button-layout': ':minimize,maximize,close', 'org.x.apps.portal/color-scheme': 'default'}
        for name, value in schemas.items():
            self.set(f'gsettings/{name}', value)
        now = lambda: {name: self.get(f'gsettings/{name}') for name in schemas}
        commands = f'{self.home}/bin'
        os.makedirs(commands)
        for name in ('gsettings', 'gjs', 'pkill', 'sleep', 'gdbus'):
            os.symlink(f'{ROOT}/test/bin/{name}', f'{commands}/{name}')
        self.env.update(PATH=f'{commands}:{os.environ["PATH"]}', XDG_CURRENT_DESKTOP='X-Cinnamon')
        if shutil.which('xfconf-query', path=self.env['PATH']):
            self.skipTest('Xfce is installed here')
        self.assertNotIn('not found', self.run_script('apply.sh', DARK).stderr)
        self.assertEqual(now(), {'org.cinnamon.desktop.interface/gtk-theme': self.dark, 'org.cinnamon.desktop.interface/icon-theme': f'{self.dark}-Icons', 'org.cinnamon.theme/name': self.dark,
                                 'org.cinnamon.desktop.wm.preferences/button-layout': ':minimize,maximize,close', 'org.x.apps.portal/color-scheme': 'prefer-dark'})
        self.run_script('apply.sh', self.file(style='pearl', mode='dark'))
        self.assertEqual(now()['org.cinnamon.desktop.wm.preferences/button-layout'], 'close,minimize,maximize:')
        self.run_script('apply.sh', LIGHT)
        self.assertEqual(now()['org.cinnamon.desktop.wm.preferences/button-layout'], ':minimize,maximize,close')
        self.assertNotIn('not found', self.run_script('restore.sh').stderr)
        self.assertEqual(now(), schemas)
        self.assertEqual({name: self.get(name) for name in EARLIER if name.startswith('xf') or name.startswith('xs')}, {name: value for name, value in EARLIER.items() if not name.startswith('gs')})

    def test_sizes_of_the_panel_come_back_after_icons_are_drawn_again(self):
        self.set('xfce4-panel/plugins/plugin-6', 'systray')
        self.set('xfce4-panel/plugins/plugin-8', 'notification-plugin')
        self.set('xfce4-panel/panels/panel-1/plugin-ids', 'Value is an array with 2 items:\n\n6\n8\n')
        self.set('xfce4-panel/panels/panel-1/icon-size', '20')
        self.set('xfce4-panel/panels/panel-2/plugin-ids', 'Value is an array with 1 items:\n\n18\n')
        changes = f'{self.home}/.changes'
        self.env['CHANGES'] = changes
        self.run_script('tray.sh')
        of = lambda name: [line for line in read(changes).split() if line.startswith(name)]
        self.assertEqual(of('/plugins'), ['/plugins/plugin-6/icon-size=20', '/plugins/plugin-6/icon-size='])
        self.assertEqual(of('/panels'), ['/panels/panel-1/icon-size=22', '/panels/panel-1/icon-size=20'])
        self.assertIsNone(self.get('xfce4-panel/plugins/plugin-6/icon-size'))
        self.assertEqual(self.get('xfce4-panel/panels/panel-1/icon-size'), '20')

    def test_only_the_theme_in_use_is_kept(self):
        self.run_script('apply.sh', DARK)
        self.run_script('apply.sh', LIGHT)
        self.assertEqual(os.listdir(f'{self.home}/.themes'), [self.light])
        self.assertEqual(sorted(os.listdir(f'{self.home}/.local/share/icons')), [f'{self.light}-Icons', 'hicolor'])
        self.assertTrue(os.path.isfile(f'{self.home}/.local/share/icons/hicolor/scalable/apps/onecoat.svg'))

    def test_update_does_nothing_without_a_theme_of_ours(self):
        self.run_script('apply.sh', '--update')
        self.assertFalse(os.path.exists(self.helper))
        self.assertEqual(self.settings(), EARLIER)

    def test_update_renews_an_older_version_once(self):
        self.run_script('apply.sh', '--logos', 'color', DARK)
        version = re.search(r'^version=(.+)$', read(f'{ROOT}/tools/apply.sh'), re.M)[1]
        os.remove(f'{self.helper}/version')  # as after 0.2.1
        shutil.rmtree(f'{self.home}/.themes/{self.dark}/gtk-3.0')
        with open(f'{self.helper}/apply.sh', 'a') as file:
            file.write('# older\n')
        self.run_script('apply.sh', '--update')
        self.assertTrue(os.path.exists(f'{self.home}/.themes/{self.dark}/gtk-3.0/gtk.css'))
        self.assertEqual(read(f'{self.helper}/version').strip(), version)
        self.assertEqual(read(f'{self.helper}/logos').strip(), 'color')
        self.assertNotIn('# older', read(f'{self.helper}/apply.sh'))
        self.assertEqual(self.get('xsettings/Net/ThemeName'), self.dark)
        self.assertEqual(self.run_script('apply.sh', '--update').stdout, '')

    def test_update_leaves_another_theme_and_a_newer_copy_alone(self):
        self.run_script('apply.sh', DARK)
        with open(f'{self.helper}/version', 'w') as file:
            file.write('99.0\n')
        self.assertEqual(self.run_script('apply.sh', '--update').stdout, '')
        self.assertEqual(read(f'{self.helper}/version'), '99.0\n')
        os.remove(f'{self.helper}/version')
        self.set('xsettings/Net/ThemeName', 'Adwaita')
        self.run_script('apply.sh', '--update')
        self.assertEqual(self.get('xsettings/Net/ThemeName'), 'Adwaita')
        self.assertTrue(os.path.exists(f'{self.helper}/version'))

    def test_everything_moves_from_the_earlier_name(self):
        self.run_script('apply.sh', '--logos', 'color', '--no-login-icons', '--schedule', '07:00-20:00', DARK)
        theme = self.get('xsettings/Net/ThemeName')
        old = f'{self.home}/.local/share/m3-xfce-theme'
        login = f'{self.home}/.config/autostart'
        # The home folder as version 0.2.1 left it.
        os.rename(self.helper, old)
        os.remove(f'{old}/version')
        os.remove(f'{old}/migrate.sh')
        for new, name in (('onecoat-icons', 'm3-icons'), ('onecoat-day-night', 'm3-day-night')):
            text = read(f'{login}/{new}.desktop').replace('/onecoat/', '/m3-xfce-theme/')
            os.remove(f'{login}/{new}.desktop')
            with open(f'{login}/{name}.desktop', 'w') as file:
                file.write(text)
        with open(f'{login}/picom.desktop', 'w') as file:
            file.write(f'Exec=sh "{old}/picom.sh" watch\n')
        with open(f'{self.home}/.xsessionrc', 'w') as file:
            file.write('export MINE=m3-xfce-theme\nexport OURS="$HOME/.local/share/m3-xfce-theme/qml" # m3-xfce-theme\n')

        self.run_script('migrate.sh')
        self.assertEqual(os.readlink(old), 'onecoat')
        self.assertEqual(sorted(os.listdir(login)), ['onecoat-day-night.desktop', 'onecoat-icons.desktop', 'picom.desktop'])
        for name in os.listdir(login):
            self.assertIn('/.local/share/onecoat/', read(f'{login}/{name}'), name)
        self.assertIn('Hidden=true', read(f'{login}/onecoat-icons.desktop'))
        self.assertEqual(read(f'{self.home}/.xsessionrc'), 'export MINE=m3-xfce-theme\nexport OURS="$HOME/.local/share/onecoat/qml" # onecoat\n')
        self.run_script('migrate.sh')
        self.assertEqual(os.listdir(f'{self.home}/.local/share').count('onecoat'), 1)
        self.assertFalse(os.path.lexists(f'{self.helper}/onecoat'))

        self.run_script('apply.sh', '--update')
        self.assertTrue(os.path.exists(f'{self.helper}/version'))
        self.assertEqual(self.get('xsettings/Net/ThemeName'), theme)
        self.assertEqual(read(f'{self.helper}/logos'), 'color\n')
        self.assertEqual(read(f'{self.helper}/schedule'), '07:00-20:00\n')
        self.run_script('restore.sh')
        self.assertEqual(self.settings(), EARLIER)
        self.assertFalse(os.path.lexists(old))
        self.assertFalse(os.path.exists(self.helper))

    def file(self, **choice):
        path = f'{self.home}/choice.json'
        with open(path, 'w') as file:
            json.dump({'format': 1, 'options': {}, **choice}, file)
        return path

    def test_a_theme_file_and_the_folder_it_leaves(self):
        self.run_script('apply.sh', self.file(style='material', mode='light'))
        self.assertEqual(self.get('xsettings/Net/ThemeName'), self.light)
        # The name of a theme that is there works too, and stands for its choice.
        self.run_script('apply.sh', self.light)
        self.assertEqual(self.get('xsettings/Net/ThemeName'), self.light)
        for wrong in ('Greybird', '../x', '/nothing.json', 'M3-Nothing-Dark'):
            done = subprocess.run(['sh', f'{ROOT}/tools/apply.sh', wrong], env=self.env, capture_output=True, text=True, timeout=60)
            self.assertNotEqual(done.returncode, 0, wrong)
            self.assertNotIn('Traceback', done.stderr)
        self.assertEqual(self.get('xsettings/Net/ThemeName'), self.light)

    def test_the_schedule_switches_between_both_halves(self):
        self.run_script('apply.sh', '--schedule', '07:00-20:00', DARK)
        self.assertEqual(sorted(os.listdir(f'{self.home}/.themes')), sorted([self.dark, self.light]))
        now = self.get('xsettings/Net/ThemeName')
        other = self.light if now == self.dark else self.dark
        self.set('xsettings/Net/ThemeName', other)
        self.run_script('apply.sh', '--switch')
        self.assertEqual(self.get('xsettings/Net/ThemeName'), now)

    def test_our_schedule_waits_while_xfce_has_its_own(self):
        self.set('xsettings/Xfce/ThemeSchedule/Enabled', 'true')
        self.assertIn('the schedule of Xfce is on', self.run_script('apply.sh', '--schedule', '07:00-20:00', DARK).stderr)
        other = self.light if self.get('xsettings/Net/ThemeName') == self.dark else self.dark
        self.set('xsettings/Net/ThemeName', other)
        self.run_script('apply.sh', '--switch')
        self.assertEqual(self.get('xsettings/Net/ThemeName'), other)
        self.set('xsettings/Xfce/ThemeSchedule/Enabled', 'false')
        self.run_script('apply.sh', '--switch')
        self.assertNotEqual(self.get('xsettings/Net/ThemeName'), other)

    def test_buttons_of_windows_change_sides_and_come_back(self):
        layout = 'xfwm4/general/button_layout'
        self.set(layout, 'O|HMC')
        self.run_script('apply.sh', self.file(style='pearl', mode='dark'))
        self.assertEqual(self.get('xsettings/Net/ThemeName'), self.pearl)
        self.assertEqual((self.get(layout), self.get('xsettings/Gtk/DecorationLayout')), ('CHM|', 'close,minimize,maximize:'))
        self.assertEqual(self.get('xfwm4/general/title_alignment'), 'center')
        self.run_script('apply.sh', DARK)
        self.assertEqual((self.get(layout), self.get('xsettings/Gtk/DecorationLayout')), ('O|HMC', None))
        self.assertEqual(self.get('xfwm4/general/title_alignment'), 'left')
        self.run_script('apply.sh', self.file(style='pearl', mode='dark'))
        self.run_script('restore.sh')
        self.assertEqual((self.get(layout), self.get('xsettings/Gtk/DecorationLayout')), ('O|HMC', None))
        self.assertEqual(self.settings(), EARLIER)

    def test_icons_of_the_system_follow_dark_and_light(self):
        for name in ('Some', 'Some-Dark', 'Plain'):
            os.makedirs(f'{self.home}/.icons/{name}')
            open(f'{self.home}/.icons/{name}/index.theme', 'w').close()
        shown = lambda: self.get('xsettings/Net/IconThemeName')
        self.run_script('apply.sh', '--icons', 'sharp', '--icon-set', 'Some', DARK)
        self.assertEqual(shown(), 'Some-Dark')
        self.run_script('apply.sh', DARK.replace('Dark', 'Light'))
        self.assertEqual(shown(), 'Some')
        self.run_script('apply.sh', '--icon-set', 'Plain', DARK)
        self.assertEqual(shown(), 'Plain')
        self.run_script('apply.sh', '--icon-set', 'own', DARK)
        self.assertTrue(shown().endswith('-Icons-Sharp'), shown())

    def test_dark_or_light_does_not_depend_on_the_words_of_a_style(self):
        for name in ('Some', 'Some-Dark'):
            os.makedirs(f'{self.home}/.icons/{name}')
            open(f'{self.home}/.icons/{name}/index.theme', 'w').close()
        # Each comment says the opposite, as another style might.
        for name, folder, words, scheme, icons in ((self.dark, 'material-dark', 'New, light, #6750A4', 'prefer-dark', 'Some-Dark'),
                                                   (self.light, 'material-light', 'New, dark, #6750A4', 'default', 'Some')):
            made = f'{self.home}/made/{folder}'
            shutil.copytree(f'{self.built}/{folder}', made)
            index = f'{made}/{name}/index.theme'
            text = re.sub('^Comment=.*$', f'Comment={words}', read(index), flags=re.M)
            with open(index, 'w') as file:
                file.write(text)
            self.run_script('apply.sh', '--icon-set', 'Some', name, made)
            self.assertEqual((self.get('gsettings/color-scheme'), self.get('xsettings/Net/IconThemeName')), (scheme, icons), name)

    def test_themes_of_earlier_versions_go_away(self):
        for name in ('M3-Violet-Dark', 'M3-Violet-Dark-Picom', 'Mine'):
            os.makedirs(f'{self.home}/.themes/{name}')
        os.makedirs(self.helper)
        with open(f'{self.helper}/made', 'w') as file:
            file.write('M3-Violet-Dark\nMine\n../.themes\n')
        self.run_script('apply.sh', DARK)
        self.assertEqual(sorted(os.listdir(f'{self.home}/.themes')), sorted(['Mine', self.dark]))

    def test_frames_and_icons_go_where_the_theme_says(self):
        self.run_script('apply.sh', '--picom', '--icons', 'sharp', DARK)
        self.assertEqual(sorted(os.listdir(f'{self.home}/.themes')), sorted([self.dark, f'{self.dark}-Picom']))
        self.assertTrue(os.path.isdir(f'{self.home}/.local/share/icons/{self.dark}-Icons-Sharp'))
        self.assertEqual(self.get('xfwm4/general/theme'), f'{self.dark}-Picom')
        self.run_script('apply.sh', '--icons', 'rounded', LIGHT)
        self.assertEqual(os.listdir(f'{self.home}/.themes'), [self.light])
        self.assertEqual(sorted(os.listdir(f'{self.home}/.local/share/icons')), [f'{self.light}-Icons', 'hicolor'])
        self.run_script('restore.sh')
        self.assertEqual(os.listdir(f'{self.home}/.themes'), [])

    def test_a_folder_with_every_shape_gives_only_the_chosen_one(self):
        self.run_script('apply.sh', self.dark, f'{self.built}/material-dark')
        self.assertEqual(os.listdir(f'{self.home}/.themes'), [self.dark])
        self.assertEqual(sorted(os.listdir(f'{self.home}/.local/share/icons')), sorted([f'{self.dark}-Icons', 'hicolor']))
        # The next theme keeps the corners.
        self.run_script('apply.sh', LIGHT)
        self.assertEqual(self.get('xsettings/Net/IconThemeName'), f'{self.light}-Icons')
        self.run_script('apply.sh', '--picom', '--icons', 'sharp', self.dark, f'{self.built}/material-dark')
        self.assertEqual(sorted(os.listdir(f'{self.home}/.themes')), sorted([self.dark, f'{self.dark}-Picom']))
        self.assertEqual(self.get('xsettings/Net/IconThemeName'), f'{self.dark}-Icons-Sharp')

    def test_programs_find_the_colours_of_the_theme_in_use(self):
        self.run_script('apply.sh', DARK)
        colours = json.loads(read(f'{self.helper}/colours.json'))
        self.assertEqual((colours['name'], colours['mode']), (self.dark, 'dark'))
        self.run_script('apply.sh', '--schedule', '07:00-20:00', DARK)
        self.assertEqual(json.loads(read(f'{self.helper}/colours.json'))['name'], self.get('xsettings/Net/ThemeName'))
        self.run_script('restore.sh')
        self.assertFalse(os.path.exists(self.helper))

    def test_a_setting_that_the_user_changed_after_us_stays(self):
        self.run_script('apply.sh', DARK)
        self.set('xfwm4/general/title_alignment', 'right')
        self.run_script('apply.sh', LIGHT)
        self.set('xsettings/Gtk/MenuImages', 'false')
        self.run_script('restore.sh')
        self.assertEqual(self.settings(), {**EARLIER, 'xfwm4/general/title_alignment': 'right', 'xsettings/Gtk/MenuImages': 'false'})

    def test_notes_of_earlier_versions_become_the_journal(self):
        # As version 0.3 left them: its theme is on, and its notes say what was there before.
        self.run_script('apply.sh', DARK)
        os.remove(f'{self.helper}/journal.json')
        os.makedirs(f'{self.home}/.themes/{self.dark}', exist_ok=True)
        with open(f'{self.helper}/before', 'w') as file:
            file.write(NOTES)
        with open(f'{self.helper}/buttons', 'w') as file:
            file.write('xfwm4\t/general/button_layout\tstring\tO|HMC\nxsettings\t/Gtk/DecorationLayout\tstring\t\n')
        self.set('xfwm4/general/button_layout', 'CHM|')
        self.set('xsettings/Gtk/DecorationLayout', 'close,minimize,maximize:')
        self.run_script('restore.sh')
        self.assertEqual(self.settings(), EARLIER)
        self.assertEqual((self.get('xfwm4/general/button_layout'), self.get('xsettings/Gtk/DecorationLayout')), ('O|HMC', None))

    def test_notes_of_earlier_versions_after_another_gtk_theme(self):
        # The user chose another GTK theme after version 0.3, and kept its icons.
        self.run_script('apply.sh', DARK)
        os.remove(f'{self.helper}/journal.json')
        with open(f'{self.helper}/before', 'w') as file:
            file.write(NOTES)
        self.set('xsettings/Net/ThemeName', 'Adwaita')
        self.run_script('apply.sh', LIGHT)
        self.run_script('restore.sh')
        self.assertEqual(self.settings(), {**EARLIER, 'xsettings/Net/ThemeName': 'Adwaita'})

    def test_qt_choice_stays(self):
        kvantum = f'{self.home}/.config/Kvantum/kvantum.kvconfig'
        self.run_script('apply.sh', DARK)
        self.assertIn(f'theme={self.dark}', read(kvantum))
        self.run_script('apply.sh', '--qt', 'system', DARK)
        self.run_script('apply.sh', DARK)
        self.assertFalse(os.path.exists(kvantum))
        self.assertFalse(os.path.exists(f'{self.home}/.xsessionrc'))


if __name__ == '__main__':
    unittest.main()
