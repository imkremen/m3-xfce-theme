import itertools
import json
import os
import shutil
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
        self.assertEqual(list(styles.all), ['material', 'material-2026', 'facet', 'pearl'])
        for name in styles.all:
            options = styles.options(name)
            every = [option['values'] and [one['value'] for one in option['values']] if option['type'] == 'choice' else [option['off'], option['on']] for option in options]
            for values in itertools.product(*every):
                chosen = dict(zip([option['key'] for option in options], values))
                self.assertTrue(any(step['do'] == 'rect' and step['fill'] == 'button' for step in styles.scene(name, chosen)))
                for mode in ('dark', 'light'):
                    look = styles.look(name, 23, mode, chosen)
                    self.assertEqual(len(look), len(styles.parts))

    def test_a_picture_of_one_colour_gives_that_colour(self):
        for index, colour in enumerate(self.wheel):
            self.assertEqual(settings.main_colours([settings.rgb(colour['seed'])] * 50, self.wheel), [index], colour['name'])

    def test_a_grey_picture_gives_none(self):
        self.assertEqual(settings.main_colours([(0.5, 0.5, 0.5)] * 50, self.wheel), [])

    def test_a_picture_of_many_colours_gives_the_strongest_four_that_differ(self):
        seen = [(0, 60), (1, 50), (6, 40), (12, 30), (18, 25), (21, 20), (9, 1)]
        found = settings.main_colours([pixel for index, count in seen for pixel in [settings.rgb(self.wheel[index]['seed'])] * count], self.wheel)
        self.assertEqual(len(found), 4)
        self.assertIn(found[0], (0, 1))
        self.assertNotIn(9, found)
        self.assertTrue(all(min((a - b) % 24, (b - a) % 24) >= 3 for a in found for b in found if a != b), found)

    def test_the_preview_paints_every_step(self):
        styles = settings.Styles()
        preview = settings.Preview(lambda: None, styles.signs)
        surface = settings.cairo.ImageSurface(settings.cairo.FORMAT_RGB24, preview.WIDTH, preview.HEIGHT)
        for name in styles.all:
            values = {option['key']: option.get('default', option.get('off')) for option in styles.options(name)}
            for flags in ({}, {'sharp': True, 'coloured': True, 'menuIcons': True, 'smooth': True}):
                preview.paint(settings.cairo.Context(surface), styles.look(name, 3, 'dark', values), styles.scene(name, values), flags)
        # The window of the preview lies in its middle, in the colour of a window.
        x, y = 338, 60
        pixel = surface.get_data()[(y * surface.get_stride() + x * 4):][:3]
        window = styles.look(name, 3, 'dark', values)['window']
        self.assertEqual(tuple(pixel[::-1]), tuple(round(part * 255) for part in window))

    def test_the_generator_answers_a_line_for_a_line(self):
        script = 'import json, sys\nfor line in sys.stdin:\n q = json.loads(line)\n print(json.dumps({"error": "x"} if q["mode"] == "grey" else {"colours": {}, "scene": [], "mode": q["mode"]}), flush=True)'
        generator = settings.Generator([sys.executable, '-c', script])
        self.addCleanup(generator.stop)
        self.assertEqual(generator.preview({'style': 'material'}, 'dark')['mode'], 'dark')
        self.assertIsNone(generator.preview({'style': 'material'}, 'grey'))
        self.assertEqual(generator.preview({'style': 'material'}, 'light')['mode'], 'light')
        generator.process.kill()
        generator.process.wait()
        # Once it is gone, the window draws from the tables.
        self.assertIsNone(generator.preview({'style': 'pearl'}, 'dark'))
        self.assertIsNone(settings.Generator(['/nothing/at/all']).preview({}, 'dark'))

    @unittest.skipUnless(shutil.which('gjs'), 'needs gjs')
    def test_the_real_generator_shows_an_own_colour(self):
        generator = settings.Generator()
        self.addCleanup(generator.stop)
        answer = generator.preview({'format': 1, 'style': 'material', 'options': {'seed': '#C08A2B'}, 'overrides': {'parts.button.radius': 3}}, 'light')
        self.assertIsNotNone(answer)
        button = next(step for step in answer['scene'] if step['do'] == 'rect' and step['fill'] == 'button')
        self.assertEqual(button['radius'], 3)
        self.assertEqual(set(answer['colours']), set(settings.Styles().parts))

    def test_tweaks_show_the_overrides_else_the_design(self):
        styles = settings.Styles()
        values = {option['key']: option.get('default', option.get('off')) for option in styles.options('material')}
        plain = styles.tweaked('material', values, {})
        self.assertEqual(set(plain), {tweak['key'] for tweak in styles.tweaks})
        buttons = next(tweak for tweak in styles.tweaks if tweak['key'] == 'buttons')
        changed = styles.tweaked('material', values, dict.fromkeys(buttons['paths'], 3))
        self.assertEqual(changed, {**plain, 'buttons': 3})

    def test_picom_starts_again_when_its_frame_is_on_but_it_does_not_run(self):
        self.assertEqual(settings.picom_step(wanted=True, was=True, runs=False), 'on')
        self.assertEqual(settings.picom_step(wanted=True, was=False, runs=True), 'on')
        self.assertIsNone(settings.picom_step(wanted=True, was=True, runs=True))
        self.assertEqual(settings.picom_step(wanted=False, was=True, runs=False), 'off')
        # A picom of someone else stays.
        self.assertIsNone(settings.picom_step(wanted=False, was=False, runs=True))

    def test_choices_are_read_where_apply_writes_them(self):
        self.assertEqual(settings.CHOICES, os.path.expanduser('~/.local/share/onecoat'))


if __name__ == '__main__':
    unittest.main()
