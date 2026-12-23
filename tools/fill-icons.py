#!/usr/bin/env python3
"""Bring the icons of Papirus and of installed programs into the look of our icon theme.

Usage: fill-icons.py FOLDER_OF_THE_ICON_THEME (apply.sh runs it after copying the theme)
       fill-icons.py --login (runs when the user logs in: the icon theme in use, for programs installed since)

The theme draws several hundred names, Papirus has thousands. Every name that is left out would show up in
another style, so this gives each of them one of our drawings, or our tile with the logo of the program on it.
The file SETTINGS/logos says whether large logos keep their colours (color) or not (mono, also without the file).
Colours and rules come from fill.json, which the generator writes; there are none here.
"""
import base64
import fcntl
import json
import os
import re
import shutil
import subprocess
import sys

ICONS = '/usr/share/icons'
PIXMAPS = '/usr/share/pixmaps'
SIZES = ('48x48', '64x64', '32x32', '24x24', '22x22', '16x16')
# Where programs put their menu entries and pictures: the system, Flatpak, the user.
SHARES = [os.path.expanduser(path) for path in (
    '/usr/share', '/usr/local/share', '/var/lib/flatpak/exports/share', '~/.local/share/flatpak/exports/share', '~/.local/share')]
SETTINGS = os.path.expanduser('~/.local/share/onecoat')
# A settings or system name without a drawing of its own gets this one.
GROUPS = [
    ('^preferences-|^cinnamon-|^cs-|-settings$|-preferences$', 'preferences-system'),
    ('^applications-', 'applications-other'),
]

# An installed program without an outline of its own gets the drawing of what it is for (Categories in its menu entry).
PURPOSES = [
    ('TextEditor', 'accessories-text-editor'), ('Calculator', 'accessories-calculator'), ('TerminalEmulator', 'utilities-terminal'),
    ('WebBrowser', 'web-browser'), ('Email', 'internet-mail'), ('FileManager', 'system-file-manager'), ('Archiving', 'file-roller'),
    ('Dictionary', 'accessories-dictionary'), ('Calendar', 'office-calendar'), ('ContactManagement', 'x-office-address-book'),
    ('Clock', 'clock'), ('Spreadsheet', 'x-office-spreadsheet'), ('Presentation', 'x-office-presentation'), ('WordProcessor', 'x-office-document'),
    ('Photography', 'camera-photo'), ('Scanning', 'scanner'), ('Mixer', 'multimedia-volume-control'), ('Video', 'multimedia-video-player'),
    ('Audio', 'multimedia-audio-player'), ('Monitor', 'utilities-system-monitor'), ('IDE', 'applications-development'), ('Game', 'applications-games'),
]
# What programs add to their icon name for the picture in the tray.
TRAY = r'[-_.](tray|tray-?icon|systray|panel|indicator|appindicator)$'


def read(path):
    with open(path, encoding='utf-8', errors='replace') as file:
        return file.read()


def names(folder):
    try:
        # In order: which of several names becomes the file and which the link must not differ from run to run, or
        # apply.sh takes the same theme for a new one.
        return sorted(f[:-4] for f in os.listdir(folder) if f.endswith('.svg'))
    except FileNotFoundError:
        return []


def inline(source):
    """An SVG or PNG picture as a drawing that fits the middle of the 48 px tile."""
    if source.endswith('.svg'):
        text = read(source)
        root = re.search(r'<svg\b[^>]*>', text)
        if not root or '</svg>' not in text or '<!ENTITY' in text:
            return None
        body = text[root.end():text.rindex('</svg>')]
        box = re.search(r'viewBox="([^"]+)"', root[0])
        if box:
            x, y, width, height = map(float, re.split(r'[ ,]+', box[1].strip()))
        else:
            sizes = [re.search(rf'\b{side}="([\d.]+)', root[0]) for side in ('width', 'height')]
            if not all(sizes):
                return None
            x, y, width, height = 0, 0, float(sizes[0][1]), float(sizes[1][1])
        spaces = ' '.join(re.findall(r'xmlns:\w+="[^"]*"', root[0]))
    else:
        with open(source, 'rb') as file:
            data = file.read()
        if data[:8] != b'\x89PNG\r\n\x1a\n':
            return None
        x, y, width, height, spaces = 0, 0, 48, 48, 'xmlns:xlink="http://www.w3.org/1999/xlink"'
        body = f'<image width="48" height="48" xlink:href="data:image/png;base64,{base64.b64encode(data).decode()}"/>'
    if min(width, height) <= 0:
        return None
    scale = 30 / max(width, height)
    left, top = 24 - (x + width / 2) * scale, 24 - (y + height / 2) * scale
    return f'<g {spaces} transform="translate({left:.3f} {top:.3f}) scale({scale:.5f})">{body}</g>'


