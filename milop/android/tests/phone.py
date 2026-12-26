#!/usr/bin/env python3
"""Tries Milop on an Android emulator, connected to a copy for computers that runs next to it.

    phone.py <Milop.apk> <double.apk> <milop-linux> <tienda> <folder for pictures> [part]

It can be run in parts, each on an emulator of its own: encargos, movil, voz, aspecto.

The phone joins the computer by its link; a message like those of WhatsApp arrives at the phone and is read and
answered from the computer; the calendar of the phone goes and comes; a task put in on the computer sounds on the
phone. It books a table and buys something on the web, in a restaurant and a shop made for it (browser/fake).
Then, with invented data, pictures of the app and of every widget, in several of its looks."""
import http.cookiejar, json, os, re, subprocess, sys, tempfile, time, urllib.request

from emu import *

apk, double, program, shop = [os.path.abspath(a) for a in sys.argv[1:5]]
begin(sys.argv[5])
part = sys.argv[6] if len(sys.argv) > 6 else ''
PARTS = ('encargos', 'movil', 'voz', 'aspecto')
assert part in ('', *PARTS), part
kids = []


class PC:
    def __init__(self):
        self.dir = tempfile.mkdtemp()
        self.p = subprocess.Popen([program, '--sin-ventana', '--datos', self.dir, '--puerto', '48300', '--puerto-red', '48301', '--puerto-alexa', '-1'], stdout=subprocess.PIPE, text=True)
        kids.append(self.p)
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


def widgets(show, look='', secs=25):
    adb('logcat', '-c')
    sh(f"am start -W -n com.whatsapp/.Home --es show '{show}'")
    for one in show.split(','):
        ok(until(lambda: re.search(rf"widget drawn: {one.split(':')[0]} \S+ {look.lower()}", sh('logcat -d -s Milop')), secs), f'widget {one} {look}')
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

    ok(card('reserva mesa para 4 en Casa Lola el domingo a las 21:30'), 'asked in the card')
    ok(state('pregunta'), 'the phone goes through the pages of the restaurant and asks about the hour')
    here = last.get('device') != pc.get('all')['me']
    ok(here, '...by itself: the window is in the phone')
    ok(find('Dejarlo') and not find('Sí', exact=True), '...and the card does not ask for a yes to nothing')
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
    ok(tap('Sí, reservar', 20), 'the second yes')
    ok(state('hecho') and len(seen()['bookings']) == 1, 'the table is booked: ' + str(seen()['bookings']))

    sh('am start -W -n app.milop/.Main')
    ok(field(), 'an order in the app')
    write('compra una cafetera italiana de 6 tazas')
    sh('input keyevent ENTER')
    ok(state('tuya'), 'the shop asks who it is')
    front = lambda name: name in sh('dumpsys activity activities | grep -E "ResumedActivity"')
    ok(until(lambda: front('.Shop'), 20), 'the window comes to the person')
    time.sleep(2)
    shot('06-encargo-entrar')
    if ok(tap('Correo', 10), 'the page can be touched'):
        write('marina@example.org')
        tap('Contraseña', 10)
        write('secreto', seen=False)
        sh('input keyevent ENTER')
    ok(state('pendiente'), 'once inside, it goes on by itself')
    ok(last.get('total') == '24,94 €' and not seen()['orders'], 'it asks before paying: ' + str(last.get('ask')))
    ok(until(lambda: not front('.Shop'), 10), 'the window goes')
    high = until(lambda: find('¿Pago 24,94 €'), 20)
    shot('07-encargo-pagar')
    ok(high, 'the question is in sight')
    ok(tap('Sí, pagar 24,94', 20), 'the yes to pay')
    ok(state('hecho') and len(seen()['orders']) == 1, 'bought: ' + str(seen()['orders']))
    ok(until(lambda: find('He apuntado el gasto'), 10), '...and it says so in sight')
    shot('08-encargo-hecho')
    sh('input keyevent HOME')
    ok(until(lambda: 'app.milop/.Busy' not in sh('dumpsys activity services app.milop'), 20), 'the phone rests again')


