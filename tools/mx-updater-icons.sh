#!/bin/sh
# Make MX Updater use the outline icons that apply.sh copies. Run once; asks for the sudo password.
# Undo: sudo rm /usr/local/etc/mx-updater.conf
set -e
conf=/usr/local/etc/mx-updater.conf
dir=$HOME/.local/share/mx-updater-icons
[ -f "$dir/mx-updater-some.svg" ] || { echo "run apply.sh first" >&2; exit 1; }
[ -e "$conf" ] && { echo "$conf already exists, not touching it" >&2; exit 1; }
printf '[MX-Updater-Icons]\nicon_set_1_label = Material 3\nicon_set_1_path_some = %s\nicon_set_1_path_none = %s\n' \
  "$dir/mx-updater-some.svg" "$dir/mx-updater-none.svg" | sudo tee "$conf" >/dev/null
echo "written $conf; log out and in to see the icon"
