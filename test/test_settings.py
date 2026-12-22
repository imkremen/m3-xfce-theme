import itertools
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

    def test_every_choice_has_a_look_and_a_shape(self):
        styles = settings.Styles()
        self.assertEqual(list(styles.all), ['material', 'facet', 'pearl'])
        for name in styles.all:
            options = styles.options(name)
            every = [option['values'] and [one['value'] for one in option['values']] if option['type'] == 'choice' else [option['off'], option['on']] for option in options]
            for values in itertools.product(*every):
                chosen = dict(zip([option['key'] for option in options], values))
                self.assertGreater(styles.shape(name, chosen)['control'], 0)
                for mode in ('dark', 'light'):
                    look = styles.look(name, 23, mode, chosen)
                    self.assertEqual(len(look), len(styles.parts))

    def test_a_picture_of_one_colour_gives_that_colour(self):
        for index, colour in enumerate(self.wheel):
            self.assertEqual(settings.main_colour([settings.rgb(colour['seed'])] * 50, self.wheel), index, colour['name'])

    def test_a_grey_picture_gives_none(self):
        self.assertIsNone(settings.main_colour([(0.5, 0.5, 0.5)] * 50, self.wheel))

    def test_choices_are_read_where_apply_writes_them(self):
        self.assertEqual(settings.CHOICES, os.path.expanduser('~/.local/share/onecoat'))


if __name__ == '__main__':
    unittest.main()