def deeds(pc, phone):
    """What one asks a phone to do: call, open an app, show the way, sound an alarm."""
    ask = lambda text: pc.post('ask', text=text)
    front = lambda name: name in sh('dumpsys activity activities | grep -E "ResumedActivity"')
    for row in ("--uri content://com.android.contacts/raw_contacts --bind account_type:n: --bind account_name:n:",):
        sh('content insert ' + row)
    raw = re.findall(r'_id=(\d+)', sh('content query --uri content://com.android.contacts/raw_contacts --projection _id'))
    if ok(raw, 'a contact on the phone'):
        for kind, bind in (('name', "--bind data1:s:'Lucía Prieto'"), ('phone_v2', '--bind data1:s:600333444 --bind data2:i:2')):
            sh(f'content insert --uri content://com.android.contacts/data --bind raw_contact_id:i:{raw[-1]} --bind mimetype:s:vnd.android.cursor.item/{kind} {bind}')
        r = ask('llama a Lucía')
        ok('Llamando a Lucía Prieto' in str(r.get('text')), 'asked on the computer, the phone calls: ' + str(r))
        ok(until(lambda: re.search(r'mCallState=2|state: (DIALING|ACTIVE)', sh('dumpsys telephony.registry; dumpsys telecom | head -60')), 15), '...for real')
        time.sleep(2)
        shot('30-llamada')
        sh('input keyevent KEYCODE_ENDCALL')
    sh('input keyevent KEYCODE_WAKEUP; input keyevent HOME')
    print('      torch:', ask('enciende la linterna'))
    print('      volume:', ask('pon el móvil en silencio'), ask('quita el silencio del móvil'))

    # In the card over the home screen
    adb('emu', 'geo', 'fix', '-5.9900', '37.3900')
    if ok(card('busca una farmacia'), 'the card opens'):
        ok(until(lambda: find('Farmacia Sol'), 25), 'it finds what is near')
        print('      near the phone itself:', bool(find('a 60 m')))
    shot('31-farmacia')
    for want, text, activity in (('settings', 'abre los ajustes del móvil', 'com.android.settings'), ('the app by its name', 'abre WhatsApp', 'com.whatsapp')):
        card(text)
        ok(until(lambda: front(activity), 30), 'it opens ' + want) or print('      ', on(), flush=True)

    # A photo that another app shares goes to the question
    sh('am start -W -n com.whatsapp/.Home --es share ticket')
    ok(until(lambda: find('ticket'), 60), 'a photo shared from another app is clipped to the question') or print('      ', on(), sh('logcat -d -v raw Milop:W Doble:V *:S')[-600:], flush=True)
    shot('33-foto')

    # An alarm, with the phone locked and put away
    sh('input keyevent HOME; input keyevent KEYCODE_SLEEP')
    now = int(sh('date +%s'))
    when = sh(f'date -d @{now + 90} +"%Y-%m-%d %H:%M"').split()
    pc.post('put', col='alarms', fields={'date': when[0], 'time': when[1], 'label': 'Prueba', 'created': now * 1000})
    ok(until(lambda: front('.Ring'), 130, 3), 'the alarm lights the screen up over the lock')
    ok('mWakefulness=Awake' in sh('dumpsys power | grep mWakefulness='), '...which was off')
    sounds = lambda: re.search(r'usage=USAGE_ALARM.*state:started|state:started.*usage=USAGE_ALARM', sh('dumpsys audio'))
    ok(until(sounds, 8, 1), '...and sounds')
    shot('32-alarma')
    ok(tap('5 minutos más', 10), 'five minutes more')
    ok(until(lambda: not front('.Ring') and not sounds(), 10, 1), 'it stops at once')
    ok(until(lambda: [a for a in pc.cols('alarms') if a['time'] != when[1]], 20), '...and will sound again: ' + str(pc.cols('alarms')))
    ok(until(lambda: len(pc.cols('alarms')) == 1, 20), '...only then: ' + str(pc.cols('alarms')))
    sh('input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard; input keyevent HOME')


