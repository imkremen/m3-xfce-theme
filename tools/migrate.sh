#!/bin/sh
# Before version 0.3.0 the project was called m3-xfce-theme. This moves what it left in the home folder to the new name.
# apply.sh, restore.sh, picom.sh and the onecoat command run it first; it does nothing the second time.
set -e
old=$HOME/.local/share/m3-xfce-theme
new=$HOME/.local/share/onecoat
[ -d "$old" ] && [ ! -L "$old" ] && [ ! -e "$new" ] || exit 0
exec 9>"$old/lock"
flock 9
[ ! -L "$old" ] || exit 0

rename() { # FROM TO
  [ ! -f "$1" ] || mv -f "$1" "$2"
}
login=$HOME/.config/autostart
menu=$HOME/.local/share/applications
rename "$login/m3-day-night.desktop" "$login/onecoat-day-night.desktop"
rename "$login/m3-icons.desktop" "$login/onecoat-icons.desktop"
rename "$menu/m3-theme-settings.desktop" "$menu/onecoat-settings.desktop"
sed -i 's/^\(Name.*=\).*/\1Onecoat/; s/^StartupWMClass=.*/StartupWMClass=onecoat-settings/' "$menu/onecoat-settings.desktop" 2>/dev/null || true
for entry in "$login/onecoat-day-night.desktop" "$login/onecoat-icons.desktop" "$login/picom.desktop" "$menu/onecoat-settings.desktop"; do
  [ ! -f "$entry" ] || sed -i 's#/\.local/share/m3-xfce-theme/#/.local/share/onecoat/#' "$entry"
done
[ ! -f "$HOME/.xsessionrc" ] || sed -i '/# m3-xfce-theme$/s/m3-xfce-theme/onecoat/g' "$HOME/.xsessionrc"
for file in "$HOME/.config/gtk-3.0/xfce4-panel-tweaks.css" "$HOME"/.config/xfce4/panel/docklike-*.rc; do
  rename "$file.before-m3" "$file.before-onecoat"
done
# A copy: the picom that is running now watches the file it started with.
[ ! -f "$HOME/.config/picom/m3.conf" ] || cp "$HOME/.config/picom/m3.conf" "$HOME/.config/picom/onecoat.conf"
# Without this note the next login renews the scripts, whatever version they had.
rm -f "$old/version"
mv -T "$old" "$new"
# What runs in this session still uses the old path. restore.sh removes the link.
ln -s onecoat "$old"