def pictures(root):
    """The folder of this build inside the theme (see ownFolder in src/generate.ts)."""
    first = re.search(r'^Directories=([^/,]+)/', read(f'{root}/index.theme'), re.M)
    return f'{root}/{first[1]}'


def one_colour():
    try:
        return read(f'{SETTINGS}/logos').strip() != 'color'
    except FileNotFoundError:
        return True


class Theme:
    def __init__(self, root):
        self.root = pictures(root)
        self.rules = json.loads(read(f'{root}/fill.json'))
        self.parents = re.search(r'^Inherits=(.*)$', read(f'{root}/index.theme'), re.M)[1].split(',')
        self.own = {}
        self.added = 0
        for context in ('places', 'mimetypes', 'apps'):
            for name in names(f'{self.root}/scalable/{context}'):
                self.own[name] = context
        self.flat = {name: c for c in ('status', 'actions') for name in names(f'{self.root}/scalable/{c}')}
        self.symbolic = {}
        for size in ('16', '24', '48'):
            for file in os.listdir(f'{self.root}/symbolic/{size}'):
                self.symbolic.setdefault(file.split('-symbolic.')[0], file[file.rindex('-symbolic.'):])

        # Outlines of well-known programs, see import-arcticons.py. Without the file small logos become one colour.
        try:
            found = json.loads(read(f'{os.path.dirname(os.path.abspath(__file__))}/arcticons.json'))
        except FileNotFoundError:
            found = {'drawings': {}, 'names': {}}
        self.outlines = {name.lower(): drawing for name, drawing in found['drawings'].items()}
        for name, of in found['names'].items():
            self.outlines.setdefault(name.lower(), found['drawings'][of])
        self.outlined = 0
        self.installed = installed()
        # The theme keeps a note of its own, so that apply.sh can tell whether the system copy differs.
        self.mono = one_colour()
        with open(f'{root}/logos', 'w', encoding='utf-8') as file:
            file.write('mono\n' if self.mono else 'color\n')

    def outline(self, called, rules):
        """The outline of a program that goes by any of these names, drawn by these rules."""
        own = next((rules['outlines'][name] for name in called if name in rules['outlines']), None)
        if own:
            return own
        drawing = next((self.outlines[name.lower()] for name in called if name.lower() in self.outlines), None)
        return drawing and rules['line'].replace('%s', drawing).replace('{color}', re.search('stroke="(#[^"]+)"', rules['line'])[1])

    def link(self, target, path):
        if not os.path.lexists(path):
            os.symlink(target, path)
            self.added += 1

    def known(self, name):
        return name in self.own or name in self.flat

    def repeat(self, name, of):
        """Give `name` the drawing of `of`."""
        if self.known(name) or not self.known(of):
            return False
        if of in self.own:
            context = self.own[of]
            for size in ('small', 'scalable'):
                if os.path.lexists(f'{self.root}/{size}/{context}/{of}.svg'):
                    self.link(f'{of}.svg', f'{self.root}/{size}/{context}/{name}.svg')
            self.own[name] = context
        else:
            context = self.flat[of]
            self.link(f'{of}.svg', f'{self.root}/scalable/{context}/{name}.svg')
            self.flat[name] = context
        return True

    def purpose(self, called):
        kinds = {kind for name in called for kind in self.installed.get(name, ())}
        return next((drawing for kind, drawing in PURPOSES if kind in kinds and drawing in self.own), None)

    def logo(self, name, large, small=None, also=()):
        """A program keeps its logo: on the common tile, and in one colour when small, like the outlines around it."""
        drawing = inline(large)
        if not drawing or self.known(name):
            return False
        outline = self.outline([name, *also], self.rules)
        purpose = None if outline or small else self.purpose([name, *also])
        if purpose and self.mono:
            return self.repeat(name, purpose)
        with open(f'{self.root}/scalable/apps/{name}.svg', 'w', encoding='utf-8') as file:
            mono = self.rules['mono']
            file.write(self.mono and self.outline([name, *also], mono) or (mono['logo'] if self.mono else self.rules['tile']).replace('%s', drawing))
        if outline:
            with open(f'{self.root}/small/apps/{name}.svg', 'w', encoding='utf-8') as file:
                file.write(outline)
            self.outlined += 1
        elif purpose:
            os.symlink(f'../{self.own[purpose]}/{purpose}.svg', f'{self.root}/small/apps/{name}.svg')
        elif small:
            # A copy, because a link to /usr/share leads nowhere inside Flatpak.
            shutil.copyfile(small, f'{self.root}/small/apps/{name}.svg')
        else:
            with open(f'{self.root}/small/apps/{name}.svg', 'w', encoding='utf-8') as file:
                file.write(self.rules['small'].replace('%s', drawing))
        self.own[name] = 'apps'
        self.added += 1
        return True


