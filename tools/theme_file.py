#!/usr/bin/env python3
"""Reads what a theme is made from. Everything that has to know it asks here.

theme_file.py THEME            the choice as JSON, for generator.js
theme_file.py --mode THEME     light or dark
theme_file.py --window THEME   on which side its windows have their buttons, where the title is, and how round windows, menus
                               and tooltips are
theme_file.py --folders FOLDER FRAME ICONS
                               where the folders of a made theme go, one line each: themes or icons, and the suffix after the
                               name. FOLDER is the theme folder; the other two are for themes of earlier versions, which do
                               not say it: the suffix of the window frames (may be empty) and of the icons.

THEME is a JSON file, the name of a theme in ~/.themes, or a name of the kind that versions before 0.4 had:
M3-COLOUR-Dark|Light[-Vibrant][-Contrast][-Tint0|2|3][-Comfortable], where COLOUR is one from wheel.json or RRGGBB.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
THEMES = os.path.expanduser('~/.themes')


def read(path):
    with open(path, encoding='utf-8') as file:
        return json.load(file)


def old_name(name):
    found = re.fullmatch(r'M3-(\w+)-(Dark|Light)(-Vibrant)?(-Contrast)?(?:-Tint([0-3]))?(-Comfortable)?', name)
    if not found:
        return None
    seeds = {colour['name']: colour['seed'] for colour in read(f'{HERE}/wheel.json')['colours']}
    seed = seeds.get(found[1]) or (re.fullmatch('[0-9A-F]{6}', found[1]) and f'#{found[1]}')
    if not seed:
        return None
    options = {'seed': seed, 'variant': 'vibrant' if found[3] else 'tonal', 'tint': found[5] or '1',
               'density': 'comfortable' if found[6] else 'compact', 'contrast': 'high' if found[4] else 'standard'}
    return {'format': 1, 'style': 'material', 'options': options, 'overrides': {}, 'mode': found[2].lower()}


def load(theme):
    """The choice behind a theme, or None when it is not one of ours. A broken file raises ValueError."""
    if theme.endswith('.json'):
        path = theme
    elif not theme or '/' in theme or theme.startswith('.'):
        return None
    else:
        path = f'{THEMES}/{theme}/theme.json'
        if not os.path.isfile(path):
            return old_name(theme)
    choice = read(path)
    if not isinstance(choice, dict) or choice.get('format') != 1:
        raise ValueError(f'{path} is not a theme file of format 1')
    return choice


def other_mode(theme):
    """The name of the light half for a dark theme, and the other way round."""
    return re.sub(r'-(Dark|Light)(?=-|$)', lambda found: {'Dark': '-Light', 'Light': '-Dark'}[found[1]], theme, count=1)


def folders(folder, frame, icons):
    """Pairs of a place and a suffix. A suffix is checked, because apply.sh puts it into paths."""
    try:
        listed = read(f'{folder}/theme.json').get('folders')
    except (OSError, ValueError, AttributeError):
        listed = None
    if not isinstance(listed, dict):
        listed = {'': 'themes', **({frame: 'themes'} if frame else {}), icons: 'icons'}
    return [(place, suffix) for suffix, place in listed.items()
            if place in ('themes', 'icons') and re.fullmatch(r'(-[A-Za-z0-9][A-Za-z0-9_-]*)?', suffix)]


def main(words):
    if words[:1] == ['--folders']:
        if len(words) != 4:
            sys.exit(__doc__)
        for place, suffix in folders(*words[1:]):
            print(place, suffix)
        return
    what = words.pop(0) if words and words[0] in ('--mode', '--window') else ''
    if len(words) != 1:
        sys.exit(__doc__)
    try:
        choice = load(words[0])
    except (OSError, ValueError) as error:
        sys.exit(f'cannot read {words[0]}: {error}')
    if what == '--window':
        window = (choice or {}).get('window', {})
        corners = window.get('corners')
        known = isinstance(corners, list) and len(corners) == 3 and all(isinstance(one, int) and 0 <= one < 100 for one in corners)
        print('left' if window.get('side') == 'left' else 'right', 'center' if window.get('title') == 'center' else 'left', *(corners if known else (16, 12, 6)))
    elif choice is None:
        sys.exit(f'unknown theme "{words[0]}": use a file.json, or M3-COLOUR-Dark|Light[-Vibrant][-Contrast][-Tint0|2|3][-Comfortable], where COLOUR is a name from the wheel in the window or RRGGBB')
    elif what == '--mode':
        print('light' if choice.get('mode') == 'light' else 'dark')
    else:
        print(json.dumps({key: choice[key] for key in ('format', 'name', 'style', 'options', 'overrides') if key in choice}))


if __name__ == '__main__':
    main(sys.argv[1:])
