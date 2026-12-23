#!/usr/bin/env python3
"""Carries out what the targets of a theme want from the system: the `steps` in its theme.json (src/targets/steps.ts).

steps.py check THEME                 whether the theme has steps that can be carried out; changes nothing
steps.py apply [--same] THEME FRAME ICONS
                                     does the steps of this desktop, then undoes what an earlier theme changed and this one
                                     does not. FRAME is the suffix of the window frames, ICONS the icon theme. --same says
                                     that the files of the theme did not change, so nobody has to read them again.
                                     Prints "changed" when something in the system is different now.
steps.py undo [TARGET...]            puts back what all or these targets changed
steps.py current theme|icons         the GTK or icon theme that is on now

This file knows kinds of steps, not targets. Everything goes through the journal, so every step can be undone.
"""
import json
import os
import platform
import re
import shutil
import subprocess
import sys

import journal

THEMES = os.path.expanduser('~/.themes')
ROOTS = {'config': '~/.config', 'data': '~/.local/share'}
# A theme can come from someone else, so its steps may touch only this. Nothing here can start a program.
SETTINGS = {
    'xsettings': r'/(Net/(ThemeName|IconThemeName)|Gtk/DecorationLayout)',
    'xfwm4': r'/general/(theme|title_alignment|button_layout)',
    'org.gnome.desktop.interface': 'color-scheme',
    'org.x.apps.portal': 'color-scheme',
    'org.cinnamon.theme': 'name',
    'org.cinnamon.desktop.interface': '(gtk|icon)-theme',
    'org.cinnamon.desktop.wm.preferences': 'button-layout',
    'xfce4-terminal': r'/color-(use-theme|foreground|background|palette|(cursor|selection)(-use-default)?|selection-background)',
    'org.xfce.mousepad.preferences.view': 'color-scheme',
}
PLACES = {
    'config': r'gtk-4\.0/[\w-]+\.css|kitty/(themes/onecoat|(dark|light|no-preference)-theme\.auto)\.conf|alacritty/themes/onecoat\.toml',
    'data': r'onecoat/(colours\.json|base16\.yaml)|flatpak/extension/org\.gtk\.Gtk3theme\.[\w.-]+/\w+/3\.22'
            r'|xfce4/terminal/colorschemes/onecoat\.theme|gtksourceview-[45]/styles/onecoat\.xml',
}
ADAPTERS = {'kvantum': ['qt.sh', 'theme'], 'corners': ['picom.sh', 'corners']}
# Where each desktop keeps the themes in use.
CURRENT = {
    'XFCE': {'theme': ('xsettings', '/Net/ThemeName'), 'icons': ('xsettings', '/Net/IconThemeName')},
    'X-CINNAMON': {'theme': ('gsettings', 'org.cinnamon.desktop.interface gtk-theme'), 'icons': ('gsettings', 'org.cinnamon.desktop.interface icon-theme')},
}


def desktops():
    """The names of the desktop. Without any, as in a terminal from outside, it is Xfce, which everything began with."""
    return [name.strip().upper() for name in os.environ.get('XDG_CURRENT_DESKTOP', '').split(':') if name.strip()] or ['XFCE']


def in_use(what):
    for name in desktops():
        if name in CURRENT:
            return journal.current(*CURRENT[name][what]) or ''
    return journal.current('gsettings', f'org.gnome.desktop.interface {"gtk" if what == "theme" else "icon"}-theme') or ''


def processor():
    """As Flatpak names it."""
    name = platform.machine()
    return 'i386' if re.fullmatch('i[3-6]86', name) else 'arm' if name.startswith('armv') else name


def place(path):
    """A path from ~, for the journal."""
    root, _, rest = path.partition(':')
    if not re.fullmatch(PLACES.get(root, ''), rest) or '..' in rest:
        raise ValueError(f'a theme may not write to {path}')
    return f'{ROOTS[root]}/{rest}'


def chosen(what):
    """Steps that wait for the user: apply.sh writes the choice down."""
    return what == 'programs' and os.path.exists(f'{journal.HELPER}/programs')


