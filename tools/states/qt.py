"""Contact sheet: Qt 6 widgets in every state, drawn with the system style. Usage: qt.py OUT.png"""
import sys
from PyQt6.QtWidgets import *
from PyQt6.QtCore import Qt, QTimer
from PyQt6.QtGui import QPixmap, QPainter, QIcon
a = QApplication(sys.argv[:1])
def chk(t, s): c = QCheckBox(t); c.setTristate(True); c.setCheckState(s); return c
def rad(on): r = QRadioButton('Radio button'); r.setAutoExclusive(False); r.setChecked(on); return r
def tog(): b = QPushButton('On'); b.setCheckable(True); b.setChecked(True); return b
def combo(e): c = QComboBox(); c.addItems(['Choice', 'Second']); c.setEditable(e); return c
def lst():
    l = QListWidget(); l.addItems(['Row', 'Second']); l.setFixedHeight(52); i = l.item(1); i.setFlags(i.flags() | Qt.ItemFlag.ItemIsUserCheckable); i.setCheckState(Qt.CheckState.Unchecked); l.setCurrentRow(0); return l
def tabs():
    t = QTabWidget(); t.addTab(QLabel('content'), 'One'); t.addTab(QLabel('content'), 'Two'); t.setFixedHeight(60); return t
def grp(): g = QGroupBox('Group'); g.setCheckable(True); g.setChecked(False); g.setFixedHeight(48); return g
def sl(): s = QSlider(Qt.Orientation.Horizontal); s.setValue(40); return s
def pr(): p = QProgressBar(); p.setValue(40); return p
def tb(): b = QToolButton(); b.setIcon(QIcon.fromTheme('document-open')); b.setText('Open'); b.setToolButtonStyle(Qt.ToolButtonStyle.ToolButtonTextBesideIcon); return b
def le(t): e = QLineEdit(t); e.setPlaceholderText('Hint'); return e
C = Qt.CheckState
kinds = [('button', lambda: QPushButton('Button')), ('toggle', tog), ('toolbutton', tb), ('check', lambda: chk('Check box', C.Unchecked)), ('check+', lambda: chk('Check box', C.Checked)), ('mixed', lambda: chk('Mixed', C.PartiallyChecked)), ('radio', lambda: rad(False)), ('radio+', lambda: rad(True)),
 ('field', lambda: le('')), ('field with text', lambda: le('Text')), ('spin', QSpinBox), ('combo', lambda: combo(False)), ('combo with field', lambda: combo(True)), ('slider', sl), ('progress', pr), ('group', grp), ('list', lst), ('tabs', tabs)]
states = ['normal', 'hover', 'focus', 'disabled']
w = QWidget(); g = QGridLayout(w); g.setHorizontalSpacing(20); g.setVerticalSpacing(6)
for x, s in enumerate(states): g.addWidget(QLabel(s), 0, x + 1)
cells = []
for y, (n, mk) in enumerate(kinds):
    g.addWidget(QLabel(n), y + 1, 0)
    for x, s in enumerate(states):
        k = mk(); k.setMinimumWidth(200); g.addWidget(k, y + 1, x + 1); cells.append((k, s))
        if s == 'disabled': k.setEnabled(False)
        if s == 'hover': k.setAttribute(Qt.WidgetAttribute.WA_UnderMouse, True)
w.show()
def shot():
    p = w.grab(); q = QPainter(p); w.activateWindow()
    for k, s in cells:
        if s == 'focus':
            f = k.findChild(QTabBar) if isinstance(k, QTabWidget) else k
            f.setFocus(Qt.FocusReason.TabFocusReason); a.processEvents(); q.drawPixmap(k.pos(), k.grab())
    q.end(); p.save(sys.argv[1]); a.quit()
QTimer.singleShot(1200, shot); sys.exit(a.exec())
