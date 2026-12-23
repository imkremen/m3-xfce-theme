#!/usr/bin/env python3
"""Build dist/onecoat_VERSION_all.deb. Works on any system, dpkg is not needed. The same sources give the same file."""
import email.utils
import gzip
import hashlib
import io
import json
import os
import re
import tarfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHARE = 'usr/share/onecoat'
DOC = 'usr/share/doc/onecoat'
# Renews the copy in the home folder after an upgrade.
AUTOSTART = 'etc/xdg/autostart/onecoat-update.desktop'
SCRIPTS = ['apply.sh', 'restore.sh', 'migrate.sh', 'tray.sh', 'qt.sh', 'picom.sh', 'mx-updater-icons.sh', 'theme_file.py', 'journal.py', 'steps.py', 'fill-icons.py', 'day_night.py', 'settings.py']
DATA = ['onecoat.svg', 'picom.conf', 'arcticons.json', 'generator.js', 'wheel.json', 'translations.json']


def read(path):
    with open(os.path.join(ROOT, path), 'rb') as file:
        return file.read().replace(b'\r\n', b'\n')


def archive(files, time):
    """A gzipped tar of {path: (bytes, mode)} with its folders, owned by root."""
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode='w', format=tarfile.GNU_FORMAT) as tar:
        folders = {''}
        for path in files:
            parts = path.split('/')[:-1]
            folders.update('/'.join(parts[:n + 1]) for n in range(len(parts)))
        for path in sorted(folders | set(files)):
            entry = tarfile.TarInfo(f'./{path}')
            entry.mtime = time
            entry.uname = entry.gname = 'root'
            if path in folders:
                entry.type, entry.mode = tarfile.DIRTYPE, 0o755
                tar.addfile(entry)
            else:
                content, entry.mode = files[path]
                entry.size = len(content)
                tar.addfile(entry, io.BytesIO(content))
    return gzip.compress(raw.getvalue(), 9, mtime=0)


def entry(name):
    """A desktop entry with its texts in every language."""
    text = read(f'packaging/{name}').decode()
    table = json.loads(read('tools/translations.json'))
    for line in re.findall(r'^(?:Name|Comment)=.+$', text, re.M):
        key, words = line.split('=', 1)
        # The name of the project is the same everywhere.
        text = text.replace(line, '\n'.join([line, *(f'{key}[{code}]={translated[words]}' for code, translated in table.items() if words in translated)]))
    return text.encode()


def main():
    version = json.loads(read('package.json'))['version']
    changelog = read('packaging/changelog')
    newest = re.match(rb'onecoat \((.+?)\)', changelog).group(1).decode()
    if newest != version:
        raise SystemExit(f'package.json has version {version}, packaging/changelog {newest}')
    # apply.sh compares it with the copy in the home folder.
    if f'\nversion={version}\n'.encode() not in read('tools/apply.sh'):
        raise SystemExit(f'package.json has version {version}, tools/apply.sh another one')
    time = int(email.utils.parsedate_to_datetime(re.search(rb'^ -- .*>  (.+)$', changelog, re.M).group(1).decode()).timestamp())
    files = {f'{SHARE}/{name}': (read(f'tools/{name}'), 0o755) for name in SCRIPTS}
    files.update({f'{SHARE}/{name}': (read(f'tools/{name}'), 0o644) for name in DATA})
    files['usr/bin/onecoat'] = read('packaging/onecoat'), 0o755
    files['usr/share/applications/onecoat-settings.desktop'] = entry('onecoat-settings.desktop'), 0o644
    files['usr/share/icons/hicolor/scalable/apps/onecoat.svg'] = read('tools/onecoat.svg'), 0o644
    files[AUTOSTART] = entry('onecoat-update.desktop'), 0o644
    files[f'{DOC}/copyright'] = read('packaging/copyright'), 0o644
    files[f'{DOC}/changelog.gz'] = gzip.compress(changelog, 9, mtime=0), 0o644
    files[f'{DOC}/README.md'] = read('README.md'), 0o644
    files[f'{DOC}/README.uk.md'] = read('README.uk.md'), 0o644
    files[f'{DOC}/CC-BY-SA-4.0.txt'] = read('LICENSES/CC-BY-SA-4.0.txt'), 0o644
    size = sum(-(-len(content) // 1024) for content, _ in files.values())
    control = read('packaging/control').decode().replace('@VERSION@', version).replace('@SIZE@', str(size)).encode()
    sums = ''.join(f'{hashlib.md5(files[path][0]).hexdigest()}  {path}\n' for path in sorted(files)).encode()
    members = [('debian-binary', b'2.0\n'),
               ('control.tar.gz', archive({'control': (control, 0o644), 'md5sums': (sums, 0o644), 'conffiles': (f'/{AUTOSTART}\n'.encode(), 0o644)}, time)),
               ('data.tar.gz', archive(files, time))]
    os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
    target = os.path.join(ROOT, 'dist', f'onecoat_{version}_all.deb')
    with open(target, 'wb') as deb:
        deb.write(b'!<arch>\n')
        for name, content in members:
            deb.write(f'{name:<16}{time:<12}{0:<6}{0:<6}{0o100644:<8o}{len(content):<10}`\n'.encode())
            deb.write(content + b'\n' * (len(content) % 2))
    print(f'dist/{os.path.basename(target)}: {os.path.getsize(target) // 1024} KB')


if __name__ == '__main__':
    main()