def link_copies(root):
    """Names that share a drawing with another one: the generator writes each drawing once."""
    for path, target in json.loads(read(f'{root}/links.json')).items():
        if not os.path.lexists(f'{pictures(root)}/{path}'):
            os.symlink(target, f'{pictures(root)}/{path}')


def chain(path):
    """Names that a link of Papirus leads through."""
    while os.path.islink(path):
        path = os.path.normpath(os.path.join(os.path.dirname(path), os.readlink(path)))
        yield os.path.basename(path)[:-4]


def papirus_files(context):
    """Name: largest file."""
    found = {}
    for size in SIZES:
        for name in names(f'{ICONS}/Papirus/{size}/{context}'):
            found.setdefault(name, f'{ICONS}/Papirus/{size}/{context}/{name}.svg')
    return found


def tray_file(theme, name):
    """One-colour drawing of Papirus for the tray, in its dark or light form."""
    for base in theme.parents:
        for size in ('24x24', '22x22'):
            path = f'{ICONS}/{base}/{size}/panel/{name}.svg'
            if os.path.exists(path):
                return path
    return None


def shorter(name):
    while '-' in name:
        name = name.rsplit('-', 1)[0]
        yield name


def fill(theme):
    def alike(name, path):
        return any(theme.repeat(name, of) for of in chain(path))

    for name, path in papirus_files('places').items():
        if theme.known(name) or alike(name, path):
            continue
        kind = re.match(r'(folder|user)(?:-[a-z]+)??-([a-z]+)$', name)
        if kind and theme.repeat(name, f'{kind[1]}-{kind[2]}'):
            continue
        if name.startswith('folder'):
            theme.repeat(name, 'folder')

    for name, path in papirus_files('mimetypes').items():
        if theme.known(name) or alike(name, path):
            continue
        theme.repeat(name, next(page for pattern, page in theme.rules['documents'] if re.search(pattern, name)))

    for name, path in papirus_files('devices').items():
        if not theme.known(name) and not alike(name, path):
            any(theme.repeat(name, of) for of in shorter(re.sub('^(gnome-dev|blueman)-', '', name) + '-'))

    for context in ('actions', 'status', 'emblems'):
        for name, path in papirus_files(context).items():
            if not theme.known(name):
                alike(name, path)

    programs = papirus_files('apps')
    called = {}
    for name, path in programs.items():
        for of in chain(path):
            called.setdefault(of, []).append(name)
    # Real files first, so that links between programs find the tile of the real one.
    for name, path in sorted(programs.items(), key=lambda item: os.path.islink(item[1])):
        if theme.known(name) or alike(name, path):
            continue
        if any(re.search(pattern, name) and theme.repeat(name, of) for pattern, of in GROUPS):
            continue
        theme.logo(name, path, tray_file(theme, name), sorted(called.get(name, [])))

    for context in os.listdir(f'{ICONS}/Papirus/16x16/symbolic'):
        folder = f'{ICONS}/Papirus/16x16/symbolic/{context}'
        for full in names(folder):
            name = full.removesuffix('-symbolic')
            if name in theme.symbolic:
                continue
            for of in chain(f'{folder}/{full}.svg'):
                of = of.removesuffix('-symbolic')
                if of in theme.symbolic:
                    for size in ('16', '24', '48'):
                        theme.link(f'{of}{theme.symbolic[of]}', f'{theme.root}/symbolic/{size}/{name}{theme.symbolic[of]}')
                    theme.symbolic[name] = theme.symbolic[of]
                    break


