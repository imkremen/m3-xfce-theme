#!/usr/bin/env python3
"""Changes of the system that can always be taken back. steps.py and apply.sh change things only here.

journal.py set CHANNEL PROPERTY TYPE VALUE    sets an xfconf property; CHANNEL gsettings with PROPERTY "SCHEMA KEY"
                                             sets a GNOME setting (TYPE is not used there)
journal.py migrate                            takes over the notes of versions before 0.4 and what they left

Before the first change of a thing the journal writes down what it was, and with each change what we wrote. A thing that
someone changed after us is theirs: the next change writes down their value as the one to go back to, and undo leaves
it as it is. So nothing has to be written down by hand, and undo needs no list of its own. The note is written before
the change itself, and undo crosses out one note after the other: what stops halfway is finished the next time.

Besides xfconf channels and `gsettings` there are these channels:
file      PROPERTY is a path from ~, the value a hash of its contents
folder    the same for a whole folder
line      PROPERTY is a path from ~, a tab and a line of ours in a file of the user
adapter   PROPERTY is the name of a script in ADAPTERS, the value what it was told
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
HELPER = os.path.expanduser('~/.local/share/onecoat')
JOURNAL = f'{HELPER}/journal.json'
# A thing that did not exist: undo removes it again.
MISSING = None
# How each adapter is undone. They keep what was there before themselves.
ADAPTERS = {'kvantum': ['qt.sh', 'off']}
# Changes that belong to no target, but to a choice of the user such as --menu-icons.
USER = 'user'


def read(path=None):
    try:
        with open(path or JOURNAL, encoding='utf-8') as file:
            found = json.load(file)
        return found if isinstance(found, dict) else {}
    except (OSError, ValueError):
        return {}


def write(journal):
    """The order of the lines is the order of the changes."""
    if not journal:
        if os.path.exists(JOURNAL):
            os.remove(JOURNAL)
        return
    os.makedirs(HELPER, exist_ok=True)
    with open(f'{JOURNAL}.new', 'w', encoding='utf-8') as file:
        json.dump(journal, file, indent=1)
    os.replace(f'{JOURNAL}.new', JOURNAL)


def run(*command):
    """What a command prints, or nothing when it fails or the system does not have it."""
    try:
        done = subprocess.run(command, capture_output=True, text=True)
    except OSError:
        return MISSING
    return done.stdout.rstrip('\n') if done.returncode == 0 else MISSING


def home(path):
    return os.path.expanduser(path)


def contents(path):
    """A hash of a file or a folder, or nothing when it is not there."""
    if os.path.isdir(path):
        digest = hashlib.sha256()
        for folder, folders, files in os.walk(path):
            folders.sort()
            for name in sorted(files):
                full = os.path.join(folder, name)
                digest.update(f'{os.path.relpath(full, path)}\0{contents(full)}\0'.encode())
        return digest.hexdigest()
    try:
        with open(path, 'rb') as file:
            return hashlib.sha256(file.read()).hexdigest()
    except OSError:
        return MISSING


def lines(path):
    with open(path, encoding='utf-8', newline='') as file:
        return file.read().split('\n')


def rewrite(path, all_lines):
    """In place, so that a link of the user stays a link."""
    with open(path, 'w', encoding='utf-8', newline='') as file:
        file.write('\n'.join(all_lines))


def current(channel, prop):
    if channel == 'gsettings':
        value = run('gsettings', 'get', *prop.split())
        # An empty answer is a setting that the system does not know.
        return value.strip("'") if value else MISSING
    if channel in ('file', 'folder'):
        return contents(home(prop))
    if channel == 'line':
        path, line = prop.split('\t', 1)
        try:
            return 'there' if line in lines(home(path)) else MISSING
        except (OSError, UnicodeDecodeError):
            return MISSING
    if channel == 'adapter':
        return read().get(key(channel, prop), {}).get('ours')
    return run('xfconf-query', '-c', channel, '-p', prop)


def put(channel, prop, kind, value):
    if channel in ('file', 'folder', 'line', 'adapter'):
        if value is not MISSING:
            raise ValueError(f'{channel} has no value to put back')
        remove(channel, prop)
        return
    if channel == 'gsettings':
        command = ['gsettings', 'reset', *prop.split()] if value is MISSING else ['gsettings', 'set', *prop.split(), value]
    elif value is MISSING:
        command = ['xfconf-query', '-c', channel, '-p', prop, '-r']
    else:
        command = ['xfconf-query', '-c', channel, '-p', prop, '-n', '-t', kind, '-s', value]
    # Not every desktop has GNOME settings; xfconf has to work.
    try:
        subprocess.run(command, capture_output=True, check=channel != 'gsettings' and value is not MISSING)
    except FileNotFoundError:
        if value is not MISSING:
            raise


def remove(channel, prop):
    if channel == 'adapter':
        if prop in ADAPTERS:
            subprocess.run(['sh', f'{HERE}/{ADAPTERS[prop][0]}', *ADAPTERS[prop][1:]], check=True)
        return
    path, _, line = prop.partition('\t')
    path = home(path)
    if channel == 'line':
        left = lines(path)
        left.remove(line)
        rewrite(path, left)
    elif os.path.isdir(path) and not os.path.islink(path):
        shutil.rmtree(path)
    else:
        os.remove(path)


def key(channel, prop):
    return f'{channel}\t{prop}'


def is_ours(entry, value):
    """Whether a value is what we wrote, or what was there when our last change stopped halfway."""
    return value == entry.get('ours') or 'changing' in entry and value == entry['changing']


def note(journal, channel, prop, kind, before, ours, target=None):
    """Writes down a change; the value from before stays, unless the thing was not ours any more."""
    entry = journal.get(key(channel, prop))
    if entry is None or not is_ours(entry, before):
        entry = {'before': before}
    journal[key(channel, prop)] = {**entry, 'type': kind, 'ours': ours, **({'target': target} if target else {})}


def set_value(channel, prop, kind, value, target=USER):
    before = current(channel, prop)
    journal = read()
    note(journal, channel, prop, kind, before, value, target)
    entry = journal[key(channel, prop)]
    entry.pop('changing', None)
    if before == value:
        write(journal)
        return
    # Until the change is made, the value that it replaces counts as ours too.
    entry['changing'] = before
    write(journal)
    put(channel, prop, kind, value)
    del entry['changing']
    write(journal)


def place(channel, prop, source, target):
    """A file or folder of ours at a path from ~, complete or not at all. Whether it may go there the caller has to know."""
    path = home(prop)
    ours = contents(source)
    journal = read()
    before = current(channel, prop)
    if before == ours and key(channel, prop) in journal:
        note(journal, channel, prop, '', before, ours, target)
        journal[key(channel, prop)].pop('changing', None)
        write(journal)
        return
    # Nothing of anyone else is ever replaced, so there is nothing to go back to.
    entry = journal.get(key(channel, prop), {})
    made, folder = entry.get('folders', []), os.path.dirname(path)
    while not os.path.isdir(folder):
        made = [*made, f'~{folder[len(home("~")):]}']
        folder = os.path.dirname(folder)
    journal[key(channel, prop)] = {'before': MISSING, 'type': '', 'ours': ours, 'target': target, **({'folders': made} if made else {}), 'changing': before}
    write(journal)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    new = f'{path}.onecoat-new'
    if channel == 'folder':
        shutil.rmtree(new, ignore_errors=True)
        shutil.copytree(source, new)
        if os.path.isdir(path):
            shutil.rmtree(path)
    else:
        shutil.copyfile(source, new)
    os.replace(new, path)
    del journal[key(channel, prop)]['changing']
    write(journal)


def undo(wanted=lambda channel, prop, entry: True):
    """Puts back what was there before, the last change first."""
    for name, entry in reversed(list(read().items())):
        channel, prop = name.split('\t', 1)
        if not wanted(channel, prop, entry):
            continue
        now = current(channel, prop)
        if is_ours(entry, now) and now != entry.get('before'):
            put(channel, prop, entry.get('type', 'string'), entry.get('before'))
        journal = read()
        journal.pop(name, None)
        # Folders that we made for a file of ours go too. One that has another file of ours goes with that one.
        for folder in entry.get('folders', []):
            try:
                os.rmdir(home(folder))
            except OSError:
                other = next((one for of, one in journal.items() if of.split('\t')[1].startswith(f'{folder}/')), None)
                if other is not None:
                    other['folders'] = [*other.get('folders', []), folder]
        write(journal)


def generated(path):
    """A file of ours: its first line says so, in Ukrainian until 0.2.1."""
    try:
        with open(home(path), encoding='utf-8') as file:
            return bool(re.match(r'/\* .*: (generated from|згенеровано з) #', file.readline()))
    except (OSError, UnicodeDecodeError):
        return False


def ours(theme):
    """A theme that apply.sh made."""
    return generated(f'~/.themes/{theme}/gtk-4.0/libadwaita.css')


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
    What is set now counts as ours where the notes still count. Their files and Kvantum were in no notes at all."""
    journal = read()
    counts = taken_over()
    for name in ('before', 'buttons'):
        path = f'{HELPER}/{name}'
        if not os.path.exists(path):
            continue
        with open(path, encoding='utf-8') as file:
            notes = file.read().splitlines()
        for line in notes:
            parts = line.split('\t')
            if len(parts) != 4 or key(parts[0], parts[1]) in journal or name == 'before' and not counts(parts[0], parts[1]):
                continue
            channel, prop, kind, before = parts
            now = current(channel, prop)
            if now != (before or MISSING):
                journal[key(channel, prop)] = {'before': before or MISSING, 'type': kind, 'ours': now}
        os.remove(path)
    style = '~/.config/gtk-4.0/gtk.css'
    if key('file', style) not in journal and generated(style):
        journal[key('file', style)] = {'before': MISSING, 'type': '', 'ours': contents(home(style))}
    if key('adapter', 'kvantum') not in journal and os.path.exists(f'{HELPER}/qt'):
        journal[key('adapter', 'kvantum')] = {'before': MISSING, 'type': '', 'ours': ''}
    # The first journals did not say what a change was for. All but one belonged to the theme.
    for name, entry in journal.items():
        entry.setdefault('target', USER if name.endswith('/Gtk/MenuImages') else 'earlier')
    if journal:
        write(journal)


def main(words):
    if words[:1] == ['set'] and len(words) == 5:
        set_value(*words[1:])
    elif words == ['migrate']:
        migrate()
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
