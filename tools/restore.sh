#!/bin/sh
# Bring back the look from before the M3 themes and remove everything they left in the home folder.
# Usage: sh tools/restore.sh    with the package: onecoat restore (before removing the package)
# Asks for the sudo password only if apply.sh --system or mx-updater-icons.sh changed something outside of it.
# apply.sh writes the earlier settings down; where it could not, the setting goes back to the default of the system.
set -e
helper=$HOME/.local/share/onecoat
icons=$HOME/.local/share/icons
login=$HOME/.config/autostart

put_back() { # FILE: lines of CHANNEL, PROPERTY, TYPE, VALUE; an empty value means there was none
  while IFS='	' read -r channel property type value; do
    if [ "$channel" = gsettings ]; then
      if [ -n "$value" ]; then gsettings set $property "$value"; else gsettings reset $property; fi 2>/dev/null || true
    elif [ -n "$value" ]; then xfconf-query -c "$channel" -p "$property" -n -t "$type" -s "$value"
    else xfconf-query -c "$channel" -p "$property" -r 2>/dev/null || true
    fi
  done < "$1"
}

remove() { # NAME of a theme that apply.sh made
  case $1 in */*|.*) return ;; M3-*|*-Dark-??????|*-Light-??????) ;; *) return ;; esac
  # What its theme.json lists, then the folders of earlier versions, which list nothing.
  python3 "$here/theme_file.py" --folders "$HOME/.themes/$1" "" -Icons | while read -r place part; do
    if [ "$place" = icons ]; then rm -rf "${icons:?}/${1:?}$part"; else rm -rf "${HOME:?}/.themes/${1:?}$part"; fi
  done
  for part in "" -Picom -xhdpi -Picom-xhdpi; do rm -rf "${HOME:?}/.themes/${1:?}$part"; done
  rm -rf "${icons:?}/${1:?}-Icons" "${icons:?}/${1:?}-Icons-Sharp"
}

# In a function, because this file may be in the folder that it removes.
main() {
  sh "$here/migrate.sh"
  mkdir -p "$helper"
  exec 9>"$helper/lock"
  flock 9
  defaults=$(mktemp)
  trap 'rm -f "$defaults"' EXIT

  # Nothing may turn the theme on again.
  pkill -u "$(id -u)" -f '(onecoat|m3-xfce-theme)/day_night[.]py' || true
  rm -f "$login/onecoat-day-night.desktop" "$login/onecoat-icons.desktop" "$helper/schedule"
  if grep -qs 'onecoat/picom.sh' "$login/picom.desktop"; then
    sh "$here/picom.sh" off
    # "off" leaves an entry that hides the one of the picom package. Without that one there is nothing to hide.
    [ -e /etc/xdg/autostart/picom.desktop ] || rm -f "$login/picom.desktop"
  fi
  rm -f "$HOME/.config/picom/onecoat.conf" "$HOME/.config/picom/m3.conf"
  sh "$here/qt.sh" off

  # The journal puts back what apply.sh changed, unless someone changed it since: then it was a choice of the user.
  current=$(xfconf-query -c xsettings -p /Net/ThemeName 2>/dev/null || true)
  if ours "$HOME/.themes/$current/gtk-4.0/libadwaita.css" && [ ! -f "$helper/before" ] && [ ! -f "$helper/journal.json" ]; then
    # Nothing was written down: the defaults of the system.
    printf '%s\t%s\t%s\t\n' xsettings /Net/ThemeName string xsettings /Net/IconThemeName string xsettings /Gtk/MenuImages bool \
      xfwm4 /general/theme string xfwm4 /general/title_alignment string gsettings 'org.gnome.desktop.interface color-scheme' string > "$defaults"
    put_back "$defaults"
  fi
  python3 "$here/journal.py" migrate
  python3 "$here/journal.py" undo
  user4=$HOME/.config/gtk-4.0/gtk.css
  if ours "$user4"; then rm -f "$user4"; fi

  panel=
  if [ -s "$helper/before-panel" ]; then put_back "$helper/before-panel"; panel=1; fi
  for dock in "$HOME"/.config/xfce4/panel/docklike-*.rc; do
    [ -f "$dock.before-onecoat" ] || continue
    # Only our lines: the programs pinned since then stay.
    keys='^(forceIconSize|iconSize|indicatorColor|inactiveColor|indicatorColorFromTheme)='
    new=$(grep -vE "$keys" "$dock"; grep -E "$keys" "$dock.before-onecoat" || true)
    printf '%s\n' "$new" > "$dock"
    rm -f "$dock.before-onecoat"
    panel=1
  done
  user3=$HOME/.config/gtk-3.0/xfce4-panel-tweaks.css
  if [ -f "$user3.before-onecoat" ]; then
    if [ "$(sed -E 's/gtk-icon-transform: scale\(0?\.8\)/gtk-icon-transform: scale(1)/' "$user3.before-onecoat")" = "$(cat "$user3")" ]; then mv "$user3.before-onecoat" "$user3"
    else echo "you changed $user3 since then, so it stays; the earlier one is $user3.before-onecoat" >&2
    fi
    panel=1
  fi
  if [ -n "$panel" ]; then
    xfce4-panel -r || true
    sleep 3
  fi

  if [ -f "$helper/made" ]; then while read -r name; do remove "$name"; done < "$helper/made"; fi
  rm -f "$HOME/.local/share/applications/onecoat-settings.desktop" "$HOME/.local/share/icons/hicolor/scalable/apps/onecoat.svg"
  # Written by mx-updater-icons.sh.
  updater=/usr/local/etc/mx-updater.conf
  grep -qs mx-updater-icons "$updater" || updater=
  if [ -s "$helper/system" ] || [ -n "$updater" ]; then
    # shellcheck disable=SC2046
    ${ONECOAT_ROOT:-sudo} sh -c '[ -z "$1" ] || rm -f "$1"
    shift
    for name; do
      case $name in */*|.*) continue ;; M3-*|*-Dark-??????|*-Light-??????) ;; *) continue ;; esac
      rm -rf "/usr/share/themes/${name:?}" "/usr/share/icons/${name:?}-Icons" "/usr/share/icons/${name:?}-Icons-Sharp"
    done' sh "$updater" $(cat "$helper/system" 2>/dev/null) || { echo "the look is back, but the files in /usr stay; run this again to remove them" >&2; exit 1; }
  fi
  rm -rf "${HOME:?}/.local/share/mx-updater-icons"
  sh "$here/tray.sh"
  rm -rf "${helper:?}"
  # Left by migrate.sh.
  [ ! -L "$HOME/.local/share/m3-xfce-theme" ] || rm -f "$HOME/.local/share/m3-xfce-theme"
  echo "the earlier look is back; a tray icon that still looks different changes at the next login"
}
# The same line as in apply.sh: the first one of a file of ours, in Ukrainian until 0.2.1.
ours() { head -1 "$1" 2>/dev/null | grep -qE '^/\* .*: (generated from|згенеровано з) #'; }
here=$(cd "$(dirname "$0")" && pwd -P)
main
exit
