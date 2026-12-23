#!/usr/bin/env python3
"""Light theme by day, dark theme by night. apply.sh --schedule writes the choice and starts this at login.

day_night.py            keep watching the time until the session ends or the schedule is switched off
day_night.py --now      which mode the schedule wants: light or dark
day_night.py --target   the theme to switch to, or nothing when the right one is already on
day_night.py --built-in whether the schedule of Xfce itself is on, which goes before ours
day_night.py --check S  whether S can be a schedule: sun or HH:MM-HH:MM, the hours of the light theme
"""
import ctypes
import datetime
import math
import os
import re
import select
import subprocess
import sys
import time

import journal
import steps
import theme_file

HERE = os.path.dirname(os.path.abspath(__file__))
CHOICE = os.path.expanduser('~/.local/share/onecoat/schedule')
ZONES = '/usr/share/zoneinfo'
SECONDS = 30


def read(path):
    try:
        with open(path, encoding='utf-8') as file:
            return file.read()
    except OSError:
        return ''


def zone():
    """The name of the system's time zone, like Europe/Kyiv."""
    path = os.path.realpath('/etc/localtime')
    return path[len(ZONES) + 1:] if path.startswith(ZONES + '/') else read('/etc/timezone').strip()


def degrees(text):
    """+5026 or -0033045: degrees, minutes and maybe seconds."""
    sign, digits = -1 if text[0] == '-' else 1, text[1:]
    whole = len(digits) - (2 if len(digits) < 6 else 4)
    rest = digits[whole:]
    return sign * (int(digits[:whole]) + int(rest[:2]) / 60 + int(rest[2:] or 0) / 3600)


def place():
    """Latitude and longitude of the main city of the time zone, so nobody has to be asked where they are."""
    name = zone()
    # Old names such as Europe/Kiev are only links to the new ones.
    links = [line.split() for line in read(f'{ZONES}/tzdata.zi').splitlines() if line.startswith('L ')]
    names = {name} | {link[1] for link in links if link[2] == name}
    for table in ('zone.tab', 'zone1970.tab'):
        for line in read(f'{ZONES}/{table}').splitlines():
            parts = line.split('\t')
            if len(parts) > 2 and parts[2] in names:
                found = re.fullmatch(r'([+-]\d+)([+-]\d+)', parts[1])
                return degrees(found[1]), degrees(found[2])
    return None


def sun(latitude, longitude, day):
    """Sunrise and sunset in minutes after midnight UTC, or 'light' or 'dark' when there are none (NOAA formula)."""
    angle = 2 * math.pi / 365.25 * (day.timetuple().tm_yday - 0.5)
    late = 229.18 * (0.000075 + 0.001868 * math.cos(angle) - 0.032077 * math.sin(angle)
                     - 0.014615 * math.cos(2 * angle) - 0.040849 * math.sin(2 * angle))
    tilt = (0.006918 - 0.399912 * math.cos(angle) + 0.070257 * math.sin(angle) - 0.006758 * math.cos(2 * angle)
            + 0.000907 * math.sin(2 * angle) - 0.002697 * math.cos(3 * angle) + 0.00148 * math.sin(3 * angle))
    here = math.radians(latitude)
    # 90.833: the upper edge of the sun, with the air bending its light.
    height = (math.cos(math.radians(90.833)) - math.sin(here) * math.sin(tilt)) / (math.cos(here) * math.cos(tilt))
    if height >= 1:
        return 'dark'
    if height <= -1:
        return 'light'
    noon, half = 720 - 4 * longitude - late, 4 * math.degrees(math.acos(height))
    return noon - half, noon + half


def hours(schedule, day=None):
    """When the light theme starts and ends, as two datetime.time, or 'light' or 'dark' for the whole day. None if unknown."""
    found = re.fullmatch(r'([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)', schedule)
    if found:
        start, end = datetime.time(int(found[1]), int(found[2])), datetime.time(int(found[3]), int(found[4]))
        return (start, end) if start != end else None
    if schedule != 'sun':
        return None
    where = place()
    if not where:
        return None
    day = day or datetime.date.today()
    times = sun(*where, day)
    if isinstance(times, str):
        return times
    midnight = datetime.datetime(day.year, day.month, day.day, tzinfo=datetime.timezone.utc)
    return tuple((midnight + datetime.timedelta(minutes=round(minutes))).astimezone().time() for minutes in times)


def wanted(schedule, now=None):
    now = now or datetime.datetime.now()
    light = hours(schedule, now.date())
    if light is None or isinstance(light, str):
        return light
    start, end = light
    moment = now.time()
    # The light part may go over midnight.
    day = start <= moment < end if start < end else not end <= moment < start
    return 'light' if day else 'dark'


def built_in():
    """Whether the schedule of Xfce itself is on (from Xfce 4.22). Both together would switch the theme back and forth."""
    return journal.current('xsettings', '/Xfce/ThemeSchedule/Enabled') == 'true'


def target():
    if built_in():
        return ''
    mode = wanted(read(CHOICE).strip())
    name = steps.in_use('theme')
    # A theme that is not one of the pair was chosen by the user somewhere else, so leave it alone.
    try:
        choice = theme_file.load(name)
    except (OSError, ValueError):
        choice = None
    if not mode or not choice or choice.get('mode') == mode:
        return ''
    other = theme_file.other_mode(name)
    return other if other != name and os.path.isdir(f'{theme_file.THEMES}/{other}') else ''


def watch():
    import fcntl
    lock = open(f'{CHOICE}.lock', 'w')
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        return  # Another one is already watching.
    # The display closes when the session ends, and then this must end too.
    x11 = ctypes.CDLL('libX11.so.6')
    x11.XOpenDisplay.restype = ctypes.c_void_p
    x11.XConnectionNumber.argtypes = [ctypes.c_void_p]
    display = x11.XOpenDisplay(None)
    if not display:
        return
    session = select.poll()
    session.register(x11.XConnectionNumber(display), select.POLLHUP)
    version = os.stat(__file__).st_mtime
    while os.path.exists(CHOICE):
        if target():
            subprocess.run(['sh', f'{HERE}/apply.sh', '--switch'], stdout=subprocess.DEVNULL)
        # A short wait instead of one until sunset: after sleep, or a change of the clock, the theme is soon right.
        if session.poll(SECONDS * 1000):
            return
        time.tzset()
        if os.path.exists(__file__) and os.stat(__file__).st_mtime != version:
            os.execv(sys.executable, [sys.executable, __file__])


if __name__ == '__main__':
    if sys.argv[1:] == ['--now']:
        print(wanted(read(CHOICE).strip()) or '')
    elif sys.argv[1:] == ['--target']:
        print(target())
    elif sys.argv[1:] == ['--built-in']:
        sys.exit(0 if built_in() else 1)
    elif len(sys.argv) == 3 and sys.argv[1] == '--check':
        sys.exit(0 if hours(sys.argv[2]) else 1)
    elif len(sys.argv) == 1:
        watch()
    else:
        sys.exit(__doc__)