def both(pc, phone):
    """What the phone and the computer do together."""
    # ---- Android closes the app without warning, as when it updates its browser: the code used to connect does not come back ----
    fresh_log()
    print('       closed:', sh('p=$(pidof app.milop); echo $p; kill -9 $p'), flush=True)
    time.sleep(2)
    sh('am start -W -n app.milop/.Main')
    ok(logged('page ready', 60), 'it opens again after being closed')
    ok(until(lambda: find('Hablar con Milop'), 30) and not find('Conectar con otro dispositivo'), '...without asking for the code again') or print('      ', on(), flush=True)

    # ---- the forecast, from the real service ----
    place = next((p for p in pc.get('places?q=Sevilla') if 'España' in p['region']), None)
    if ok(place, 'the city is found: ' + str(place)):
        pc.post('put', col='settings', id='place', fields={k: place[k] for k in ('name', 'lat', 'lon')})
        sky = pc.get('weather')
        ok(len(sky.get('days', [])) == 7, f"the forecast comes: {sky.get('temp')}° {sky.get('text')}")
        sh('am start -W -n app.milop/.Main')
        tap('Hoy', 10, exact=True)
        ok(until(lambda: find('Ver la previsión'), 60, 2), '...on the phone too') or print('      ', on(), flush=True)
        shot('02-prevision')

    # ---- Android takes the page away, as when it is short of memory: Milop stays, and opens it again where it was ----
    sh('am start -W -n app.milop/.Main')
    tap('Compra', 10, exact=True)
    adb('logcat', '-c')
    print('       pages:', sh("for p in $(ps -A -o PID,NAME | grep -i sandboxed_process | awk '{print $1}'); do echo $p $(cat /proc/$p/cmdline | tr '\\0' ' '); kill -9 $p; done"), flush=True)
    ok(logged('the page has gone', 15), 'the page is taken away')
    ok(logged('page ready', 40), '...and comes back')
    ok(until(lambda: find('También puedes decir'), 20), '...where it was') or print('      ', on(), flush=True)
    tap('Hoy', 10, exact=True)
    fresh_log()

    # ---- a message arrives, after something that WhatsApp says of itself ----
    sh("am broadcast -n com.whatsapp/.Chat --es notice 'WhatsApp Web' --es text 'Activo en este momento'")
    sh("am broadcast -n com.whatsapp/.Chat --es from Irene --es text '¿Vienes el sábado? 🎉'")
    ok(logged('messages from whatsapp: 1 new', 25), 'the phone reads a WhatsApp notification')
    msg = until(lambda: next((m for m in pc.cols('msgs') if m.get('chat') == 'Irene'), None), 40)
    ok(not any('Web' in (m.get('chat') or '') for m in pc.cols('msgs')), '...and what WhatsApp says of itself is not a message')
    ok(msg and msg['text'] == '¿Vienes el sábado? 🎉', 'the message is on the computer: ' + str(msg and msg['text']))
    r = pc.post('message', app='whatsapp', chat='Irene', text='Claro, llevo postre ñam')
    print('      ', r)
    ok(logged('answered: Claro, llevo postre ñam', 40, 'Doble'), 'the answer written on the computer goes out through WhatsApp')
    ok(until(lambda: any(m.get('out') and m['chat'] == 'Irene' for m in pc.cols('msgs')), 30), '...and is in the conversation')

    # ---- one answers in WhatsApp itself: Android gives the notification the name of who wrote last, "You" ----
    for how in ("--es text '¿A qué hora?' --es mine 'A las nueve'", "--ez alone true --es mine 'Bueno, y media'", "--es group Piso --es text '¿Quién baja?' --es mine 'Bajo yo'"):
        sh(f"am broadcast -n com.whatsapp/.Chat --es from Irene {how}")
        time.sleep(2)
    mine = until(lambda: (lambda l: len(l) == 3 and l)([(m['chat'], m['text']) for m in pc.cols('msgs') if m.get('out') and 'postre' not in m['text']]), 40)
    ok(mine and sorted(mine) == [('Irene', 'A las nueve'), ('Irene', 'Bueno, y media'), ('Piso', 'Bajo yo')], f'what one answers in WhatsApp is in its conversation, as one\'s own: {mine}')
    ok(not any((m.get(k) or '').lower() in ('you', 'tú') for m in pc.cols('msgs') for k in ('chat', 'from')), '...and nobody is called You')
    ok(sum(m['text'] == '¿A qué hora?' for m in pc.cols('msgs')) == 1, '...nor is anything there twice')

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

    # ---- the rest that one asks a phone ----
    deeds(pc, phone)
    fresh_log()

    # ---- something due, with the app out of sight ----
    sh('input keyevent KEYCODE_HOME')
    when = sh(f'date -d @{int(sh("date +%s")) + 100} +"%Y-%m-%d %H:%M"').split()
    pc.post('put', col='tasks', fields={'text': 'Sacar la pizza', 'date': when[0], 'time': when[1], 'done': False})
    notice = lambda: 'Sacar la pizza' in sh('dumpsys notification --noredact')
    ok(until(notice, 130, 4), 'a task put in on the computer sounds on the phone at its time')
    ok(pc.post('control', device=phone['id'], action='ring').get('error') is None, 'the computer makes the phone ring')
    sh('cmd statusbar expand-notifications')
    time.sleep(2)
    shot('02-avisos')
    sh('cmd statusbar collapse')
    fresh_log()


