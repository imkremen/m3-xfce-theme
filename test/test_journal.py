"""The journal when a change stops halfway. The settings are a dictionary here."""
import os
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
import journal  # noqa: E402

THEME = ('xsettings', '/Net/ThemeName')


class Journal(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.settings = {THEME: 'Greybird'}
        for name, value in (('HELPER', folder.name), ('JOURNAL', f'{folder.name}/journal.json'),
                            ('current', lambda *which: self.settings.get(which)), ('put', self.put)):
            patch = mock.patch.object(journal, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def put(self, channel, prop, _, value):
        self.settings[channel, prop] = value

    def change(self, value, stop=None):
        """Sets the theme; stop is "before" or "after" the setting itself changes."""
        def broken(*words):
            if stop == 'after':
                self.put(*words)
            raise KeyboardInterrupt
        if not stop:
            return journal.set_value(*THEME, 'string', value)
        with mock.patch.object(journal, 'put', broken), self.assertRaises(KeyboardInterrupt):
            journal.set_value(*THEME, 'string', value)

    def test_the_first_change_stops_halfway(self):
        for stop in ('before', 'after'):
            with self.subTest(stop):
                self.change('Ours', stop)
                journal.undo()
                self.assertEqual(self.settings[THEME], 'Greybird')

    def test_a_later_change_stops_halfway(self):
        for stop in ('before', 'after'):
            for again in (False, True):
                with self.subTest(stop, again=again):
                    self.change('Ours')
                    self.change('Next', stop)
                    if again:
                        self.change('Next')
                    journal.undo()
                    self.assertEqual(self.settings[THEME], 'Greybird')

    def test_an_earlier_value_of_ours_that_the_user_chose_stays(self):
        self.change('Ours')
        self.change('Next')
        self.settings[THEME] = 'Ours'
        journal.undo()
        self.assertEqual(self.settings[THEME], 'Ours')


if __name__ == '__main__':
    unittest.main()
