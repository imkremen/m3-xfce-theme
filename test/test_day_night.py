import datetime
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../tools'))
sys.dont_write_bytecode = True
import day_night  # noqa: E402


def at(hour, minute=0):
    return datetime.datetime(2026, 6, 21, hour, minute)


class DayNight(unittest.TestCase):
    def test_hours_are_checked(self):
        self.assertEqual(day_night.hours('07:00-20:00'), (datetime.time(7), datetime.time(20)))
        for wrong in ('', 'off', '7:00-20:00', '24:00-08:00', '07:60-20:00', '07:00-07:00', '07:00-20:00\n'):
            self.assertIsNone(day_night.hours(wrong), wrong)

    def test_light_ends_exactly_on_time(self):
        for moment, mode in ((at(6, 59), 'dark'), (at(7), 'light'), (at(19, 59), 'light'), (at(20), 'dark')):
            self.assertEqual(day_night.wanted('07:00-20:00', moment), mode, moment)

    def test_light_may_go_over_midnight(self):
        for moment, mode in ((at(21, 59), 'dark'), (at(22), 'light'), (at(0), 'light'), (at(5, 59), 'light'), (at(6), 'dark')):
            self.assertEqual(day_night.wanted('22:00-06:00', moment), mode, moment)

    def test_places_from_the_time_zone_table(self):
        self.assertAlmostEqual(day_night.degrees('+5026'), 50 + 26 / 60)
        self.assertAlmostEqual(day_night.degrees('-0033045'), -(3 + 30 / 60 + 45 / 3600))

    def test_sun(self):
        # On the equator at an equinox the day has a little over 12 hours, with noon near 12:07 UTC.
        rise, fall = day_night.sun(0, 0, datetime.date(2026, 3, 20))
        self.assertAlmostEqual(fall - rise, 727, delta=2)
        self.assertAlmostEqual((rise + fall) / 2, 727, delta=2)
        self.assertEqual(day_night.sun(78, 15, datetime.date(2026, 6, 21)), 'light')
        self.assertEqual(day_night.sun(78, 15, datetime.date(2026, 12, 21)), 'dark')


if __name__ == '__main__':
    unittest.main()
