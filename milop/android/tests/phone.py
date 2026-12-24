#!/usr/bin/env python3
"""Tries Milop on an Android emulator, connected to a copy for computers that runs next to it.

    phone.py <Milop.apk> <double.apk> <milop-linux> <tienda> <folder for pictures>

The phone joins the computer by its link; a message like those of WhatsApp arrives at the phone and is read and
answered from the computer; the calendar of the phone goes and comes; a task put in on the computer sounds on the
phone. It books a table and buys something on the web, in a restaurant and a shop made for it (browser/fake).
Then, with invented data, pictures of the app and of every widget, in several of its looks."""
import http.cookiejar, json, os, re, subprocess, sys, tempfile, time, urllib.request
import xml.etree.ElementTree as ET

apk, double, program, shop, shots = [os.path.abspath(a) for a in sys.argv[1:6]]
os.makedirs(shots, exist_ok=True)
log = open(os.path.join(shots, 'log.txt'), 'w')
failed = 0
kids = []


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
        for k in ('text', 'content-desc'):
            v = n.get(k) or ''
            if v == text or not exact and text in v:
                x1, y1, x2, y2 = map(int, re.findall(r'-?\d+', n.get('bounds')))
                if x2 > x1 and y2 > y1:
                    return (x1 + x2) // 2, (y1 + y2) // 2


def tap(text, secs=20, exact=False):
    p = until(lambda: find(text, exact), secs, .5)
    if p:
        sh(f'input tap {p[0]} {p[1]}')
        time.sleep(1.2)
    return bool(p)


class PC:
    def __init__(self):
        self.dir = tempfile.mkdtemp()
        self.p = subprocess.Popen([program, '--sin-ventana', '--datos', self.dir, '--puerto', '48300', '--puerto-red', '48301', '--puerto-alexa', '-1'], stdout=subprocess.PIPE, text=True)
        url = self.p.stdout.readline().strip()
        self.base = url.split('/?')[0]
        self.web = urllib.request.build_opener(urllib.request.ProxyHandler({}), urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.web.open(url).read()

    def get(self, path):
        return json.load(self.web.open(self.base + '/api/' + path))

    def post(self, path, **d):
        r = urllib.request.Request(self.base + '/api/' + path, json.dumps(d).encode(), {'X-Milop': '1'})
        try:
            return json.load(self.web.open(r, timeout=60))
        except urllib.error.HTTPError as e:
            return {'error': e.read().decode()}

    def cols(self, name):
        return list(self.get('all')['cols'].get(name, {}).values())


def widgets(show, secs=25):
    adb('logcat', '-c')
    sh(f"am start -W -n com.whatsapp/.Home --es show '{show}'")
    for one in show.split(','):
        ok(logged('widget drawn: ' + one.split(':')[0], secs), 'widget ' + one)
    if 'Day' in show:
        ok(logged('widget list:', secs), '...with its list')
    time.sleep(2.5)


def tests_only(what):
    owner, at = sh('stat -c %u /data/data/app.milop'), '/data/data/app.milop/shared_prefs'
    sh(f'mkdir -p {at}; echo \'<?xml version="1.0" encoding="utf-8"?><map>{what}</map>\' > {at}/pruebas.xml; chown {owner}:{owner} {at} {at}/pruebas.xml; restorecon -R {at}')


def errands(pc):
    """The phone does two errands in its own window, with the computer (and a stand-in for its model) to think."""
    ok(until(lambda: any(d.get('model') for d in pc.get('devices')), 40), 'the computer has a model')
    pc.post('put', col='settings', id='me', fields={'full': 'Marina Soler Paz', 'tel': '600111222', 'mail': 'marina@example.org'})
    time.sleep(3)
    last = {}

    def state(*want, secs=90):
        def look():
            l = sorted((p for p in pc.cols('props') if p.get('kind') == 'web'), key=lambda p: p['created'])
            last.clear()
            last.update(l[-1] if l else {})
            return last.get('state') in want or last.get('state') == 'error'
        until(look, secs, .7)
        good = last.get('state') in want
        print('      ', {k: v for k, v in last.items() if k not in ('shot', 'payload', 'id')}, flush=True)
        return good

    seen = lambda: json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open('http://127.0.0.1:48090/_visto'))

    sh('am start -W -n app.milop/.Quick --es kind ask')
    time.sleep(2)
    if ok(tap('Pídeme algo', 10), 'the card opens'):
        sh('input text "reserva%smesa%spara%s4%sen%sCasa%sLola%sel%sdomingo%sa%slas%s21:30"')
        tap('Enviar', 10, exact=True)
    ok(state('pregunta'), 'the phone goes through the pages of the restaurant and asks about the hour')
    here = last.get('device') != pc.get('all')['me']
    ok(here, '...by itself: the window is in the phone')
    shot('03-encargo-pregunta')
    sh('input keyevent BACK; input keyevent BACK; input keyevent HOME')
    pc.post('errand', id=last.get('id'), do='answer', text='a las 9')  # answered from the computer, the phone put away
    ok(state('pendiente'), 'it fills the form in with nobody looking')
    ok(last.get('shot', '').startswith('data:image/jpeg'), '...and shows the page')
    ok(not seen()['bookings'], '...and has confirmed nothing yet')
    sh('am start -W -n app.milop/.Main')
    time.sleep(3)
    shot('04-encargo-confirmar')
    ok(tap('Sí, reservar', 20), 'the yes is given on the phone')
    time.sleep(4)
    ok(state('pendiente') and '10 € por persona' in last.get('warn', ''), 'it tells the condition the page puts')
    shot('05-encargo-aviso')
    tap('Sí, reservar', 20)
    ok(state('hecho'), 'the table is booked: ' + str(seen()['bookings']))

    sh('am start -W -n app.milop/.Main')
    ok(tap('Pídeme algo', 20), 'an order in the app')
    sh('input text "compra%suna%scafetera%sitaliana%sde%s6%stazas"')
    sh('input keyevent ENTER')
    ok(state('tuya'), 'the shop asks who it is')
    front = lambda name: name in sh('dumpsys activity activities | grep -E "ResumedActivity"')
    ok(until(lambda: front('.Shop'), 20), 'the window comes to the person')
    time.sleep(2)
    shot('06-encargo-entrar')
    if ok(tap('Correo', 10), 'the page can be touched'):
        sh('input text "marina@example.org"')
        tap('Contraseña', 10)
        sh('input text secreto; input keyevent ENTER')
    ok(state('pendiente'), 'once inside, it goes on by itself')
    ok(last.get('total') == '24,94 €' and not seen()['orders'], 'it asks before paying: ' + str(last.get('ask')))
    ok(until(lambda: not front('.Shop'), 10), 'the window goes')
    time.sleep(1)
    shot('07-encargo-pagar')
    ok(tap('Sí, pagar 24,94', 20), 'the yes to pay')
    ok(state('hecho'), 'bought: ' + str(seen()['orders']))
    shot('08-encargo-hecho')
    sh('input keyevent HOME')
    ok(until(lambda: 'app.milop/.Busy' not in sh('dumpsys activity services app.milop'), 20), 'the phone rests again')


