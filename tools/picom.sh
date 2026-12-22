#!/bin/sh
# Turn picom on or off for the current user. Needs the picom package: sudo apt install picom
# Usage: sh picom.sh on|off    then: sh apply.sh [--picom] THEME
#        sh picom.sh corners WINDOW MENU TOOLTIP    (apply.sh: rounds them like the theme does)
#        sh picom.sh watch     (the autostart entry: runs picom and gives compositing back to xfwm4 if it ends)
set -e
conf=$HOME/.config/picom/onecoat.conf
auto=$HOME/.config/autostart/picom.desktop
helper=$HOME/.local/share/onecoat
previews=/general/cycle_preview
compositor() { # xfwm4|picom
  if [ "$1" = picom ]; then
    # Window previews in Alt+Tab come from the compositor of xfwm4; without it they are a blue stand-in, so show icons.
    if [ ! -f "$helper/previews" ]; then
      mkdir -p "$helper"
      xfconf-query -c xfwm4 -p $previews > "$helper/previews" 2>/dev/null || echo true > "$helper/previews"
    fi
    xfconf-query -c xfwm4 -p $previews -n -t bool -s false
    xfconf-query -c xfwm4 -p /general/use_compositing -n -t bool -s false
  else
    xfconf-query -c xfwm4 -p /general/use_compositing -n -t bool -s true
    [ ! -f "$helper/previews" ] || xfconf-query -c xfwm4 -p $previews -n -t bool -s "$(cat "$helper/previews")"
    rm -f "$helper/previews"
  fi
}
stop() {
  # The watcher first, or it would take the end of picom for a crash.
  pkill -u "$(id -u)" -f 'picom[.]sh watch' || true
  pkill -x -u "$(id -u)" picom || true
  # xfwm4 tries to take over only once and fails while picom is still on its way out.
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    pgrep -x -u "$(id -u)" picom >/dev/null || break
    sleep 0.5
  done
  sleep 0.5
}
write_conf() {
  # picom.conf has the numbers of the Material style.
  read -r window menu tooltip < "$helper/corners" 2>/dev/null || { window=16 menu=12 tooltip=6; }
  # picom works in real pixels, so 2x window scaling needs twice the radius and shadow.
  scale=1
  [ "$(xfconf-query -c xsettings -p /Gdk/WindowScalingFactor 2>/dev/null)" != 2 ] || scale=2
  mkdir -p "$(dirname "$conf")"
  sed "s/^corner-radius = 16;/corner-radius = $((window * scale));/; s/\"16:window/\"$((window * scale)):window/; s/\"12:window/\"$((menu * scale)):window/; s/\"6:window/\"$((tooltip * scale)):window/
    s/^shadow-radius = 18;/shadow-radius = $((18 * scale));/; s/^shadow-offset-x = -18;/shadow-offset-x = -$((18 * scale));/; s/^shadow-offset-y = -12;/shadow-offset-y = -$((12 * scale));/" "$(dirname "$0")/picom.conf" > "$conf.new"
  mv "$conf.new" "$conf"
}
case $1 in
  corners)
    mkdir -p "$helper"
    new="${2:?} ${3:?} ${4:?}"
    [ "$new" != "$(cat "$helper/corners" 2>/dev/null)" ] || exit 0
    echo "$new" > "$helper/corners"
    [ ! -f "$conf" ] || write_conf
    # It reads its settings again on this signal.
    pkill -USR1 -x -u "$(id -u)" picom || true ;;
  on)
    sh "$(dirname "$0")/migrate.sh"
    command -v picom >/dev/null || { echo "picom is not installed: sudo apt install picom" >&2; exit 1; }
    mkdir -p "$(dirname "$auto")" "$helper"
    write_conf
    # The project folder may go away, so the login entry works from a copy.
    cmp -s "$0" "$helper/picom.sh" || cp "$0" "$(dirname "$0")/migrate.sh" "$helper/"
    printf '[Desktop Entry]\nType=Application\nName=picom\nExec=sh "%s/picom.sh" watch\nOnlyShowIn=XFCE;\n' "$helper" > "$auto"
    # Only one compositor can run at a time.
    stop
    compositor picom
    sleep 1
    setsid sh "$helper/picom.sh" watch >/dev/null 2>&1 &
    sleep 3
    if ! pgrep -x -u "$(id -u)" picom >/dev/null; then
      compositor xfwm4
      rm -f "$auto"
      echo "picom did not start, xfwm4 compositing is back on:" >&2
      cat "$HOME/.cache/picom.log" >&2
      exit 1
    fi
    echo "picom is on" ;;
  off)
    sh "$(dirname "$0")/migrate.sh"
    stop
    # The package has its own autostart entry; this one hides it.
    printf '[Desktop Entry]\nType=Application\nName=picom\nHidden=true\n' > "$auto"
    compositor xfwm4
    echo "picom is off" ;;
  watch)
    compositor picom
    sleep 1
    picom --config "$conf" > "$HOME/.cache/picom.log" 2>&1 || true
    # Without any compositor Conky gets a black box and shadows disappear. When the session ends there is nothing to do.
    if xprop -root _NET_SUPPORTING_WM_CHECK >/dev/null 2>&1; then compositor xfwm4; fi ;;
  *) echo "usage: picom.sh on|off|corners WINDOW MENU TOOLTIP" >&2; exit 1 ;;
esac
