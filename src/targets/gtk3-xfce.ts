import type { Theme } from '../core/design.ts';
import { edge, flood, height, look, paint } from './emit.ts';

/** The parts of the desktop itself: panel, menu, workspaces, icons on the wallpaper, notifications. */
export function gtk3Xfce(theme: Theme): string {
  const t = theme.metrics;
  const c = theme.surfaces;
  const part = theme.parts;
  const chosen = part.cell.selected!;
  // Mark of a window button: below it, on a vertical panel beside it. The clear part keeps it off the rounded edge, which would cut it.
  const indicator = (color: unknown, length: number, vertical = false): string => {
    const inset = t.indicator.inset;
    const depth = inset + t.indicator.thickness;
    return `background-image: linear-gradient(to ${vertical ? 'right' : 'top'}, transparent ${inset}px, ${color} ${inset}px); background-repeat: no-repeat; ` +
      `background-position: ${vertical ? '0 50%' : '50% 100%'}; background-size: ${vertical ? `${depth}px ${length}px` : `${length}px ${depth}px`};`;
  };
  return `/* The XFCE panel. External plugins live in windows of their own with the same class,
   so a border or rounding of the panel would appear around each of them. */
.xfce4-panel.background { border: none; border-radius: 0; background-color: ${c.raised}; color: ${c.text}; }
${look('.xfce4-panel button, .xfce4-panel button.flat', part.barButton)}
.xfce4-panel button { min-width: ${t.panel.control}px; ${height(t.panel.control)} padding: 0 4px; border: none; border-radius: ${t.panel.radius}px; }
${look('.xfce4-panel button:checked, .xfce4-panel .tasklist button:checked', part.barButton.selected!)}
.xfce4-panel .tasklist button { padding: 0 10px; }
/* docklike gives its buttons these classes; apply.sh --panel makes the marks of the plugin itself transparent. */
.xfce4-panel .tasklist button, #docklike-plugin button.open_group { ${indicator(c.dim, t.indicator.running)} }
.xfce4-panel .tasklist button:checked, #docklike-plugin button.active_group { ${indicator(c.accent, t.indicator.active)} }
#docklike-plugin.vertical button.open_group { ${indicator(c.dim, t.indicator.running, true)} }
#docklike-plugin.vertical button.active_group { ${indicator(c.accent, t.indicator.active, true)} }
${look('.xfce4-panel button#whiskermenu-button, .xfce4-panel button#applicationmenu-button', part.menuButton)}
${look('.xfce4-panel button#whiskermenu-button:checked, .xfce4-panel button#applicationmenu-button:checked', part.menuButton.selected!)}
.xfce4-panel button#whiskermenu-button { padding: 0 8px; }

/* The workspace switcher draws its thumbnails in these colours */
wnck-pager { background-color: ${c.track}; color: ${c.text}; }
wnck-pager:selected { ${paint(chosen.rest)} }

/* Whisker Menu. Its window is opaque: rounding in CSS would give black corners, so picom makes the corners. */
#whiskermenu-window { padding: 12px; border: none; border-radius: 0; background-color: ${c.raised}; }
#whiskermenu-window entry { ${height(t.bar, 2, edge(part.field))} border-radius: ${t.searchRadius}px; }
#whiskermenu-window treeview.view, #whiskermenu-window iconview, #whiskermenu-window scrolledwindow { background-color: ${c.window}; }
#whiskermenu-window treeview.view:selected, #whiskermenu-window iconview:selected { ${paint(chosen.rest)} }

#whiskermenu-window scrolledwindow, #whiskermenu-window .frame, #whiskermenu-window frame > border { border: none; }
${look('#whiskermenu-window button', part.barButton)}
${look('#whiskermenu-window button:checked', part.barButton.selected!)}

/* Desktop, notifications */
XfdesktopIconView.view { background-color: transparent; color: #FFFFFF; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8); border-radius: ${t.fieldRadius}px; }
/* The desktop almost never has the focus, so the grey of windows without focus does not suit it. */
XfdesktopIconView.view:selected, XfdesktopIconView.view:active, XfdesktopIconView.view:selected:backdrop { ${flood(chosen.rest.bg)} color: ${chosen.rest.fg}; text-shadow: none; }
#XfceNotifyWindow { padding: 12px; border: 1px solid ${c.line}; border-radius: ${t.windowRadius}px; background-color: ${c.raised}; color: ${c.text}; }
#XfceNotifyWindow label#summary { font-weight: 500; }
`;
}
