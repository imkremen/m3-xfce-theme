"""Widgets of Qt drawn by Kvantum, saved as a picture: qt.py FILE"""
import sys

try:
    from PyQt6 import QtCore, QtGui, QtWidgets as W
except ImportError:
    try:
        from PyQt5 import QtCore, QtGui, QtWidgets as W
    except ImportError as error:
        print(error, file=sys.stderr)
        sys.exit(77)

Q = QtCore.Qt


def button(**properties):
    made = W.QPushButton('Button')
    for name, value in properties.items():
        made.setProperty(name, value)
    return made


def tool():
    made = W.QToolButton()
    made.setText('Tool')
    made.setAutoRaise(True)
    made.setCheckable(True)
    return made


def combo(editable=False):
    made = W.QComboBox()
    made.addItems(['Choice', 'Other'])
    made.setEditable(editable)
    return made


def ranged(kind):
    made = kind(Q.Orientation.Horizontal) if kind is not W.QProgressBar else kind()
    made.setRange(0, 100)
    made.setValue(40)
    made.setFixedWidth(90)
    return made


SMALL = [button, lambda: button(default=True), lambda: button(flat=True), lambda: button(checkable=True), tool,
         lambda: W.QCheckBox('Check'), lambda: W.QRadioButton('Radio'), lambda: W.QLineEdit('Field'), W.QSpinBox, combo, lambda: combo(True),
         lambda: ranged(W.QSlider), lambda: ranged(W.QScrollBar), lambda: ranged(W.QProgressBar)]
STATES = ['normal', 'hover', 'pressed', 'checked', 'disabled']


def tabs():
    made = W.QTabWidget()
    for text in ('First', 'Second', 'Third'):
        made.addTab(W.QLabel(f'{text} page'), text)
    return made


def table():
    made = W.QTreeWidget()
    made.setHeaderLabels(['Name', 'Size'])
    for name in ('Documents', 'Music', 'Pictures'):
        item = W.QTreeWidgetItem([name, '4 KB'])
        item.addChild(W.QTreeWidgetItem(['Inside', '1 KB']))
        made.addTopLevelItem(item)
    made.topLevelItem(0).setExpanded(True)
    made.topLevelItem(1).setSelected(True)
    made.setFixedSize(260, 150)
    return made


def group():
    made = W.QGroupBox('Group')
    W.QVBoxLayout(made).addWidget(W.QLabel('Inside'))
    return made


def menu():
    made = W.QMenu()
    made.addAction('Plain')
    made.addSeparator()
    ticked = made.addAction('Ticked')
    ticked.setCheckable(True)
    ticked.setChecked(True)
    made.addMenu('More')
    made.setActiveAction(ticked)
    return made


def bar():
    made = W.QMenuBar()
    for text in ('File', 'Edit', 'View'):
        made.addMenu(text)
    return made


def put(widget, state):
    if state == 'disabled':
        widget.setEnabled(False)
    elif state == 'hover':
        widget.setAttribute(Q.WidgetAttribute.WA_UnderMouse)
    elif state == 'pressed' and isinstance(widget, W.QAbstractButton):
        widget.setDown(True)
    elif state == 'checked' and isinstance(widget, W.QAbstractButton):
        widget.setChecked(True)


def main():
    app = W.QApplication(sys.argv)
    if app.style().objectName().lower() != 'kvantum':
        print('qt-style-kvantum is not installed for this Qt', file=sys.stderr)
        sys.exit(77)
    app.setFont(QtGui.QFont('DejaVu Sans', 10))
    app.setCursorFlashTime(0)
    window = W.QWidget()
    page = W.QVBoxLayout(window)
    small, large = W.QGridLayout(), W.QGridLayout()
    page.addLayout(small)
    page.addLayout(large)
    states = []
    for y, new in enumerate(SMALL):
        for x, state in enumerate(STATES):
            states.append((new(), state))
            small.addWidget(states[-1][0], y, x)
    for y, new in enumerate((bar, tabs, table, group)):
        for x, state in enumerate(('normal', 'disabled')):
            states.append((new(), state))
            large.addWidget(states[-1][0], y, x)
    window.setAttribute(Q.WidgetAttribute.WA_ShowWithoutActivating)
    window.show()
    for widget, state in states:
        put(widget, state)
    app.processEvents()
    whole, list_ = window.grab(), menu()
    list_.ensurePolished()
    list_.resize(list_.sizeHint())
    drawn = list_.grab()
    both = QtGui.QPixmap(max(whole.width(), drawn.width()), whole.height() + drawn.height())
    both.fill(QtGui.QColor('#808080'))
    painter = QtGui.QPainter(both)
    painter.drawPixmap(0, 0, whole)
    painter.drawPixmap(0, whole.height(), drawn)
    painter.end()
    both.save(sys.argv[1])


main()
