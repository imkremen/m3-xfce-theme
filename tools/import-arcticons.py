#!/usr/bin/env python3
"""Collect the program outlines of Arcticons into arcticons.json for fill-icons.py.

Usage: import-arcticons.py CLONE_OF_ARCTICONS_LINUX FOLDER_ICONS_WHITE_OF_ARCTICONS

The Linux version comes with desktop names. The main set has many more drawings, but only Android names:
arcticons-programs.txt tells which of them belong to which desktop icon.

The drawings are by the Arcticons project, CC BY-SA 4.0. Only the program icons are taken. Line colour, width and
ends are left out: the theme sets them for all drawings at once in fill.json.
"""
import json
import os
import re
import sys

ALLOWED = {'g', 'path', 'line', 'circle', 'polyline', 'polygon', 'rect', 'ellipse'}


def flatten(text):
    """The drawing without its style sheet: Qt and GTK read plain attributes alike."""
    rules = {}
    for selectors, body in re.findall(r'([^{}]+)\{([^}]*)\}', ''.join(re.findall(r'<style[^>]*>(.*?)</style>', text, re.S))):
        for selector in selectors.split(','):
            rules.setdefault(selector.strip().lstrip('.'), {}).update(p.split(':', 1) for p in body.split(';') if ':' in p)
    body = text[re.search(r'<svg\b[^>]*>', text).end():text.rindex('</svg>')]
    body = re.sub(r'<defs>.*?</defs>|<defs\s*/>|<style.*?</style>|<!--.*?-->|<title>.*?</title>', '', body, flags=re.S)

    def attributes(match):
        merged = {}
        for name in rules:
            if name in match[1].split():
                merged.update(rules[name])
        return ''.join(f' {k.strip()}="{v.strip()}"' for k, v in merged.items())

    body = re.sub(r'\s+class="([^"]*)"', attributes, body)
    body = re.sub(r'\s+style="([^"]*)"', lambda m: ''.join(' {}="{}"'.format(*(x.strip() for x in p.split(':', 1))) for p in m[1].split(';') if ':' in p), body)
    body = re.sub(r'\s+(id|data-name)="[^"]*"', '', body)
    body = re.sub(r'#fff(?:fff)?\b|#000(?:000)?\b|\bblack\b|\bwhite\b', '{color}', body)
    body = re.sub(r' (stroke="\{color\}"|fill="none"|stroke-(width|linecap|linejoin|miterlimit|dasharray|dashoffset)="[^"]*")', '', body)
    return re.sub(r'\s+', ' ', body).replace('> <', '><').strip()


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    folder = f'{sys.argv[1]}/arcticons-dark/scalable/apps'
    drawings, links, skipped = {}, {}, []
    for file in sorted(os.listdir(folder)):
        name, path = file.removesuffix('.svg'), f'{folder}/{file}'
        if os.path.islink(path):
            links[name] = os.path.basename(os.readlink(path)).removesuffix('.svg')
            continue
        text = open(path, encoding='utf-8').read()
        if '<svg' not in text:
            links[name] = os.path.basename(text.strip()).removesuffix('.svg')
            continue
        body = flatten(text)
        if set(re.findall(r'<([\w:!?]+)', body)) <= ALLOWED and not re.search(r'href|url\(|\bon\w+=|class=|style=', body):
            drawings[name] = body
        else:
            skipped.append(name)
    names = {}
    for name in links:
        of = name
        while of in links and of != links[of]:
            of = links[of]
        if of in drawings:
            names[name] = of
        else:
            skipped.append(name)
    here = os.path.dirname(os.path.abspath(__file__))
    known = {name.lower() for name in [*drawings, *names]}
    for line in open(f'{here}/arcticons-programs.txt', encoding='utf-8'):
        if line.startswith('#') or line.split()[0].lower() in known:
            continue
        name, of = line.split()
        body = flatten(open(f'{sys.argv[2]}/{of}.svg', encoding='utf-8').read())
        if set(re.findall(r'<([\w:!?]+)', body)) <= ALLOWED and not re.search(r'href|url\(|\bon\w+=|class=|style=', body):
            drawings[name] = body
        else:
            skipped.append(name)
    with open(f'{here}/arcticons.json', 'w', encoding='utf-8', newline='\n') as out:
        json.dump({
            'source': 'https://github.com/Arcticons-Team/Arcticons, https://github.com/Arcticons-Team/Arcticons-Linux',
            'license': 'Drawings by the Arcticons project, CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/. Colour, line width and line ends are set by the theme.',
            'drawings': drawings, 'names': names,
        }, out, indent=0, ensure_ascii=False)
        out.write('\n')
    print(f'{len(drawings)} drawings, {len(names)} more names, skipped: {", ".join(skipped) or "none"}')


if __name__ == '__main__':
    main()