def main():
    kids.append(subprocess.Popen([shop, '0.0.0.0:48090', '127.0.0.1:11434']))
    pc = PC()
    adb('root')
    time.sleep(3)
    adb('wait-for-device')
    sh('settings put system screen_off_timeout 1800000; svc power stayon true')
    sh('setprop persist.sys.timezone Europe/Madrid; service call alarm 3 s16 Europe/Madrid > /dev/null; settings put secure show_ime_with_hard_keyboard 1')
    print(adb('install', '-r', apk, wait=240), adb('install', '-r', double, wait=120), flush=True)
    for p in ('POST_NOTIFICATIONS', 'READ_CALENDAR', 'WRITE_CALENDAR', 'READ_CONTACTS', 'RECORD_AUDIO'):
        sh(f'pm grant app.milop android.permission.{p}')
    sh('pm grant com.whatsapp android.permission.POST_NOTIFICATIONS')
    sh('cmd notification allow_listener app.milop/app.milop.Listener; dumpsys deviceidle whitelist +app.milop > /dev/null; appwidget grantbind --package com.whatsapp --user 0')
    tests_only('<string name="buscador">http://10.0.2.2:48090/?busca=</string>')
    adb('forward', 'tcp:47801', 'tcp:47801')  # the way from the computer to the phone, which on an emulator does not exist
    adb('logcat', '-c')

    # ---- it opens, and joins the computer by the link its code carries ----
    code = pc.post('pair/start')['code'].replace('-', '')
    sh(f"am start -W -a android.intent.action.VIEW -d 'milop://pair?a=10.0.2.2:48301&c={code}'")
    ok(logged('core started', 40), 'the core runs in the phone')
    ok(logged('page ready', 60), 'the interface opens')
    ok(tap('Conectar', 40, exact=True), 'the link of the code opens the form to connect')
    phone = until(lambda: next((d for d in pc.get('devices') if d.get('kind') == 'movil'), None), 40)
    shot('01-conectado')
    if not ok(phone, 'the phone is one of the devices of the computer'):
        return pc

    # ---- the forecast, from the real service ----
    place = next((p for p in pc.get('places?q=Sevilla') if 'España' in p['region']), None)
    if ok(place, 'the city is found: ' + str(place)):
        pc.post('put', col='settings', id='place', fields={k: place[k] for k in ('name', 'lat', 'lon')})
        sky = pc.get('weather')
        ok(len(sky.get('days', [])) == 7, f"the forecast comes: {sky.get('temp')}° {sky.get('text')}")
        tap('Hoy', 10, exact=True)
        ok(until(lambda: find('Ver la previsión'), 40, 2), '...on the phone too')

    # ---- a message arrives ----
    sh("am broadcast -n com.whatsapp/.Chat --es from Irene --es text '¿Vienes el sábado? 🎉'")
    ok(logged('messages from whatsapp: 1 new', 25), 'the phone reads a WhatsApp notification')
    msg = until(lambda: next((m for m in pc.cols('msgs') if m.get('chat') == 'Irene'), None), 40)
    ok(msg and msg['text'] == '¿Vienes el sábado? 🎉', 'the message is on the computer: ' + str(msg and msg['text']))
    r = pc.post('message', app='whatsapp', chat='Irene', text='Claro, llevo postre ñam')
    print('      ', r)
    ok(logged('answered: Claro, llevo postre ñam', 40, 'Doble'), 'the answer written on the computer goes out through WhatsApp')
    ok(until(lambda: any(m.get('out') and m['chat'] == 'Irene' for m in pc.cols('msgs')), 30), '...and is in the conversation')

    # ---- the calendar ----
    sh("content insert --uri 'content://com.android.calendar/calendars?caller_is_syncadapter=true&account_name=ci&account_type=LOCAL' --bind account_name:s:ci --bind account_type:s:LOCAL --bind name:s:ci "
       '--bind calendar_displayName:s:CI --bind calendar_color:i:-12417548 --bind calendar_access_level:i:700 --bind ownerAccount:s:ci --bind visible:i:1 --bind sync_events:i:1')
    cal = re.findall(r'_id=(\d+)', sh('content query --uri content://com.android.calendar/calendars --projection _id'))
    now = int(sh('date +%s'))
    if ok(cal, 'a calendar on the emulator'):
        sh(f'content insert --uri content://com.android.calendar/events --bind calendar_id:i:{cal[-1]} --bind title:s:Dentista --bind dtstart:l:{(now + 7200) * 1000} --bind dtend:l:{(now + 9000) * 1000} --bind eventTimezone:s:Europe/Madrid')
        ev = until(lambda: next((e for e in pc.cols('events') if e.get('title') == 'Dentista'), None), 60)
        ok(ev, 'an appointment of the phone reaches the computer: ' + str(ev and (ev['date'], ev['start'])))
        if ev:
            pc.post('del', col='events', id=ev['id'])
            ok(until(lambda: 'Dentista' not in sh("content query --uri content://com.android.calendar/events --projection title --where 'deleted=0'"), 40), 'deleted on the computer, it goes from the calendar of the phone')

    # ---- errands on the web ----
    errands(pc)
    fresh_log()

    # ---- something due, with the app out of sight ----
    sh('input keyevent KEYCODE_HOME')
    when = sh(f'date -d @{now + 100} +"%Y-%m-%d %H:%M"').split()
    pc.post('put', col='tasks', fields={'text': 'Sacar la pizza', 'date': when[0], 'time': when[1], 'done': False})
    notice = lambda: 'Sacar la pizza' in sh('dumpsys notification --noredact')
    ok(until(notice, 130, 4), 'a task put in on the computer sounds on the phone at its time')
    ok(pc.post('control', device=phone['id'], action='ring').get('error') is None, 'the computer makes the phone ring')
    sh('cmd statusbar expand-notifications')
    time.sleep(2)
    shot('02-avisos')
    sh('cmd statusbar collapse')
    fresh_log()

    # ---- pictures, with invented data ----
    sh('am force-stop app.milop')
    tests_only('<boolean name="demo" value="true"/>')
    size = [int(x) for x in re.findall(r'(\d+)x(\d+)', sh('wm size'))[-1]]
    density = int(re.findall(r'\d+', sh('wm density'))[-1]) / 160
    w, h = int(size[0] / density) - 24, int(size[1] / density) - 100
    sh('am start -W -n app.milop/.Main')
    ok(logged('page ready', 60), 'it opens again')
    time.sleep(4)
    shot('10-hoy')
    for n, view in enumerate(('agenda', 'compra', 'bandeja', 'Más'), 11):
        if tap(view.capitalize(), 10, exact=True):
            time.sleep(1)
            shot(f'{n}-{view.lower().replace("á", "a")}')
            if view == 'Más':
                sh('input keyevent BACK')
    sh('am start -n app.milop/.Permits')
    time.sleep(2)
    shot('15-permisos')
    sh('am start -W -n app.milop/.Quick --es kind ask')
    time.sleep(2)
    if tap('Pídeme algo', 10):
        sh('input text "que%stengo%shoy"')
        tap('Enviar', 10, exact=True)
        ok(until(lambda: find('Reunión'), 20), 'the card answers over the home screen')
    shot('16-tarjeta')
    sh('input keyevent BACK; input keyevent BACK')

    for look in ('Laguna', 'Nube', 'Brasa'):
        if look != 'Laguna':  # as a person does it: More, Settings, and the look
            sh('am start -W -n app.milop/.Main')
            tap('Más', 15, exact=True)
            tap('Ajustes', 10, exact=True)
            adb('logcat', '-c')
            if not until(lambda: find(look), 4):
                sh(f'input swipe {size[0] // 2} {size[1] * 2 // 3} {size[0] // 2} {size[1] // 3} 400')
                time.sleep(1)
            ok(tap(look, 10), 'the look is chosen: ' + look)
            time.sleep(1.5)
            shot(f'20-app-{look.lower()}')
        widgets(f'Bar:{w}x64,Day:{w}x{min(560, h - 90)}')
        shot(f'21-widget-dia-{look.lower()}')
        if look == 'Laguna':
            ok(tap('Compra ', 10), 'the shopping of the widget')
            time.sleep(1.5)
            shot('22-widget-compra')
            row = until(lambda: find('Marcar como comprado'), 5)
            sh(f'input tap {row[0]} {row[1]}') if row else None
            time.sleep(3)
            shot('23-widget-comprado')
            ok(tap('Mensajes ', 10), 'the messages of the widget')
            time.sleep(1.5)
            shot('24-widget-mensajes')
            ok(tap('Agenda', 10, exact=True), 'back to the agenda')
            ok(tap('Ver el mes', 10, exact=True), 'the month inside the widget')
            time.sleep(1.5)
            shot('25-widget-dia-mes')
            tap('Hablar', 5, exact=True)
            time.sleep(2)
            shot('26-hablar')
            sh('input keyevent BACK; input keyevent BACK')
        widgets(f'Month:{w}x{min(600, h - 20)}')
        shot(f'27-widget-mes-{look.lower()}')
    widgets(f'Day:{w}x300,Month:{w}x330')
    shot('28-widgets-bajos')
    if tap('Reunión', 5):
        ok('app.milop/.Main' in sh('dumpsys activity activities | grep -E "ResumedActivity"'), 'touching an appointment opens Milop')
    return pc


pc = None
try:
    pc = main()
finally:
    fresh_log()
    log.close()
    everything = open(os.path.join(shots, 'log.txt'), errors='replace').read()
    for bad in ('FATAL EXCEPTION', 'Fatal signal', 'panic:', ' E Milop', 'E/Milop'):
        if bad in everything:
            i = everything.index(bad)
            ok(False, 'in the log: ' + everything[i:i + 1800])
    print(everything[-3500:])
    if os.environ.get('PICTURES'):  # small, in the log itself, for whoever cannot open the files of a run
        import base64, glob, io
        from PIL import Image
        for f in sorted(glob.glob(os.path.join(shots, '*.png'))):
            try:
                p, b = Image.open(f).convert('RGB'), io.BytesIO()
                p.resize((420, 420 * p.height // p.width)).save(b, 'WEBP', quality=62)
                print('PICTURE', os.path.basename(f), base64.b64encode(b.getvalue()).decode())
            except OSError as e:
                print('no picture', f, e)
    if pc:
        pc.p.terminate()
print('all right' if not failed else f'{failed} failed')
sys.exit(bool(failed))
