#!/bin/sh
# Make a theme for the current user and switch XFCE to it.
# Usage: sh tools/apply.sh FILE.json         a theme file: style, colour and the other choices (docs/ARCHITECTURE.md)
#        sh tools/apply.sh M3-Violet-Dark    the same in one word for the Material style:
#                                            M3-COLOUR-Dark|Light[-Vibrant][-Contrast][-Tint0|2|3][-Comfortable],
#                                            where COLOUR is one from wheel.json or RRGGBB
#        sh tools/apply.sh NAME FOLDER       a theme that `npm run build` made
# The theme gets a name of its own, such as Violet-Dark-3fa2c1, with the choice in its theme.json.
# --picom uses the square window frame that picom rounds (see picom.sh).
# --system also copies the theme for programs that run as root (asks for the sudo password).
# --no-menu-icons hides the icons in menus, --menu-icons brings them back.
# It also adds a login entry that gives the icons of newly installed programs the common look. To stop that,
# use --no-login-icons or untick "M3 icons for new programs" in Session and Startup; it then stays off until --login-icons.
# All of this is also in the settings window "Onecoat", which this script adds to the XFCE settings manager.
# --icons rounded or --icons sharp picks the corners of the icons; without it the current choice stays.
# --icon-set NAME uses icons that are installed in the system, such as Papirus, instead of ours; if the set has a dark and a
# light half, the one for the theme. --icon-set own goes back. Without it the choice stays.
# --logos color keeps the colours of large program logos, --logos mono (the default) draws them in one colour;
# without it the choice stays.
# --schedule sun makes a light and a dark theme and switches between them at sunrise and sunset,
# --schedule 07:00-20:00 has the light one between these hours, --schedule off (the default) stops that.
# Without it the choice stays; while there is a schedule, it decides between Dark and Light, not the name.
# --switch, without a name, only turns on the theme that the schedule wants now (day_night.py runs it).
# --update, without a name, runs at login from the package: after an upgrade it renews the scripts in the home folder and
# makes the theme in use again. It does nothing for users who never applied a theme.
# Kvantum draws Qt programs where it is installed; each login checks that. --qt system keeps them on the GTK 2 theme,
# --qt auto (the default) goes back; without it the choice stays. Both work from the next login.
# --panel also sets the panel icon size and the menu button icon.
set -e
version=0.3.0
panel=
frame=
system=
menu_icons=
icon_set=
style=
logos=
login=
schedule=
switch=
update=
qt=
while :; do
  case $1 in
    --panel) panel=1 ;;
    --picom) frame=-Picom ;;
    --system) system=1 ;;
    --menu-icons) menu_icons=true ;;
    --no-menu-icons) menu_icons=false ;;
    --icon-set) shift; icon_set=$1; case $icon_set in ""|-*|.*|*/*) echo "--icon-set takes own or the name of an icon theme" >&2; exit 1;; esac ;;
    --login-icons) login=on ;;
    --no-login-icons) login=off ;;
    --icons) shift; style=$1; case $style in rounded|sharp) ;; *) echo "--icons takes rounded or sharp" >&2; exit 1;; esac ;;
    --logos) shift; logos=$1; case $logos in color|mono) ;; *) echo "--logos takes color or mono" >&2; exit 1;; esac ;;
    --schedule) shift; schedule=$1; [ "$schedule" = off ] || python3 "$(dirname "$0")/day_night.py" --check "$schedule" || { echo "--schedule takes off, HH:MM-HH:MM or sun; sun needs a time zone with a city" >&2; exit 1; } ;;
    --qt) shift; qt=$1; case $qt in auto|system) ;; *) echo "--qt takes auto or system" >&2; exit 1;; esac ;;
    --switch) switch=1 ;;
    --update) update=1 ;;
    *) break ;;
  esac
  shift
done
here=$(dirname "$0")
icons=$HOME/.local/share/icons
helper=$HOME/.local/share/onecoat
sh "$here/migrate.sh"
if [ -n "$update" ]; then
  # Version 0.2.1 and older wrote none. A newer copy, from the project folder, stays.
  was=$(cat "$helper/version" 2>/dev/null || true)
  [ -f "$helper/apply.sh" ] && [ "$was" != "$version" ] && [ "$(printf '%s\n' "$was" "$version" | sort -V | tail -1)" = "$version" ] || exit 0
  # The entries of the older version start at the same moment and work on the same icons.
  sleep 15
fi
mkdir -p "$HOME/.themes" "$icons" "$helper"
# The schedule may switch themes at the same moment.
exec 9>"$helper/lock"
flock 9

# The settings window and the login entries work from a copy, so the project folder may go away.
copy_scripts() {
  [ "$(cd "$here" && pwd -P)" != "$(cd "$helper" && pwd -P)" ] || return 0
  for file in apply.sh restore.sh migrate.sh tray.sh qt.sh picom.sh picom.conf theme_file.py fill-icons.py arcticons.json settings.py generator.js wheel.json translations.json day_night.py onecoat.svg; do cp "$here/$file" "$helper/"; done
  echo "$version" > "$helper/version"
}
# Every theme of ours has this file with this first line; until 0.2.1 it was in Ukrainian.
ours() { head -1 "$1" 2>/dev/null | grep -qE '^/\* .*: (generated from|згенеровано з) #'; }
# Names that this script gives, now and before version 0.4. Only such folders may be removed.
made_here() { case $1 in ""|*/*|.*) return 1 ;; M3-*|*-Dark-??????|*-Light-??????) return 0 ;; *) return 1 ;; esac; }
# With the type, because the property may not exist yet.
put() { xfconf-query -c "$1" -p "$2" -n -t string -s "$3"; }