def hearing(pc):
    """The microphone: with what Android has, with a phone that has nothing that works, and with Milop's own ear."""
    buy = lambda *what: until(lambda: all(any(w in b.get('text', '').lower() for b in pc.cols('buy')) for w in what), 40)
    drop = lambda: tap('Hablar con Milop', 20)
    others = [p for p in sorted(set(re.findall(r'packageName=(\S+)', sh('cmd package query-services -a android.speech.RecognitionService')))) if p != 'com.whatsapp']
    print('      what understands speech in this phone:', others, flush=True)
    sh('pm grant com.whatsapp android.permission.RECORD_AUDIO; settings put secure voice_recognition_service com.whatsapp/.Hears')
    sh("settings put global milop_oye 'añade manzanas a la compra'")

    # ---- with Android's, which has not got its Spanish ----
    tap('Hoy', 10, exact=True)
    ok(drop() and until(lambda: find('Para que te oiga'), 15), 'the first time it asks how to hear')
    shot('40-oir')
    ok(tap('Usar el de Android', 10), "Android's is chosen")
    ok(logged('com.whatsapp/.Hears offline: error 13', 40), '...which has no Spanish of its own')
    ok(buy('manzanas'), '...and is asked again in another way, until it hears: ' + str([b.get('text') for b in pc.cols('buy')]))
    ok(logged('it reads aloud: ', 40), '...and answers aloud, if it can: ' + str(re.findall(r'it reads aloud: .*', sh('logcat -d -s Milop'))))
    fresh_log()

    # ---- nothing works, as in some phones. The voice is closed while it talks, which must not leave the drop talking for ever ----
    sh('settings delete global milop_oye')
    for p in others:
        sh('pm disable-user --user 0 ' + p)
    ok(drop() and until(lambda: find('no contesta en este móvil'), 60), 'when nothing in the phone can hear, it says so and offers its own') or print('      ', on(), flush=True)
    shot('41-oir-averiado')
    for p in others:
        sh('pm enable ' + p)
    ok(tap('Descargar', 10, exact=True), 'it is downloaded')
    time.sleep(2)
    shot('42-voz-bajando')
    ok(until(lambda: find('Probar el micrófono'), 300, 3), '...whole') or print('      ', on(), flush=True)
    shot('43-voz-lista')

    # ---- its own, with the microphone of this phone, where nobody speaks ----
    ok(tap('Probar el micrófono', 10), 'the microphone is tried')
    ok(logged('own ear open in', 60), 'its own ear wakes up: ' + str(re.findall(r'own ear open in .*', sh('logcat -d -s Milop'))))
    shot('44-escuchando')
    ok(logged('own ear: ', 40), 'the microphone opens, and nobody has spoken: ' + str(re.findall(r'own ear.*', sh('logcat -d -s Milop'))))
    fresh_log()

    # ---- ...and with something said ----
    said = '/data/data/app.milop/files/dicho.wav'
    adb('push', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'compra.wav'), '/data/local/tmp/dicho.wav')
    owner = sh('stat -c %u /data/data/app.milop')
    sh(f'mkdir -p /data/data/app.milop/files; cp /data/local/tmp/dicho.wav {said}; chown {owner}:{owner} /data/data/app.milop/files {said}; restorecon -R /data/data/app.milop/files')
    tests_only(f'<string name="micro">{said}</string>')
    sh('am force-stop app.milop')  # after that: Android opens it again by itself at once, for the messages
    sh('am start -W -n app.milop/.Main')
    ok(logged('page ready', 60), 'it opens again')
    time.sleep(2)
    ok(drop(), 'the drop is touched')
    ok(buy('leche', 'pan'), 'what is said to it is done: ' + str([b.get('text') for b in pc.cols('buy')]))
    ok(logged('it reads aloud: true', 40), '...and it answers aloud again')
    shot('45-dicho')
    sh('input keyevent HOME')
    time.sleep(1.5)
    sh('am start -W -n app.milop/.Quick --es kind ask --ez listen true')
    ok(until(lambda: find('Leche y Pan'), 40), '...and from the drop of a widget too') or print('      ', on(), flush=True)
    shot('46-dicho-widget')
    # The app was closed by force: the messages have to come again without going to the settings.
    sh("am broadcast -n com.whatsapp/.Chat --es from Bruno --es text '¿Sigues ahí?'")
    ok(until(lambda: any(m.get('chat') == 'Bruno' for m in pc.cols('msgs')), 60), 'messages still arrive after it was closed by force')
    print('      ', re.findall(r'(?:own ear|it reads).*', sh('logcat -d -s Milop')), flush=True)
    sh('input keyevent BACK; input keyevent HOME')
    fresh_log()


