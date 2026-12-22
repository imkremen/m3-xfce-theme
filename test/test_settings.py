import json
import os
import sys
import unittest

TOOLS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../tools')
sys.path.insert(0, TOOLS)
sys.dont_write_bytecode = True
try:
    import settings
except (ImportError, ValueError) as error:
    raise unittest.SkipTest(f'the window needs GTK 3 for Python: {error}')


class Settings(unittest.TestCase):
    with open(f'{TOOLS}/wheel.json', encoding='utf-8') as file:
        wheel = json.load(file)['colours']

    def test_names(self):
        self.assertEqual(settings.parse('M3-Violet-Dark'), ('Violet', 'dark', 'tonal', 'standard', 1, 'compact'))
        self.assertEqual(settings.parse('M3-36618E-Light-Vibrant-Contrast-Tint0-Comfortable'), ('36618E', 'light', 'vibrant', 'high', 0, 'comfortable'))
        for wrong in ('Adwaita', 'M3-Violet', 'M3-Violet-Dark-Icons', 'M3-Violet-Dark-Picom'):
            self.assertIsNone(settings.parse(wrong), wrong)

    def test_a_picture_of_one_colour_gives_that_colour(self):
        for index, colour in enumerate(self.wheel):
            self.assertEqual(settings.main_colour([settings.rgb(colour['seed'])] * 50, self.wheel), index, colour['name'])

    def test_a_grey_picture_gives_none(self):
        self.assertIsNone(settings.main_colour([(0.5, 0.5, 0.5)] * 50, self.wheel))

    def test_choices_are_read_where_apply_writes_them(self):
        self.assertEqual(settings.CHOICES, os.path.expanduser('~/.local/share/m3-xfce-theme'))


if __name__ == '__main__':
    unittest.main()
