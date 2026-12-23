#!/usr/bin/env python3
"""Changes of desktop settings that can always be taken back. apply.sh changes settings only here; restore.sh undoes.

journal.py set CHANNEL PROPERTY TYPE VALUE    sets an xfconf property; CHANNEL gsettings with PROPERTY "SCHEMA KEY"
                                             sets a GNOME setting (TYPE is not used there)
journal.py undo [PROPERTY...]                 puts back what was there before, all or these properties
journal.py migrate                            takes over the notes of versions before 0.4 ("before", "buttons")

Before the first change of a setting the journal writes down what it was, and with each change what we write. The note
comes before the change itself, so a change that stops halfway loses nothing. A
setting that someone changed after us is theirs: the next change writes down their value as the one to go back to,
and undo leaves it as it is. So nothing has to be written down by hand, and undo needs no list of its own.
"""
import json
import os
import re
import subprocess
import sys

HELPER = os.path.expanduser('~/.local/share/onecoat')
JOURNAL = f'{HELPER}/journal.json'
# A setting that did not exist: undo removes it again.
MISSING = None


def read(path=None):
    try:
        with open(path or JOURNAL, encoding='utf-8') as file:
            found = json.load(file)
        return found if isinstance(found, dict) else {}
    except (OSError, ValueError):
        return {}


def write(journal):
    os.makedirs(HELPER, exist_ok=True)
    with open(f'{JOURNAL}.new', 'w', encoding='utf-8') as file:
        json.dump(journal, file, indent=1, sort_keys=True)
    os.replace(f'{JOURNAL}.new', JOURNAL)


def run(*command):
    done = subprocess.run(command, capture_output=True, text=True)
    return done.stdout.rstrip('\n') if done.returncode == 0 else MISSING


def current(channel, prop):
    if channel == 'gsettings':
        value = run('gsettings', 'get', *prop.split())
        # An empty answer is a setting that the system does not know.
        return value.strip("'") if value else MISSING
    return run('xfconf-query', '-c', channel, '-p', prop)


def put(channel, prop, kind, value):
    if channel == 'gsettings':
        command = ['gsettings', 'reset', *prop.split()] if value is MISSING else ['gsettings', 'set', *prop.split(), value]
    elif value is MISSING:
        command = ['xfconf-query', '-c', channel, '-p', prop, '-r']
    else:
        command = ['xfconf-query', '-c', channel, '-p', prop, '-n', '-t', kind, '-s', value]
    # Not every desktop has GNOME settings; xfconf has to work.
    subprocess.run(command, capture_output=True, check=channel != 'gsettings' and value is not MISSING)


def key(channel, prop):
    return f'{channel}\t{prop}'


def is_ours(entry, value):
    """Whether a value is what we wrote, or what was there when our last change stopped halfway."""
    return value == entry.get('ours') or 'changing' in entry and value == entry['changing']


def note(journal, channel, prop, kind, before, ours):
    """Writes down a change; the value from before stays, unless the setting was not ours any more."""
    entry = journal.get(key(channel, prop))
    if entry is None or not is_ours(entry, before):
        entry = {'before': before}
    journal[key(channel, prop)] = {**entry, 'type': kind, 'ours': ours}


def set_value(channel, prop, kind, value):
    journal = read()
    before = current(channel, prop)
    note(journal, channel, prop, kind, before, value)
    # Until the change is made, the value that it replaces counts as ours too.
    journal[key(channel, prop)]['changing'] = before
    write(journal)
    put(channel, prop, kind, value)
    del journal[key(channel, prop)]['changing']
    write(journal)


def undo(only=()):
    journal = read()
    for name, entry in sorted(journal.items()):
        channel, prop = name.split('\t', 1)
        if only and prop not in only:
            continue
        if is_ours(entry, current(channel, prop)):
            put(channel, prop, entry.get('type', 'string'), entry.get('before'))
        del journal[name]
    if journal:
        write(journal)
    elif os.path.exists(JOURNAL):
        os.remove(JOURNAL)


def ours(theme):
    """A theme that apply.sh made: the first line of the file that only ours have, in Ukrainian until 0.2.1."""
    try:
        with open(os.path.expanduser(f'~/.themes/{theme}/gtk-4.0/libadwaita.css'), encoding='utf-8') as file:
            return bool(re.match(r'/\* .*: (generated from|згенеровано з) #', file.readline()))
    except (OSError, UnicodeDecodeError):
        return False


def taken_over():
    """Which notes of "before" still count. All while our theme is on. After a theme of someone else only those of what
    is still ours: our icons, or our window frames."""
    if ours(current('xsettings', '/Net/ThemeName') or ''):
        return lambda channel, prop: True
    icons = current('xsettings', '/Net/IconThemeName') or ''
    own_icons = os.path.exists(os.path.expanduser(f'~/.local/share/icons/{icons}/fill.json')) or os.path.exists(f'{HELPER}/icon-set')
    frame = re.sub(r'(-Picom)?(-xhdpi)?$', '', current('xfwm4', '/general/theme') or '')
    own_frames = bool(frame) and ours(frame)
    return lambda channel, prop: (own_icons and prop in ('/Net/IconThemeName', '/Gtk/MenuImages')
                                  or own_frames and prop.startswith('/general/')
                                  or (own_icons or own_frames) and prop.endswith(' color-scheme'))


def migrate():
    """Notes of versions before 0.4: lines of channel, property, type and the value from before, empty for none.
    What is set now counts as ours where the notes still count."""
    journal = read()
    counts = taken_over()
    for name in ('before', 'buttons'):
        path = f'{HELPER}/{name}'
        if not os.path.exists(path):
            continue
        with open(path, encoding='utf-8') as file:
            lines = file.read().splitlines()
        for line in lines:
            parts = line.split('\t')
            if len(parts) != 4 or key(parts[0], parts[1]) in journal or name == 'before' and not counts(parts[0], parts[1]):
                continue
            channel, prop, kind, before = parts
            now = current(channel, prop)
            if now != (before or MISSING):
                journal[key(channel, prop)] = {'before': before or MISSING, 'type': kind, 'ours': now}
        os.remove(path)
    if journal:
        write(journal)


def main(words):
    if words[:1] == ['set'] and len(words) == 5:
        set_value(*words[1:])
    elif words[:1] == ['undo']:
        undo(words[1:])
    elif words == ['migrate']:
        migrate()
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