def appearance():
    # ---- pictures, with invented data ----
    tests_only('<boolean name="demo" value="true"/>')
    sh('am force-stop app.milop')
    size = [int(x) for x in re.findall(r'(\d+)x(\d+)', sh('wm size'))[-1]]
    density = int(re.findall(r'\d+', sh('wm density'))[-1]) / 160
    w, h = int(size[0] / density) - 24, int(size[1] / density) - 100
    sh('am start -W -n app.milop/.Main')
    ok(logged('page ready', 60), 'it opens again')
    def painted():
        time.sleep(2)
        shot('10-hoy')
        return black('10-hoy') < .1
    ok(until(painted, 40), 'the first screen is painted')
    for n, view in enumerate(('Agenda', 'Compra', 'Bandeja', 'Más'), 11):
        if tap(view.capitalize(), 10, exact=True):
            time.sleep(1)
            name = f'{n}-{view.lower().replace("á", "a")}'
            shot(name)
            ok(black(name) < .1, f'the background is whole in {view}: {black(name):.0%} black')
            if view == 'Más':
                sh('input keyevent BACK')
    sh('am start -n app.milop/.Permits')
    time.sleep(2)
    shot('15-permisos')
    if card('que tengo hoy'):
        ok(until(lambda: find('Reunión'), 20), 'the card answers over the home screen')
    shot('16-tarjeta')
    sh('input keyevent BACK; input keyevent BACK')

    for look in ('Laguna', 'Nube', 'Brasa'):
        if look != 'Laguna':  # as a person does it: More, Settings, and the look
            sh('am start -W -n app.milop/.Main')
            tap('Más', 15, exact=True)
            tap('Ajustes', 10, exact=True)
            adb('logcat', '-c')
            for _ in range(8):
                if until(lambda: (find(look) or (0, size[1]))[1] < size[1] * .75, 2):  # and not under the bar of sections
                    break
                sh(f'input swipe {size[0] // 2} {size[1] * 3 // 4} {size[0] // 2} {size[1] // 4} 400')
                time.sleep(1)
            ok(tap(look, 10), 'the look is chosen: ' + look)
            time.sleep(1.5)
            shot(f'20-app-{look.lower()}')
        widgets(f'Bar:{w}x64,Day:{w}x{420 if look != 'Nube' else min(560, h - 90)}', look)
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
        widgets(f'Month:{w}x{420 if look != 'Nube' else min(600, h - 20)}', look)
        shot(f'27-widget-mes-{look.lower()}')
    widgets(f'Day:{w}x300,Month:{w}x330')
    shot('28-widgets-bajos')
    widgets(f'Day:{w}x200,Month:{w}x230')
    shot('28-widgets-dos-filas')
    widgets(f'Day:{w}x300,Month:{w}x330')
    if tap('Reunión', 5):
        ok('app.milop/.Main' in sh('dumpsys activity activities | grep -E "ResumedActivity"'), 'touching an appointment opens Milop')
    # With little height the month takes the place of the list, and choosing a day gives it back.
    widgets(f'Day:{w}x380')
    ok(tap('Ver el mes', 10, exact=True), 'the month in a low widget')
    time.sleep(1.5)
    shot('29-widget-bajo-mes')
    ok(tap(sh('date +%Y-%m') + '-15, ', 10) and until(lambda: find('Ver el mes', exact=True), 10), '...and choosing a day folds it')
    shot('29-widget-bajo-dia')