if [ -n "$update" ]; then
  set -- "$(xfconf-query -c xsettings -p /Net/ThemeName 2>/dev/null || true)"
  # A theme that was not made here cannot be made again, and one that is not in use can wait.
  if [ -z "$1" ] || ! grep -qxF -e "$1" "$helper/made" 2>/dev/null; then copy_scripts; exit 0; fi
  case $(xfconf-query -c xfwm4 -p /general/theme) in *-Picom*) frame=-Picom ;; esac
fi
if [ -n "$switch" ]; then
  name=$(python3 "$here/day_night.py" --target)
  [ -n "$name" ] || exit 0
  case $(xfconf-query -c xfwm4 -p /general/theme) in *-Picom*) frame=-Picom ;; esac
else
  name=${1:?usage: apply.sh [--panel] [--picom] [--system] [--menu-icons | --no-menu-icons] [--icons rounded|sharp] [--icon-set own|NAME] [--logos color|mono] [--login-icons | --no-login-icons] [--schedule off|sun|HH:MM-HH:MM] [--qt auto|system] THEME [FOLDER]}
fi
from=${2:-}
[ -z "$from" ] || case $name in */*|.*) echo "bad theme name: $name" >&2; exit 1;; esac
[ -n "$from" ] || [ -n "$switch" ] || python3 "$here/theme_file.py" --mode "$name" >/dev/null
if [ -z "$style" ]; then case $(xfconf-query -c xsettings -p /Net/IconThemeName) in *-Icons-Sharp) style=sharp ;; esac; fi
# Ours are made even where another set is on, so their corners say what the choice was.
if [ -z "$style" ] && [ -d "$icons/$(xfconf-query -c xsettings -p /Net/ThemeName 2>/dev/null)-Icons-Sharp" ]; then style=sharp; fi
installed() { [ -f "$icons/$1/index.theme" ] || [ -f "$HOME/.icons/$1/index.theme" ] || [ -f "${ONECOAT_ICONS:-/usr/share/icons}/$1/index.theme" ]; }
# The half of an icon set for a dark or a light theme, or the set itself.
half() { # NAME dark|light
  base=${1%-[Dd]ark}
  base=${base%-[Ll]ight}
  if [ "$2" = dark ]; then set -- "$1" "$base-Dark" "$base-dark" "$base"; else set -- "$1" "$base-Light" "$base-light" "$base"; fi
  for one in "$2" "$3" "$4"; do if installed "$one"; then echo "$one"; return; fi; done
  echo "$1"
}
[ -z "$icon_set" ] || [ "$icon_set" = own ] || installed "$icon_set" || { echo "no icon theme $icon_set in this system" >&2; exit 1; }
suffix=-Icons
[ "$style" != sharp ] || suffix=-Icons-Sharp
# Window frames are images, so screens with 2x window scaling need their own set.
[ "$(xfconf-query -c xsettings -p /Gdk/WindowScalingFactor 2>/dev/null)" = 2 ] && frame=$frame-xhdpi || true

# A line of a desktop entry in every language: words Name TEXT.
words() {
  python3 -c 'import json, sys
_, table, key, text = sys.argv
print(f"{key}={text}", *(f"{key}[{code}]={words[text]}" for code, words in json.load(open(table, encoding="utf-8")).items()), sep="\n")' "$here/translations.json" "$1" "$2"
}
# What restore.sh puts back later.
remember() { # FILE CHANNEL PROPERTY TYPE
  printf '%s\t%s\t%s\t%s\n' "$2" "$3" "$4" "$(xfconf-query -c "$2" -p "$3" 2>/dev/null || true)" >> "$1"
}
current=$(xfconf-query -c xsettings -p /Net/ThemeName 2>/dev/null || true)
# After one of ours there is nothing to write down.
if ! ours "$HOME/.themes/$current/gtk-4.0/libadwaita.css"; then
  before=$helper/before
  rm -f "$before.new"
  remember "$before.new" xsettings /Net/ThemeName string
  remember "$before.new" xsettings /Net/IconThemeName string
  remember "$before.new" xsettings /Gtk/MenuImages bool
  remember "$before.new" xfwm4 /general/theme string
  remember "$before.new" xfwm4 /general/title_alignment string
  printf 'gsettings\torg.gnome.desktop.interface color-scheme\tstring\t%s\n' "$(gsettings get org.gnome.desktop.interface color-scheme 2>/dev/null | tr -d "'")" >> "$before.new"
  # Who changed only the GTK theme still has our icons or frames: for them the earlier notes count, or the default without any.
  kept=
  [ ! -f "$icons/$(xfconf-query -c xsettings -p /Net/IconThemeName 2>/dev/null)/fill.json" ] && [ ! -f "$helper/icon-set" ] || kept='/Net/IconThemeName|/Gtk/MenuImages|color-scheme'
  border=$(xfconf-query -c xfwm4 -p /general/theme 2>/dev/null || true)
  border=${border%-xhdpi}
  if ours "$HOME/.themes/${border%-Picom}/gtk-4.0/libadwaita.css"; then kept="${kept:+$kept|}/general/|color-scheme"; fi
  if [ -n "$kept" ]; then
    awk -F '\t' -v OFS='\t' -v kept="$kept" -v notes="$before" 'BEGIN { while ((getline line < notes) > 0) { split(line, part, "\t"); was[part[1] part[2]] = part[4] } }
      $2 ~ kept { $4 = was[$1 $2] } { print }' "$before.new" > "$before.mixed"
    mv "$before.mixed" "$before.new"
  fi
  mv "$before.new" "$before"
fi

install_theme() { # NAME FOLDER
  new=${1:?} source=${2:?}
  [ -f "$source/$new/index.theme" ] || { echo "no theme $new in $source" >&2; return 1; }
  # Every folder that the generator made goes where its theme.json says: the targets know, this script does not.
  places=$(python3 "$here/theme_file.py" --folders "$source/$new" "$frame" "$suffix")
  while read -r place part; do
    if [ "$place" = icons ]; then to=$icons; else to=$HOME/.themes; fi
    [ -d "$source/$new$part" ] || continue
    rm -rf "${to:?}/${new:?}$part"
    cp -r "$source/$new$part" "$to/"
    chmod -R u+rwX "$to/$new$part"
    # Names that the theme does not draw would come from Papirus in another style.
    [ "$place" != icons ] || python3 "$here/fill-icons.py" "$to/$new$part"
  done <<EOF
$places
EOF
}

if [ -z "$switch" ]; then # up to the switch itself
[ -z "$logos" ] || echo "$logos" > "$helper/logos"
case $icon_set in "") ;; own) rm -f "$helper/icon-set" ;; *) echo "$icon_set" > "$helper/icon-set" ;; esac
# A theme from a folder has no other half to switch to.
if [ -n "$from" ]; then
  case $schedule in ""|off) schedule=off ;; *) echo "--schedule works only for themes without FOLDER" >&2; exit 1 ;; esac
fi
auto=$HOME/.config/autostart/onecoat-day-night.desktop
case $schedule in
  "") ;;
  off) rm -f "$helper/schedule" "$auto" ;;
  *) echo "$schedule" > "$helper/schedule"
    mkdir -p "$(dirname "$auto")"
    printf '[Desktop Entry]\nType=Application\n%s\nExec=python3 "%s/day_night.py"\nOnlyShowIn=XFCE;\n' "$(words Name 'M3 light and dark theme by time')" "$helper" > "$auto" ;;
esac
names=$name
made=
if [ -n "$from" ]; then
  install_theme "$name" "$from"
else
  command -v gjs >/dev/null || { echo "gjs is not installed: sudo apt install gjs" >&2; exit 1; }
  made=1
  from=$(mktemp -d)
  trap 'rm -rf "${from:?}"' EXIT
  python3 "$here/theme_file.py" "$name" > "$from/choice.json"
  mode=$(python3 "$here/theme_file.py" --mode "$name")
  other=
  if [ -f "$helper/schedule" ]; then
    case $(python3 "$here/day_night.py" --now) in light) mode=light ;; dark) mode=dark ;; esac
    if [ "$mode" = light ]; then other=dark; else other=light; fi
  fi
  # It prints the name of the theme.
  generate() { gjs -m "$here/generator.js" "$from/choice.json" "$1" "$from" "${style:-rounded}" "${frame#-}"; }
  # Both halves at once: each takes several seconds.
  if [ -n "$other" ]; then ( generate "$other" > "$from/other"; install_theme "$(cat "$from/other")" "$from" ) & fi
  name=$(generate "$mode")
  install_theme "$name" "$from"
  names=$name
  if [ -n "$other" ]; then wait $!; names="$name $(cat "$from/other")"; fi
fi
# Programs installed later get theirs at the next login.
auto=$HOME/.config/autostart/onecoat-icons.desktop
mkdir -p "$(dirname "$auto")"
if [ -n "$login" ] || ! grep -q '^Hidden=true' "$auto" 2>/dev/null; then
  printf '[Desktop Entry]\nType=Application\n%s\nExec=python3 "%s/fill-icons.py" --login\nOnlyShowIn=XFCE;\n' "$(words Name 'M3 icons for new programs')" "$helper" > "$auto"
  [ "$login" != off ] || echo Hidden=true >> "$auto"
fi
# Programs that run as root see only the system copy.
iconset=$name$suffix
if [ -z "$system" ] && [ -e "/usr/share/icons/$iconset" ] &&
  ! { cmp -s "/usr/share/icons/$iconset/fill.json" "$icons/$iconset/fill.json" && cmp -s "/usr/share/icons/$iconset/logos" "$icons/$iconset/logos"; }; then
  echo "/usr/share/icons/$iconset differs from the new icons: programs that run as root keep the old ones until you run apply.sh with --system" >&2
fi

fi
iconset=$name$suffix
# The scale may have changed since the frames were made.
[ -d "$HOME/.themes/$name$frame" ] || frame=${frame%-xhdpi}

# GTK rereads a theme only when its name changes.
if [ "$(xfconf-query -c xsettings -p /Net/ThemeName)" = "$name" ]; then
  put xsettings /Net/ThemeName Adwaita
  put xsettings /Net/IconThemeName Papirus
  put xfwm4 /general/theme Default
  sleep 1
fi
put xsettings /Net/ThemeName "$name"
# Programs that read no theme find its colours in one place; themes of earlier versions have none.
if [ -f "$HOME/.themes/$name/colours.json" ]; then cp "$HOME/.themes/$name/colours.json" "$helper/colours.json"; else rm -f "$helper/colours.json"; fi
shown=$iconset
if [ -f "$helper/icon-set" ]; then
  if grep -q '^Comment=.*, dark,' "$HOME/.themes/$name/index.theme"; then shown=dark; else shown=light; fi
  shown=$(half "$(cat "$helper/icon-set")" "$shown")
  # The set may have been removed from the system.
  installed "$shown" || shown=$iconset
fi
put xsettings /Net/IconThemeName "$shown"
put xfwm4 /general/theme "$name$frame"
# shellcheck disable=SC2046
set -- $(python3 "$here/theme_file.py" --window "$name")
put xfwm4 /general/title_alignment "$2"
sh "$here/picom.sh" corners "$3" "$4" "$5"
if [ "$1" = left ]; then
  if [ ! -f "$helper/buttons" ]; then
    remember "$helper/buttons" xfwm4 /general/button_layout string
    remember "$helper/buttons" xsettings /Gtk/DecorationLayout string
  fi
  put xfwm4 /general/button_layout 'CHM|'
  put xsettings /Gtk/DecorationLayout 'close,minimize,maximize:'
elif [ -f "$helper/buttons" ]; then
  # Back to the side that the user had before a style with the buttons on the left.
  while IFS='	' read -r channel property type value; do
    if [ -n "$value" ]; then put "$channel" "$property" "$value"; else xfconf-query -c "$channel" -p "$property" -r 2>/dev/null || true; fi
  done < "$helper/buttons"
  rm -f "$helper/buttons"
fi
[ -z "$menu_icons" ] || xfconf-query -c xsettings -p /Gtk/MenuImages -n -t bool -s "$menu_icons"

[ -z "$qt" ] || sh "$here/qt.sh" "$qt"
sh "$here/qt.sh" theme "$name"

# libadwaita programs ignore themes: they follow the system light or dark mode and the user's gtk.css.
mode=default
if grep -q '^Comment=.*, dark,' "$HOME/.themes/$name/index.theme"; then mode=prefer-dark; fi
gsettings set org.gnome.desktop.interface color-scheme "$mode" 2>/dev/null || true
user4=$HOME/.config/gtk-4.0/gtk.css
if [ ! -e "$user4" ] || ours "$user4"; then
  mkdir -p "$(dirname "$user4")"
  cp "$HOME/.themes/$name/gtk-4.0/libadwaita.css" "$user4"
  chmod u+rw "$user4"
else
  echo "kept your own $user4; libadwaita programs keep their colours" >&2
fi

# MX Updater reads fixed paths (see mx-updater-icons.sh), so keep copies there.
mkdir -p "$HOME/.local/share/mx-updater-icons"
cp "$icons/$iconset"/*/scalable/status/mx-updater-some.svg "$icons/$iconset"/*/scalable/status/mx-updater-none.svg "$HOME/.local/share/mx-updater-icons/"

sh "$here/tray.sh"

[ -z "$switch" ] || exit 0

if [ -n "$panel" ]; then
  restart=
  # Only the first time: later these are our own values.
  if [ ! -f "$helper/before-panel" ]; then
    : > "$helper/before-panel"
    for p in $(xfconf-query -c xfce4-panel -l | sed -n 's#^/panels/\(panel-[0-9]*\)/size$#\1#p'); do
      remember "$helper/before-panel" xfce4-panel "/panels/$p/icon-size" uint
    done
    for p in $(xfconf-query -c xfce4-panel -l | sed -n 's#^/plugins/\(plugin-[0-9]*\)$#\1#p'); do
      case $(xfconf-query -c xfce4-panel -p "/plugins/$p") in
        systray) remember "$helper/before-panel" xfce4-panel "/plugins/$p/icon-size" int ;;
        whiskermenu) remember "$helper/before-panel" xfce4-panel "/plugins/$p/button-icon" string ;;
      esac
    done
  fi
  # MX Linux shrinks the volume and battery icons to 80 % here.
  user3=$HOME/.config/gtk-3.0/xfce4-panel-tweaks.css
  if grep -qE 'gtk-icon-transform: scale\(0?\.8\)' "$user3" 2>/dev/null; then
    [ -e "$user3.before-onecoat" ] || cp "$user3" "$user3.before-onecoat"
    sed -i -E 's/gtk-icon-transform: scale\(0?\.8\)/gtk-icon-transform: scale(1)/' "$user3"
  fi
  for p in $(xfconf-query -c xfce4-panel -l | sed -n 's#^/panels/\(panel-[0-9]*\)/size$#\1#p'); do
    xfconf-query -c xfce4-panel -p "/panels/$p/icon-size" -n -t uint -s 24
  done
  for p in $(xfconf-query -c xfce4-panel -l | sed -n 's#^/plugins/\(plugin-[0-9]*\)$#\1#p'); do
    case $(xfconf-query -c xfce4-panel -p "/plugins/$p") in
      systray) xfconf-query -c xfce4-panel -p "/plugins/$p/icon-size" -n -t int -s 24 ;;
      whiskermenu) xfconf-query -c xfce4-panel -p "/plugins/$p/button-icon" -n -t string -s view-grid-symbolic ;;
      docklike)
        # On its own it makes the icons grow with the panel, and above 24 px they are tiles, unlike everything around them.
        # Its marks for open windows have fixed colours, so they become transparent and the theme draws its own.
        dock=$HOME/.config/xfce4/panel/docklike-${p#plugin-}.rc
        [ -f "$dock" ] || continue
        new=$(sed -E -e '/^(forceIconSize|iconSize|indicatorColor|inactiveColor|indicatorColorFromTheme)=/d' \
          -e 's/^\[user\]$/&\nforceIconSize=true\niconSize=24\nindicatorColor=rgba(0,0,0,0)\ninactiveColor=rgba(0,0,0,0)\nindicatorColorFromTheme=false/' "$dock")
        if [ "$new" != "$(cat "$dock")" ]; then
          [ -e "$dock.before-onecoat" ] || cp "$dock" "$dock.before-onecoat"
          printf '%s\n' "$new" > "$dock"
          restart=1
        fi ;;
    esac
  done
  # The plugin reads its file only when it starts.
  [ -z "$restart" ] || xfce4-panel -r || true
fi
copy_scripts
if [ "$(cd "$here" && pwd -P)" != "$(cd "$helper" && pwd -P)" ]; then
  entry=$HOME/.local/share/applications/onecoat-settings.desktop
  picture=$HOME/.local/share/icons/hicolor/scalable/apps/onecoat.svg
  # The package has a menu entry of its own; one of the user would hide it and keep starting the copy.
  if [ "$(cd "$here" && pwd -P)" = /usr/share/onecoat ]; then rm -f "$entry" "$picture"; else
  mkdir -p "$HOME/.local/share/applications" "${picture%/*}"
  cp "$here/onecoat.svg" "$picture"
  printf '[Desktop Entry]\nType=Application\n%s\n%s\nExec=python3 "%s/settings.py"\nIcon=onecoat\nStartupNotify=true\nStartupWMClass=onecoat-settings\nOnlyShowIn=XFCE;\nCategories=XFCE;GTK;Settings;DesktopSettings;X-XFCE-SettingsDialog;X-XFCE-PersonalSettings;\n' Name=Onecoat "$(words Comment 'Colours, icons and window corners of the M3 themes')" "$helper" > "$entry"
  fi
fi
# A new choice makes a new theme, so take the one it replaces away. Only those that this script made are in the list.
if [ -f "$helper/made" ]; then
  while read -r old; do
    made_here "$old" || continue
    case " $names " in *" $old "*) continue ;; esac
    # What its theme.json lists, then the folders of earlier versions, which list nothing.
    python3 "$here/theme_file.py" --folders "$HOME/.themes/$old" "" -Icons | while read -r place part; do
      if [ "$place" = icons ]; then rm -rf "${icons:?}/${old:?}$part"; else rm -rf "${HOME:?}/.themes/${old:?}$part"; fi
    done
    for part in "" -Picom -xhdpi -Picom-xhdpi; do rm -rf "${HOME:?}/.themes/${old:?}$part"; done
    rm -rf "${icons:?}/${old:?}-Icons" "${icons:?}/${old:?}-Icons-Sharp"
  done < "$helper/made"
fi
if [ -n "$made" ]; then printf '%s\n' $names > "$helper/made"; else rm -f "$helper/made"; fi
# It ends by itself when there is no schedule or when another one is already running.
if [ -f "$helper/schedule" ]; then setsid python3 "$helper/day_night.py" </dev/null >/dev/null 2>&1 9>&- & fi
if [ -n "$system" ]; then
  # One password for both halves of a schedule: programs that run as root take the name of the theme from the desktop.
  # The copies that an earlier --system made are listed in "system"; those that are not needed now go away.
  gone=
  if [ -f "$helper/system" ]; then
    while read -r old; do
      made_here "$old" || continue
      case " $names " in *" $old "*) ;; *) gone="$gone $old" ;; esac
    done < "$helper/system"
  fi
  ${ONECOAT_ROOT:-sudo} sh -c 'themes=${1:?} icons=${2:?} suffix=${3:?} gone=$4; shift 4
    for old in $gone; do rm -rf "/usr/share/themes/${old:?}" "/usr/share/icons/${old:?}-Icons" "/usr/share/icons/${old:?}-Icons-Sharp"; done
    for name; do
      rm -rf "/usr/share/themes/${name:?}" "/usr/share/icons/${name:?}${suffix:?}"
      cp -r --no-preserve=mode,ownership "$themes/$name" /usr/share/themes/
      cp -r --no-preserve=mode,ownership "$icons/$name$suffix" /usr/share/icons/
    done' sh "$HOME/.themes" "$icons" "$suffix" "$gone" $names
  printf '%s\n' $names > "$helper/system"
fi
echo "applied $name"
