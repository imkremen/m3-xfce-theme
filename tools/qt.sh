#!/bin/sh
# Lets Kvantum draw Qt programs where it is installed. apply.sh and restore.sh run this.
# qt.sh theme NAME  prepares everything for Kvantum with this theme, unless `system` was chosen
# qt.sh system      never Kvantum: what the system had before; on MX Linux that is the GTK 2 theme
# qt.sh auto        takes `system` back; the next `theme` prepares Kvantum again
# qt.sh off         what the system had before, without remembering it as a choice
set -e
helper=$HOME/.local/share/m3-xfce-theme
earlier=$helper/qt
refused=$helper/qt-system
config=$HOME/.config/Kvantum/kvantum.kvconfig
# Programs written in QML, such as MX Tools, look for a module with the name of the style and do not start without it.
module=$helper/qml/kvantum
# Debian and MX Linux read this file when a graphical session starts. The line itself looks for Kvantum, so it does not
# matter whether Kvantum is installed before the theme, after it or removed later. A bare `test && export` at the end
# of the file would stop the login: the script that reads it runs with `set -e`.
session=$HOME/.xsessionrc
mark='# m3-xfce-theme'
line='if [ -z "$QT_STYLE_OVERRIDE" ] && ls /usr/lib/*/qt[56]/plugins/styles/libkvantum.so >/dev/null 2>&1; then export QT_STYLE_OVERRIDE=kvantum QML_IMPORT_PATH="$HOME/.local/share/m3-xfce-theme/qml${QML_IMPORT_PATH:+:$QML_IMPORT_PATH}"; fi '$mark

set_theme() { # NAME, or nothing to take the line away
  mkdir -p "$(dirname "$config")"
  touch "$config"
  rest=$(grep -v '^theme=' "$config" || true)
  case $rest in *'[General]'*) ;; *) rest="[General]${rest:+
$rest}" ;; esac
  printf '%s\n' "$rest" | awk -v name="$1" '{ print } $0 == "[General]" && name != "" { print "theme=" name }' > "$config.new"
  mv "$config.new" "$config"
  if [ "$(cat "$config")" = '[General]' ]; then
    rm -f "$config"
    rmdir "$(dirname "$config")" 2>/dev/null || true
  fi
}

set_line() { # LINE, or nothing to take ours away
  rest=
  [ ! -f "$session" ] || rest=$(grep -v "$mark\$" "$session" || true)
  if [ -n "$rest$1" ]; then printf '%s\n' "$rest${rest:+${1:+
}}$1" > "$session"; else rm -f "$session"; fi
}

off() {
  [ -f "$earlier" ] || return 0
  set_theme "$(cat "$earlier")"
  set_line ""
  rm -f "$earlier" "$module/qmldir"
  rmdir "$module" "$helper/qml" 2>/dev/null || true
  [ "$QT_STYLE_OVERRIDE" != kvantum ] || echo "Qt programs change after the next login" >&2
}

case $1 in
  theme)
    [ ! -f "$refused" ] || exit 0
    mkdir -p "$module"
    [ -f "$earlier" ] || sed -n 's/^theme=//p' "$config" 2>/dev/null | head -1 > "$earlier" || true
    printf 'module kvantum\nimport QtQuick.Controls.Fusion auto\n' > "$module/qmldir"
    set_theme "${2:?}"
    grep -qsxF "$line" "$session" || set_line "$line"
    if [ -z "$QT_STYLE_OVERRIDE" ] && ls /usr/lib/*/qt[56]/plugins/styles/libkvantum.so >/dev/null 2>&1; then echo "Qt programs change after the next login" >&2; fi ;;
  system) off; mkdir -p "$helper"; : > "$refused" ;;
  auto) rm -f "$refused" ;;
  off) off ;;
  *) echo "usage: qt.sh theme NAME | system | auto | off" >&2; exit 1 ;;
esac
