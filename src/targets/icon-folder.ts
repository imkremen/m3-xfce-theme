import type { Files } from './images.ts';

/** Many names share one drawing. It is written once, and tools/fill-icons.py links the other names to it. */
export function withoutCopies(files: Files): Files {
  const first = new Map<string | Uint8Array, string>();
  const links: Record<string, string> = {};
  const kept: Files = {};
  for (const [path, data] of Object.entries(files)) {
    const folder = dirname(path);
    const seen = first.get(data);
    if (seen && dirname(seen) === folder && folder !== '.') links[path] = seen.slice(folder.length + 1);
    else {
      first.set(data, path);
      kept[path] = data;
    }
  }
  return { ...kept, 'links.json': JSON.stringify(links) };
}

const dirname = (path: string): string => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '.');

/** FNV-1a over all names and contents, in two halves. It only has to differ between builds. */
function fingerprint(files: Files): string {
  const encoder = new TextEncoder();
  let [a, b] = [0x811c9dc5, 0x01000193];
  for (const path of Object.keys(files).sort()) {
    const data = files[path]!;
    for (const bytes of [encoder.encode(path), typeof data === 'string' ? encoder.encode(data) : data]) {
      for (const byte of bytes) {
        a = Math.imul(a ^ byte, 0x01000193);
        b = Math.imul(b ^ byte, 0x85ebca6b) ^ (b >>> 13);
      }
      a = Math.imul(a ^ 0xff, 0x01000193);
      b = Math.imul(b ^ 0xff, 0x85ebca6b);
    }
  }
  return [a, b].map((half) => (half >>> 0).toString(16).padStart(8, '0')).join('').slice(0, 10);
}

/**
 * GTK merges icon themes of one name from the home folder and /usr/share, folder by folder. With fixed folder names
 * an older system copy would show up between new icons, so every build keeps its icons in a folder named after them.
 */
export function ownFolder(files: Files): Files {
  const build = `v${fingerprint(files)}`;
  const index = String(files['index.theme'])
    .replace(/^Directories=(.*)$/m, (_, dirs: string) => `Directories=${dirs.split(',').map((dir) => `${build}/${dir}`).join(',')}`)
    .replace(/^\[((?:small|scalable|symbolic)\/.*)\]$/gm, `[${build}/$1]`);
  const moved = Object.entries(files).map(([path, data]): [string, string | Uint8Array] => [path.includes('/') ? `${build}/${path}` : path, data]);
  return { ...Object.fromEntries(moved), 'index.theme': index };
}
