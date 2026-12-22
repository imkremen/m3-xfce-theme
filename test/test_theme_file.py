"""Reading of theme files and of the names that themes had before."""
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../tools'))
sys.dont_write_bytecode = True
import theme_file  # noqa: E402


class ThemeFile(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.addCleanup(setattr, theme_file, 'THEMES', theme_file.THEMES)
        theme_file.THEMES = self.themes = folder.name

    def write(self, name, text):
        os.makedirs(f'{self.themes}/{name}')
        with open(f'{self.themes}/{name}/theme.json', 'w') as file:
            file.write(text)

    def test_old_names(self):
        self.assertEqual(theme_file.load('M3-Violet-Dark'), {
            'format': 1, 'style': 'material', 'overrides': {}, 'mode': 'dark',
            'options': {'seed': '#6750A4', 'variant': 'tonal', 'tint': '1', 'density': 'compact', 'contrast': 'standard'}})
        choice = theme_file.load('M3-36618E-Light-Vibrant-Contrast-Tint0-Comfortable')
        self.assertEqual(choice['mode'], 'light')
        self.assertEqual(choice['options'], {'seed': '#36618E', 'variant': 'vibrant', 'tint': '0', 'density': 'comfortable', 'contrast': 'high'})
        for wrong in ('', 'Adwaita', 'M3-Violet', 'M3-Nothing-Dark', 'M3-Violet-Dark-Tint7', 'M3-Violet-Dark-Icons', 'M3-Violet-Dark-Picom', '../x', '.'):
            self.assertIsNone(theme_file.load(wrong), wrong)

    def test_a_theme_that_is_there_says_what_it_is(self):
        self.write('Blue-Dark-123456', json.dumps({'format': 1, 'style': 'pearl', 'options': {}, 'mode': 'dark'}))
        self.assertEqual(theme_file.load('Blue-Dark-123456')['style'], 'pearl')
        for name, text in (('Broken', '{'), ('Newer', '{"format": 2}'), ('List', '[]')):
            self.write(name, text)
            with self.assertRaises(ValueError, msg=name):
                theme_file.load(name)

    def test_halves(self):
        for dark, light in (('Blue-Dark-123456', 'Blue-Light-123456'), ('M3-Violet-Dark-Vibrant', 'M3-Violet-Light-Vibrant'), ('M3-Violet-Dark', 'M3-Violet-Light')):
            self.assertEqual((theme_file.other_mode(dark), theme_file.other_mode(light)), (light, dark))
        self.assertEqual(theme_file.other_mode('Darkness'), 'Darkness')

    def test_where_the_folders_go(self):
        self.write('Blue-Dark-123456', json.dumps({'format': 1, 'folders': {'': 'themes', '-Picom': 'themes', '-Icons': 'icons', '/../x': 'themes', '-Odd': 'home', '.hidden': 'icons'}}))
        folder = f'{self.themes}/Blue-Dark-123456'
        self.assertEqual(theme_file.folders(folder, '', '-Icons'), [('themes', ''), ('themes', '-Picom'), ('icons', '-Icons')])
        # Themes of earlier versions do not list their folders.
        self.write('M3-Violet-Dark', json.dumps({'format': 1}))
        self.assertEqual(theme_file.folders(f'{self.themes}/M3-Violet-Dark', '-Picom', '-Icons-Sharp'), [('themes', ''), ('themes', '-Picom'), ('icons', '-Icons-Sharp')])
        self.assertEqual(theme_file.folders(f'{self.themes}/Nothing', '', '-Icons'), [('themes', ''), ('icons', '-Icons')])


if __name__ == '__main__':
    unittest.main()
