#!/usr/bin/env python3
"""Draws the same windows with two versions of the generator and tells what looks different.

python3 test/pictures/compare.py [BEFORE] [FOLDER]
BEFORE is a commit (default: origin/main) or a path to its generator.js. The pictures stay in FOLDER
(default: dist/pictures); nothing is sent anywhere. A difference is not an error: look whether you meant it.
Needs xvfb, gjs, python3-gi, python3-gi-cairo, python3-cairo and, for each toolkit, its library or program; toolkits that are missing are named and left out.
"""
import concurrent.futures
import contextlib
import json
import os
import shutil
import subprocess
import sys
import tempfile

import cairo

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
VIOLET = {'seed': '#6750A4'}
LOUD = {'seed': '#3A6A20', 'contrast': 'high', 'density': 'comfortable'}
# Style, mode and options. `OLD` are the names of the same themes for generators up to 0.3.0, which knew no theme files.
THEMES = {
    'material-dark': ('material', 'dark', VIOLET),
    'material-light': ('material', 'light', VIOLET),
    'material-loud': ('material', 'light', {**LOUD, 'variant': 'vibrant', 'tint': 3}),
    'facet-dark': ('facet', 'dark', {'seed': '#36618E'}),
    'facet-light': ('facet', 'light', {'seed': '#36618E'}),
    'facet-loud': ('facet', 'dark', LOUD),
    'pearl-dark': ('pearl', 'dark', {'seed': '#36618E'}),
    'pearl-light': ('pearl', 'light', {'seed': '#36618E'}),
    'pearl-loud': ('pearl', 'light', LOUD),
}
OLD = {'material-dark': 'M3-Violet-Dark', 'material-light': 'M3-Violet-Light', 'material-loud': 'M3-Green-Light-Vibrant-Contrast-Tint3-Comfortable'}
TOOLKITS = ['gtk2', 'gtk3', 'gtk4', 'qt', 'cinnamon', 'openbox']
MISSING = 77


def make(generator, home, label):
    """A home folder with one theme, as apply.sh would leave it, but with fixed fonts and no animations. Returns the name
    of the theme, or None if this generator does not have the style."""
    themes, icons = f'{home}/.themes', f'{home}/.local/share/icons'
    made = f'{home}/made'
    for folder in (themes, icons, made, f'{home}/.config/Kvantum'):
        os.makedirs(folder)
    style, mode, options = THEMES[label]
    with open(generator, encoding='utf-8') as file:
        old = 'theme.json' not in file.read()
    if old:
        if label not in OLD:
            return None
        arguments = [OLD[label], made, 'rounded', '']
    else:
        arguments = [f'{home}/choice.json', mode, made, 'rounded']
        with open(arguments[0], 'w', encoding='utf-8') as file:
            json.dump({'format': 1, 'style': style, 'options': options}, file)
    # Without the name of a desktop every target is made.
    env = {key: value for key, value in os.environ.items() if key != 'XDG_CURRENT_DESKTOP'}
    done = subprocess.run(['gjs', '-m', generator, *arguments], capture_output=True, text=True, env=env)
    if done.returncode:
        if 'style' in done.stderr:
            return None
        raise SystemExit(f'{label}: {done.stderr}')
    name = OLD[label] if old else done.stdout.strip()
    shutil.move(f'{made}/{name}', themes)
    shutil.move(f'{made}/{name}-Icons', icons)
    with open(f'{home}/.gtkrc-2.0', 'w') as file:
        file.write(f'gtk-theme-name="{name}"\ngtk-icon-theme-name="{name}-Icons"\ngtk-font-name="DejaVu Sans 10"\n')
    with open(f'{home}/.config/Kvantum/kvantum.kvconfig', 'w') as file:
        file.write(f'[General]\ntheme={name}\n')
    return name


@contextlib.contextmanager
def screen():
    """A display of its own: windows that share one take the focus from each other, and that changes how they look."""
    reading, writing = os.pipe()
    server = subprocess.Popen(['Xvfb', '-displayfd', str(writing), '-screen', '0', '1920x2400x24', '-nolisten', 'tcp'],
                              pass_fds=[writing], stderr=subprocess.DEVNULL)
    os.close(writing)
    try:
        with os.fdopen(reading) as answer:
            number = answer.readline().strip()
        if not number:
            raise SystemExit('Xvfb did not start')
        yield f':{number}'
    finally:
        server.terminate()
        server.wait()


