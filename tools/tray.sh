#!/bin/sh
# Running tray programs, the notification bell and the folder menu of the panel keep the icon they once drew. MX Updater draws it again when its choice of icons is set,
# so set the same one, as its settings window does; the others do when the size changes, so change it for a moment.
# apply.sh and restore.sh run this after changing the icon theme.
look=$(sed -n 's/^icon_look=\(icon_set_[0-9]*\)$/\1/p' "$HOME/.config/MX-Linux/mx-updater.conf" 2>/dev/null)
tray=org.mxlinux.UpdaterSystemTrayIcon
[ -z "$look" ] || gdbus call --session --timeout 3 --dest $tray --object-path /org/mxlinux/UpdaterSystemTrayIcon --method $tray.SetValue icon_look "$look" >/dev/null 2>&1
command -v xfconf-query >/dev/null || exit 0
again() { # PROPERTY TYPE: change a size of the panel for a moment
  size=$(xfconf-query -c xfce4-panel -p "$1" 2>/dev/null) || size=
  other=20
  [ "$size" != 20 ] || other=22
  xfconf-query -c xfce4-panel -p "$1" -n -t "$2" -s $other
  sleep 1
  if [ -n "$size" ]; then xfconf-query -c xfce4-panel -p "$1" -s "$size"
  else xfconf-query -c xfce4-panel -p "$1" -r
  fi
}
for p in $(xfconf-query -c xfce4-panel -l | sed -n 's#^/plugins/plugin-\([0-9]*\)$#\1#p'); do
  case $(xfconf-query -c xfce4-panel -p "/plugins/plugin-$p") in
    systray) again "/plugins/plugin-$p/icon-size" int ;;
    notification-plugin|directorymenu)
      # These have no size of their own, they follow the panel that they are on.
      for ids in $(xfconf-query -c xfce4-panel -l | grep '^/panels/panel-[0-9]*/plugin-ids$'); do
        ! xfconf-query -c xfce4-panel -p "$ids" | grep -qx "$p" || again "${ids%/*}/icon-size" uint
      done ;;
  esac
done
exit 0