def main():
    kids.append(subprocess.Popen([shop, '0.0.0.0:48090', '127.0.0.1:11434']))
    pc = PC()
    ready()
    sh('setprop persist.sys.timezone Europe/Madrid; service call alarm 3 s16 Europe/Madrid > /dev/null')
    print(adb('install', '-r', apk, wait=240), flush=True)
    keyboard(double)
    tests_only('<string name="buscador">http://10.0.2.2:48090/?busca=</string>')  # before the phone starts it by itself
    for p in ('POST_NOTIFICATIONS', 'READ_CALENDAR', 'WRITE_CALENDAR', 'READ_CONTACTS', 'RECORD_AUDIO', 'CALL_PHONE', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'):
        sh(f'pm grant app.milop android.permission.{p}')
    sh('pm grant com.whatsapp android.permission.POST_NOTIFICATIONS')
    sh('cmd notification allow_listener app.milop/app.milop.Listener; dumpsys deviceidle whitelist +app.milop > /dev/null; appwidget grantbind --package com.whatsapp --user 0')
    adb('forward', 'tcp:47801', 'tcp:47801')  # the way from the computer to the phone, which on an emulator does not exist
    adb('logcat', '-c')

    # ---- it opens, and joins the computer by the link its code carries ----
    code = pc.post('pair/start')['code'].replace('-', '')
    settle()
    for _ in range(3):
        sh(f"am start -W -a android.intent.action.VIEW -d 'milop://pair?a=10.0.2.2:48301&c={code}'")
        there, pid = logged('page ready', 90), sh('pidof app.milop')
        form = tap('Conectar', 40, exact=True)
        if form or pid == sh('pidof app.milop'):
            break
        print('       Android closed it, and it is opened again:', killed(), flush=True)
    ok(there, 'the interface opens')
    ok(form, 'the link of the code opens the form to connect')
    phone = until(lambda: next((d for d in pc.get('devices') if d.get('kind') == 'movil'), None), 40)
    shot('01-conectado')
    if not ok(phone, 'the phone is one of the devices of the computer'):
        return pc

    if part in ('', 'encargos'):
        errands(pc)
        fresh_log()
    if part in ('', 'movil'):
        both(pc, phone)
    if part in ('', 'voz'):
        hearing(pc)
    if part in ('', 'aspecto'):
        appearance()
    return pc


try:
    main()
finally:
    finish()
    # Whatever is left running keeps the output of this job open, and the job waiting for it until its time is up.
    for p in kids:
        p.terminate()
        try:
            p.wait(10)
        except subprocess.TimeoutExpired:
            p.kill()
leave()
