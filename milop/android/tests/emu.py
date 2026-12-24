"""What the tests on an Android emulator share: orders through adb, reading the screen, pictures, and the end of it all."""
import base64, glob, io, os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

failed = 0
shots = log = None


def begin(folder):
    global shots, log
    shots = os.path.abspath(folder)
    os.makedirs(shots, exist_ok=True)
    log = open(os.path.join(shots, 'log.txt'), 'w')


def ok(good, what):
    global failed
    print(('ok    ' if good else 'FAIL  ') + what, flush=True)
    failed += not good
    return good


def adb(*a, wait=60):
    try:
        r = subprocess.run(['adb', *a], capture_output=True, text=True, timeout=wait, errors='replace')
        return (r.stdout + r.stderr).strip()
    except subprocess.TimeoutExpired:
        return ''


def sh(cmd, wait=60):
    return adb('shell', cmd, wait=wait)


def shot(name):
    with open(os.path.join(shots, name + '.png'), 'wb') as f:
        subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=f, timeout=60)


def until(fn, secs, every=1.0):
    end = time.time() + secs
    while True:
        r = fn()
        if r or time.time() > end:
            return r
        time.sleep(every)


def logged(text, secs, tag='Milop'):
    return until(lambda: text in sh(f'logcat -d -s {tag}'), secs)


def fresh_log():
    log.write(sh('logcat -d -v time Milop:V Doble:V AndroidRuntime:E GoLog:V libc:F DEBUG:F *:S') + '\n----\n')
    log.flush()
    adb('logcat', '-c')


def nodes():
    sh('uiautomator dump /sdcard/ui.xml > /dev/null 2>&1')
    x = sh('cat /sdcard/ui.xml')
    try:
        return list(ET.fromstring(x[x.index('<?xml'):]).iter('node'))
    except (ValueError, ET.ParseError):
        return []


def find(text, exact=False):
    for n in reversed(nodes()):
        for k in ('text', 'content-desc', 'hint'):
            v = n.get(k) or ''
            if v == text or not exact and text in v or exact and re.fullmatch(re.escape(text) + r' \d+', v):  # a section with what is new in it
                x1, y1, x2, y2 = map(int, re.findall(r'-?\d+', n.get('bounds')))
                if x2 > x1 and y2 > y1:
                    return (x1 + x2) // 2, (y1 + y2) // 2


def tap(text, secs=20, exact=False):
    p = until(lambda: find(text, exact), secs, .5)
    if p:
        sh(f'input tap {p[0]} {p[1]}')
        time.sleep(1.2)
    return bool(p)


def field(secs=20):
    """Touches the box to write in, wherever the screen has one, once it has stopped moving: the keyboard pushes it up."""
    was = [None]

    def still():
        now = None
        for n in nodes():
            x1, y1, x2, y2 = map(int, re.findall(r'-?\d+', n.get('bounds') or '[0,0][0,0]'))
            if n.get('class') == 'android.widget.EditText' and x2 > x1 and y2 > y1:
                now = (x1 + x2) // 2, (y1 + y2) // 2
                break
        same, was[0] = now and now == was[0], now
        return same and now
    for _ in range(3):
        p = until(still, secs, .5)
        if p:
            sh(f'input tap {p[0]} {p[1]}')
            if until(lambda: any(n.get('class') == 'android.widget.EditText' and n.get('focused') == 'true' for n in nodes()), 6, .5):
                time.sleep(1)
                return True
        was[0] = None
    return False


def write(text):
    """Writes in the box that has been touched. A slow emulator drops letters: then it is rubbed out and done again."""
    for slow in range(3):
        for piece in re.findall(r'\S+\s*', text) if slow else [text]:
            sh('input text "' + piece.replace(' ', '%s') + '"')
        if until(lambda: find(text), 6, .5):
            return True
        print('       it was not written there:', on(), flush=True)
        field(10)
        sh('input keyevent KEYCODE_MOVE_END; input keyevent ' + 'KEYCODE_DEL ' * (len(text) + 6))
        time.sleep(1)
    return False


def on():
    """What can be read on the screen."""
    return [n.get('text') for n in nodes() if n.get('text')]


def card(text):
    """Asks something in the card over the home screen, as the widgets open it."""
    sh('input keyevent BACK; input keyevent BACK; input keyevent HOME')
    sh('am start -W -n app.milop/.Quick --es kind ask')
    if not field():
        return False
    return write(text) and tap('Enviar', 10, exact=True)


def finish():
    """Looks for crashes in the log, shows the end of it, and the pictures, small, for whoever cannot open the files of a run."""
    fresh_log()
    log.close()
    everything = open(os.path.join(shots, 'log.txt'), errors='replace').read()
    for bad in ('FATAL EXCEPTION', 'Fatal signal', 'panic:', ' E Milop', 'E/Milop'):
        if bad in everything:
            i = everything.index(bad)
            ok(False, 'in the log: ' + everything[i:i + 1800])
    print(everything[-3500:])
    if os.environ.get('PICTURES'):
        from PIL import Image
        for f in sorted(glob.glob(os.path.join(shots, '*.png'))):
            try:
                p, b = Image.open(f).convert('RGB'), io.BytesIO()
                p.resize((420, 420 * p.height // p.width)).save(b, 'WEBP', quality=62)
                print('PICTURE', os.path.basename(f), base64.b64encode(b.getvalue()).decode())
            except OSError as e:
                print('no picture', f, e)


def leave():
    print('all right' if not failed else f'{failed} failed')
    sys.exit(bool(failed))
