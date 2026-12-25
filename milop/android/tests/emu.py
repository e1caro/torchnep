"""What the tests on an Android emulator share: orders through adb, reading the screen, pictures, and the end of it all."""
import base64, glob, io, os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

failed = 0
boxes = []  # what Android said that did not respond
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
    if not good and failed < 4:  # the first ones tell the most
        print('       ' + '\n       '.join(sh('logcat -d -v time -s Milop Doble AndroidRuntime:E').splitlines()[-14:]), flush=True)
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
    for _ in range(3):
        said = sh('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml')
        x = sh('cat /sdcard/ui.xml')
        try:
            l = list(ET.fromstring(x[x.index('<?xml'):]).iter('node'))
        except (ValueError, ET.ParseError):
            print('       the screen cannot be read:', said[:200], flush=True)
            return []
        # The home screen of a slow emulator puts a box over everything. One of Milop is for finish() to tell.
        box = next((n.get('text') for n in l if "isn't responding" in (n.get('text') or '')), '')
        wait = next((n for n in l if n.get('text') == 'Wait'), None)
        if not box or wait is None:
            return l
        print('       put aside:', box, flush=True)
        boxes.append(box)
        x1, y1, x2, y2 = map(int, re.findall(r'-?\d+', wait.get('bounds')))
        sh(f'input tap {(x1 + x2) // 2} {(y1 + y2) // 2}')
        time.sleep(1.5)
    return l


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


def ready():
    """The emulator is up, obeys, and keeps to itself that some app of its own is slow: that box would take what is typed."""
    adb('root')
    time.sleep(3)
    adb('wait-for-device')
    sh('settings put global hide_error_dialogs 1; settings put system screen_off_timeout 1800000; svc power stayon true; settings put secure show_ime_with_hard_keyboard 1')
    until(lambda: 'mCurrentFocus=Window' in sh('dumpsys window | grep mCurrentFocus'), 60)


def settle():
    """In a phone just turned on Google's services start again a couple of times, and Android closes with them whoever was
    using something of theirs: the page of an app does."""
    was = [None, 0]

    def same():
        now = sh('pidof com.google.android.gms.persistent; pidof com.google.android.gms')
        was[1] = was[1] + 1 if now and now == was[0] else 0
        was[0] = now
        return was[1] >= 6
    print('       the services of Google are still:', until(same, 100, 5), flush=True)


def killed():
    """What Android says of having closed Milop."""
    return [l for l in sh('logcat -d -s ActivityManager').splitlines() if 'app.milop' in l and ('Killing' in l or 'died' in l)][-4:]


def keyboard(double):
    """The keyboard of the stand-in, which writes whole sentences: on a slow emulator keys sent one by one get lost."""
    print(adb('install', '-r', double, wait=180), flush=True)
    # Android takes a while to know that there is a new keyboard.
    until(lambda: 'Unknown' not in sh('ime enable com.whatsapp/.Keys') and 'selected' in sh('ime set com.whatsapp/.Keys'), 90, 2)
    ok('com.whatsapp/.Keys' in sh('settings get secure default_input_method'), 'the keyboard for the test is in place')


def write(text, seen=True):
    """Writes in the box that has been touched, in place of what it had."""
    for _ in range(4):
        sh(f"am broadcast -n 'com.whatsapp/.Keys$Told' --es text {base64.b64encode(text.encode()).decode()}")
        if until(lambda: find(text), 6, .5) if seen else logged('keys: written', 4, 'Doble'):
            return True
        print('       it was not written there:', on(), sh('dumpsys input_method | grep -E "mCurMethodId|mInputShown|mServedView"').split(), sh('dumpsys window | grep mCurrentFocus'), flush=True)
        field(10)
    return False


def on():
    """What can be read on the screen."""
    return [n.get('text') for n in nodes() if n.get('text')]


def card(text):
    """Asks something in the card over the home screen, as the widgets open it."""
    for _ in range(3):
        sh('input keyevent BACK; input keyevent BACK; input keyevent HOME')
        # The keys are obeyed in their own time: the home screen has to be there first, or it comes on top of the card.
        until(lambda: 'app.milop' not in sh('dumpsys activity activities | grep -E "ResumedActivity"'), 15, .5)
        time.sleep(1.5)
        sh('am start -W -n app.milop/.Quick --es kind ask')
        if field(8):
            return write(text) and tap('Enviar', 10, exact=True)
        print('       the card is not there:', on(), flush=True)
    return False


def finish():
    """Looks for crashes in the log, shows the end of it, and the pictures, small, for whoever cannot open the files of a run."""
    closed = killed()
    fresh_log()
    log.close()
    everything = open(os.path.join(shots, 'log.txt'), errors='replace').read()
    # Only its own: the rest of the emulator has crashes too.
    for bad in (r'FATAL EXCEPTION.*\n.*Process: app\.milop', r'>>> (?:app\.milop|\S*libllama)', r'panic:', r'E/Milop'):
        if at := re.search(bad, everything):
            ok(False, 'in the log: ' + everything[at.start():at.start() + 1800])
    if failed:
        print('Android says:', closed, flush=True)
        print('Milop was closed because:', re.findall(r'timestamp=.*|.*reason=.*', sh('dumpsys activity exit-info app.milop'))[:12], flush=True)
    if any('Milop' in b for b in boxes):
        ok(False, 'Milop did not respond')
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


def black(name):
    """How much of a picture is black, which no look of Milop is."""
    from PIL import Image
    p = Image.open(os.path.join(shots, name + '.png')).convert('L').resize((60, 120))
    return sum(v < 8 for v in p.crop((0, 8, 60, 112)).getdata()) / (60 * 104)


def leave():
    print('all right' if not failed else f'{failed} failed')
    sys.exit(bool(failed))