def source(folder, path):
    full = os.path.realpath(os.path.join(folder, path))
    if not full.startswith(os.path.realpath(folder) + os.sep) or not os.path.exists(full):
        raise ValueError(f'the theme has no {path}')
    return full


def load(theme, frame='', icons=''):
    """The steps of a theme for this desktop, checked and with their values. Raises ValueError before anything changes."""
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*', theme):
        raise ValueError(f'bad theme name {theme}')
    folder = f'{THEMES}/{theme}'
    try:
        with open(f'{folder}/theme.json', encoding='utf-8') as file:
            steps = json.load(file).get('steps')
    except (OSError, ValueError, AttributeError) as error:
        raise ValueError(f'cannot read the theme {theme}: {error}') from None
    if not isinstance(steps, list):
        raise ValueError(f'{theme} was made by an earlier version, which did not say how to apply it: make it again')
    here = desktops()
    names = {'{theme}': theme, '{frame}': frame, '{icons}': icons, '{arch}': processor()}

    def fill(text):
        return re.sub(r'\{\w+\}', lambda found: names.get(found[0], found[0]), text)
    wanted = []
    try:
        for step in steps:
            if step['desktops'] and not set(step['desktops']) & set(here):
                continue
            if 'needs' in step and not any(map(shutil.which, step['needs'])) or 'choice' in step and not chosen(step['choice']):
                continue
            step = {**step, **{key: fill(step[key]) for key in ('value', 'to') if key in step}}
            kind = step['do']
            if kind in ('xfconf', 'gsettings'):
                step['channel'], step['property'] = (step['channel'], step['property']) if kind == 'xfconf' else ('gsettings', f'{step["schema"]} {step["key"]}')
                group, name = (step['channel'], step['property']) if kind == 'xfconf' else (step['schema'], step['key'])
                if not re.fullmatch(SETTINGS.get(group, '(?!)'), name):
                    raise ValueError(f'a theme may not change {group} {name}')
            elif kind in ('file', 'folder', 'css'):
                step['from'], step['to'] = source(folder, step['from']), place(step['to'])
                if kind == 'css' and not re.fullmatch(r'[\w-]+\.css', step['beside']):
                    raise ValueError(f'bad name {step["beside"]}')
            elif kind == 'adapter' and step['name'] in ADAPTERS:
                step['values'] = [fill(value) for value in step['values']]
                if not all(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*', value) for value in step['values']):
                    raise ValueError(f'bad values for {step["name"]}')
            else:
                raise ValueError(f'unknown step {kind} {step.get("name", "")}'.rstrip())
            wanted.append(step)
    except (KeyError, TypeError, AttributeError) as error:
        raise ValueError(f'the steps of {theme} cannot be read: {error!r}') from None
    return wanted


def known(step):
    """gsettings fails for a schema or a key that the system does not have."""
    return step['do'] != 'gsettings' or journal.run('gsettings', 'get', step['schema'], step['key']) is not None


class Run:
    def __init__(self, theme):
        self.theme = theme
        self.done = set()
        self.changed = False
        self.failed = []

    def settle(self, channel, prop, before):
        self.done.add(journal.key(channel, prop))
        self.changed = self.changed or journal.current(channel, prop) != before

    def setting(self, step, value=None):
        channel, prop = step['channel'], step['property']
        before = journal.current(channel, prop)
        journal.set_value(channel, prop, 'bool' if step.get('type') == 'bool' else 'string', value or step['value'], step['target'])
        self.settle(channel, prop, before)

    def copy(self, channel, path, step):
        before = journal.current(channel, path)
        journal.place(channel, path, step['from'], step['target'])
        self.settle(channel, path, before)

    def free(self, channel, path):
        """Whether a place is empty or holds something of ours."""
        now = journal.current(channel, path)
        entry = journal.read().get(journal.key(channel, path))
        # Our own folder has nothing of anyone else.
        return (now is None and not os.path.lexists(journal.home(path))) or path.startswith('~/.local/share/onecoat/') or (entry is not None and journal.is_ours(entry, now)) or journal.generated(path)

    def css(self, step):
        path = step['to']
        if self.free('file', path):
            self.copy('file', path, step)
            return
        # A style sheet of the user, or of another program: ours comes after the last one that it imports already, so its
        # own rules still win. The file has to be there before the line: GTK drops a style sheet with a missing import.
        beside = f'{os.path.dirname(path)}/{step["beside"]}'
        if not self.free('file', beside) or not os.access(os.path.realpath(journal.home(path)), os.W_OK):
            raise OSError(f'kept your own {path}; libadwaita programs keep their colours')
        self.copy('file', beside, step)
        line = f'@import url("{step["beside"]}");'
        name = f'{path}\t{line}'
        now = journal.lines(journal.home(path))
        if line not in now:
            notes = journal.read()
            journal.note(notes, 'line', name, '', None, 'there', step['target'])
            journal.write(notes)
            after = max((i + 1 for i, one in enumerate(now) if re.match(r'\s*@(import|charset)\b', one)), default=0)
            journal.rewrite(journal.home(path), [*now[:after], line, *now[after:]])
            self.changed = True
        self.done.add(journal.key('line', name))

    def adapter(self, step):
        name, value = step['name'], ' '.join(step['values'])
        subprocess.run(['sh', f'{journal.HERE}/{ADAPTERS[name][0]}', *ADAPTERS[name][1:], *step['values']], check=True)
        if name in journal.ADAPTERS:
            notes = journal.read()
            journal.note(notes, 'adapter', name, '', journal.current('adapter', name), value, step['target'])
            journal.write(notes)
            self.done.add(journal.key('adapter', name))

    def step(self, step):
        kind = step['do']
        if kind in ('xfconf', 'gsettings'):
            if known(step):
                self.setting(step)
        elif kind == 'css':
            self.css(step)
        elif kind == 'adapter':
            self.adapter(step)
        else:
            if not self.free(kind, step['to']):
                raise OSError(f'kept your own {step["to"]}')
            self.copy(kind, step['to'], step)

    def all(self, steps, same):
        # Toolkits read a theme again only when its name changes. Sets of the system did not change.
        again = [] if same else [step for step in steps if 'reread' in step and step['value'].startswith(self.theme)
                                 and journal.current(step['channel'], step['property']) == step['value']]
        for step in again:
            self.setting(step, step['reread'])
        if again:
            subprocess.run(['sleep', '1'], check=False)
        for step in steps:
            try:
                self.step(step)
            except (OSError, subprocess.CalledProcessError) as error:
                # The desktop has to follow; a file that cannot be written, as on NixOS, stops nothing else.
                if step['do'] == 'xfconf':
                    raise
                self.failed.append(str(error))
        # An earlier theme changed something that this one leaves to the user, such as the side of the window buttons.
        left = [name for name, entry in journal.read().items() if entry.get('target') != journal.USER and name not in self.done]
        if left:
            journal.undo(lambda channel, prop, entry: journal.key(channel, prop) in left)
            self.changed = True


def apply(theme, frame, icons, same):
    # The scale of the screen may have changed since the frames were made.
    if not os.path.isdir(f'{THEMES}/{theme}{frame}'):
        frame = frame.removesuffix('-xhdpi')
    steps = load(theme, frame, icons)
    running = Run(theme)
    running.all(steps, same)
    for line in running.failed:
        print(line, file=sys.stderr)
    if running.changed:
        print('changed')


def main(words):
    try:
        if words[:1] == ['check'] and len(words) == 2:
            load(words[1])
        elif words[:1] == ['apply'] and len(words) in (4, 5):
            same = words[1] == '--same'
            apply(*words[2 if same else 1:], same)
        elif words[:1] == ['undo']:
            journal.undo(lambda channel, prop, entry: not words[1:] or entry.get('target') in words[1:])
        elif words in (['current', 'theme'], ['current', 'icons']):
            print(in_use(words[1]))
        else:
            sys.exit(__doc__)
    except (ValueError, OSError) as error:
        sys.exit(str(error))
    except subprocess.CalledProcessError as error:
        sys.exit(f'{" ".join(error.cmd)}: {(error.stderr or "").strip() if isinstance(error.stderr, str) else "failed"}')


if __name__ == '__main__':
    main(sys.argv[1:])