def draw(toolkit, home, name, picture):
    env = {**os.environ, 'HOME': home, 'XDG_CONFIG_HOME': f'{home}/.config', 'XDG_DATA_HOME': f'{home}/.local/share', 'THEME': name,
           'GTK_THEME': name, 'GTK2_RC_FILES': f'{home}/.gtkrc-2.0', 'QT_STYLE_OVERRIDE': 'kvantum', 'QT_QPA_PLATFORM': 'xcb', 'GDK_BACKEND': 'x11', 'GSK_RENDERER': 'cairo',
           'LC_ALL': 'C.UTF-8', 'NO_AT_BRIDGE': '1', 'GTK_A11Y': 'none', 'GSETTINGS_BACKEND': 'memory', 'PYTHONDONTWRITEBYTECODE': '1'}
    with screen() as display:
        done = subprocess.run([sys.executable, f'{HERE}/{toolkit}.py', picture], env={**env, 'DISPLAY': display}, capture_output=True, text=True, timeout=60)
    if done.returncode == MISSING:
        return done.stderr.strip().splitlines()[-1]
    if done.returncode or not os.path.exists(picture):
        raise SystemExit(f'{toolkit} {name}: exit {done.returncode}\n{done.stderr}')
    return None


def difference(before, after):
    """How many pixels differ and the box around them, as text. Empty when the pictures are the same."""
    first, second = cairo.ImageSurface.create_from_png(before), cairo.ImageSurface.create_from_png(after)
    size, other = [(one.get_width(), one.get_height()) for one in (first, second)]
    if size != other:
        return f'{size[0]}×{size[1]} is now {other[0]}×{other[1]}'
    rows, stride = [], first.get_stride()
    one, two = bytes(first.get_data()), bytes(second.get_data())
    for y in range(size[1]):
        a, b = one[y * stride:y * stride + size[0] * 4], two[y * stride:y * stride + size[0] * 4]
        if a != b:
            rows.append((y, [x for x in range(size[0]) if a[x * 4:x * 4 + 4] != b[x * 4:x * 4 + 4]]))
    if not rows:
        return ''
    left, right = min(row[0] for _, row in rows), max(row[-1] for _, row in rows)
    return f'{sum(len(row) for _, row in rows)} pixels, x {left}–{right}, y {rows[0][0]}–{rows[-1][0]}'


def main():
    before = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
    folder = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else f'{ROOT}/dist/pictures')
    shutil.rmtree(folder, ignore_errors=True)
    os.makedirs(folder)
    with tempfile.TemporaryDirectory() as work, concurrent.futures.ThreadPoolExecutor(os.cpu_count()) as pool:
        generators = {'before': f'{work}/generator.js', 'after': f'{ROOT}/tools/generator.js'}
        if os.path.isfile(before):
            shutil.copyfile(before, generators['before'])
        else:
            with open(generators['before'], 'wb') as file:
                subprocess.run(['git', 'show', f'{before}:tools/generator.js'], cwd=ROOT, stdout=file, check=True)
        homes = [(version, label) for version in generators for label in THEMES]
        names = dict(zip(homes, pool.map(lambda job: make(generators[job[0]], f'{work}/{job[0]}/{job[1]}', job[1]), homes)))
        jobs = [(toolkit, label, version) for toolkit in TOOLKITS for label in THEMES for version in generators if names[version, label]]
        lacking = dict(zip(jobs, pool.map(lambda job: draw(job[0], f'{work}/{job[2]}/{job[1]}', names[job[2], job[1]], f'{folder}/{job[0]}-{job[1]}-{job[2]}.png'), jobs)))
    lines = ['| Window | Theme | Difference |', '|---|---|---|']
    for toolkit in TOOLKITS:
        reason = lacking[toolkit, 'material-dark', 'after']
        if reason:
            lines.append(f'| {toolkit} | | not drawn: {reason} |')
            continue
        for name in THEMES:
            if not names['before', name] or lacking[toolkit, name, 'before']:
                lines.append(f'| {toolkit} | {name} | new |')
                continue
            lines.append(f'| {toolkit} | {name} | {difference(*(f"{folder}/{toolkit}-{name}-{version}.png" for version in generators)) or "none"} |')
    text = '\n'.join(lines)
    print(text)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as file:
            file.write(f'### Pictures, compared with {before[:12]}\n\n{text}\n')


if __name__ == '__main__':
    main()
