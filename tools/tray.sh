#!/bin/sh
# Running tray programs keep the icon they once drew. MX Updater draws it again when its choice of icons is set,
# so set the same one, as its settings window does; the others do when the size changes, so change it for a moment.
# apply.sh and restore.sh run this after changing the icon theme.
look=$(sed -n 's/^icon_look=\(icon_set_[0-9]*\)$/\1/p' "$HOME/.config/MX-Linux/mx-updater.conf" 2>/dev/null)
tray=org.mxlinux.UpdaterSystemTrayIcon
[ -z "$look" ] || gdbus call --session --timeout 3 --dest $tray --object-path /org/mxlinux/UpdaterSystemTrayIcon --method $tray.SetValue icon_look "$look" >/dev/null 2>&1
for p in $(xfconf-query -c xfce4-panel -l | sed -n 's#^/plugins/\(plugin-[0-9]*\)$#\1#p'); do
  [ "$(xfconf-query -c xfce4-panel -p "/plugins/$p")" = systray ] || continue
  size=$(xfconf-query -c xfce4-panel -p "/plugins/$p/icon-size" 2>/dev/null) || size=
  other=20
  [ "$size" != 20 ] || other=22
  xfconf-query -c xfce4-panel -p "/plugins/$p/icon-size" -n -t int -s $other
  sleep 1
  if [ -n "$size" ]; then xfconf-query -c xfce4-panel -p "/plugins/$p/icon-size" -s "$size"
  else xfconf-query -c xfce4-panel -p "/plugins/$p/icon-size" -r
  fi
done
exit 0
