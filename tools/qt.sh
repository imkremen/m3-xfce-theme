#!/bin/sh
# Which style draws Qt programs. apply.sh and restore.sh run this.
# qt.sh kvantum     Kvantum, from the next login (it has to be installed)
# qt.sh system      what the system had before; on MX Linux that is the GTK 2 theme
# qt.sh theme NAME  the theme for Kvantum; does nothing while Kvantum is not chosen here
set -e
helper=$HOME/.local/share/m3-xfce-theme
choice=$helper/qt
config=$HOME/.config/Kvantum/kvantum.kvconfig
# Debian and MX Linux read this file when a graphical session starts.
session=$HOME/.xsessionrc
line='export QT_STYLE_OVERRIDE=kvantum QML_IMPORT_PATH="$HOME/.local/share/m3-xfce-theme/qml${QML_IMPORT_PATH:+:$QML_IMPORT_PATH}" # m3-xfce-theme'
# Programs written in QML, such as MX Tools, look for a module with the name of the style and do not start without it.
module=$helper/qml/kvantum

set_theme() { # NAME, or nothing to take the line away
  mkdir -p "$(dirname "$config")"
  touch "$config"
  rest=$(grep -v '^theme=' "$config" || true)
  case $rest in *'[General]'*) ;; *) rest="[General]
$rest" ;; esac
  printf '%s\n' "$rest" | awk -v name="$1" '{ print } $0 == "[General]" && name != "" { print "theme=" name }' > "$config.new"
  mv "$config.new" "$config"
}

case $1 in
  kvantum)
    ls /usr/lib/*/qt[56]/plugins/styles/libkvantum.so /usr/lib*/qt[56]/plugins/styles/libkvantum.so /usr/lib*/qt/plugins/styles/libkvantum.so 2>/dev/null | grep -q . ||
      { echo "Kvantum is not installed: sudo apt install qt-style-kvantum" >&2; exit 1; }
    mkdir -p "$module"
    printf 'module kvantum\nimport QtQuick.Controls.Fusion auto\n' > "$module/qmldir"
    [ -f "$choice" ] || sed -n 's/^theme=//p' "$config" 2>/dev/null | head -1 > "$choice" || true
    grep -qsxF "$line" "$session" || echo "$line" >> "$session"
    [ -n "$QT_STYLE_OVERRIDE" ] || echo "Qt programs change after the next login" >&2 ;;
  system)
    [ -f "$choice" ] || exit 0
    set_theme "$(cat "$choice")"
    if [ -f "$session" ]; then
      rest=$(grep -vxF "$line" "$session" || true)
      if [ -n "$rest" ]; then printf '%s\n' "$rest" > "$session"; else rm -f "$session"; fi
    fi
    rm -f "$choice" "$module/qmldir"
    rmdir "$module" "$helper/qml" 2>/dev/null || true
    echo "Qt programs change after the next login" >&2 ;;
  theme) [ ! -f "$choice" ] || set_theme "${2:?}" ;;
  *) echo "usage: qt.sh kvantum | system | theme NAME" >&2; exit 1 ;;
esac