def installed():
    """Icon names of the programs on this computer, with the categories of each."""
    found = {}
    for base in SHARES:
        for folder, _, files in os.walk(f'{base}/applications'):
            for file in files:
                if file.endswith('.desktop'):
                    text = read(os.path.join(folder, file))
                    kinds = {kind for line in re.findall(r'^Categories=(.+)$', text, re.M) for kind in line.strip().split(';')}
                    for line in re.findall(r'^Icon=(.+)$', text, re.M):
                        found.setdefault(line.strip(), set()).update(kinds)
    return found


def fill_installed(theme):
    """Programs that Papirus does not know bring their own pictures."""
    pictures = {}
    size = lambda folder: 1000 if 'scalable' in folder else int((re.search(r'/(\d+)x\d+', folder) or [0, 0])[1])
    for base in [PIXMAPS, *(f'{share}/icons/hicolor' for share in SHARES)]:
        for folder, _, files in os.walk(base):
            if 'symbolic' in folder:
                continue
            for file in files:
                name, kind = os.path.splitext(file)
                if kind in ('.svg', '.png') and size(folder) >= pictures.get(name, (-1,))[0]:
                    pictures[name] = (size(folder), os.path.join(folder, file))
    left = []
    for name in sorted(theme.installed):
        if theme.known(name):
            continue
        if '/' in name or name not in pictures or not theme.logo(name, pictures[name][1]):
            left.append(name)
    # The same program in the tray under a name of its own, such as org.xfce.notes.tray.
    for name in sorted(pictures):
        program = re.sub(TRAY, '', name)
        if program != name:
            theme.repeat(name, program)
    return left


def in_use():
    """Folders of the current icon theme and of its light or dark half, when they are ours."""
    asked = subprocess.run(['xfconf-query', '-c', 'xsettings', '-p', '/Net/IconThemeName'], capture_output=True, text=True)
    name = asked.stdout.strip()
    pair = {name, re.sub(r'-(Dark|Light)(?=-)', lambda found: {'Dark': '-Light', 'Light': '-Dark'}[found[1]], name, count=1)}
    roots = [os.path.expanduser(f'~/.local/share/icons/{one}') for one in sorted(pair) if one and '/' not in one]
    return [root for root in roots if os.path.isfile(f'{root}/fill.json')]


def main():
    if sys.argv[1:] == ['--login']:
        # apply.sh may be making the same icons again. It holds this lock itself when it runs this file.
        lock = open(f'{SETTINGS}/lock', 'w')
        fcntl.flock(lock, fcntl.LOCK_EX)
        for root in in_use():
            complete(root)
    elif len(sys.argv) == 2 and os.path.isfile(f'{sys.argv[1]}/fill.json'):
        complete(sys.argv[1])
    else:
        sys.exit(__doc__)


def complete(root):
    link_copies(root)
    theme = Theme(root)
    if os.path.isdir(f'{ICONS}/Papirus'):
        # Names that lead to one another may need a second look.
        before = -1
        while before != theme.added:
            before = theme.added
            fill(theme)
    left = fill_installed(theme)
    if theme.added:
        # Running programs such as the panel look at the time of this folder to notice new icons.
        os.utime(root)
    print(f'icons: {theme.added} added to the theme, {theme.outlined} programs with a small outline')
    if left:
        print('keep their own picture (a file, not an icon name, or no picture at all): ' + ', '.join(left))
    missing = {full.removesuffix('-symbolic') for c in os.listdir(f'{ICONS}/Papirus/16x16/symbolic') for full in names(f'{ICONS}/Papirus/16x16/symbolic/{c}')} - set(theme.symbolic) if os.path.isdir(f'{ICONS}/Papirus') else set()
    if missing:
        print('symbolic icons without our drawing: ' + ', '.join(sorted(missing)))


if __name__ == '__main__':
    main()
