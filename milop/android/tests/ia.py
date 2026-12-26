#!/usr/bin/env python3
"""Tries the model that runs inside the phone, on an Android emulator with nothing else at hand.

    ia.py <Milop.apk> <double.apk> <folder for pictures>

As a person would: in Devices, it is downloaded for real; then the card over the home screen is asked something that
only a model answers, twice; and left alone, the phone has its memory back."""
import os, re, sys, time
from emu import *

apk, double = [os.path.abspath(a) for a in sys.argv[1:3]]
begin(sys.argv[3])
running = lambda: sh('pidof libllama-server.so')


def ask(text, secs):
    """Asks in the card over the home screen, and answers what it says, and in how long."""
    if not card(text):
        return '', 0
    began = time.time()
    # What the card says is the longest thing on it that was not there before.
    old = ('Un momento', 'Preguntar', 'Tarea', 'Cita', 'Compra', 'Gasto', 'Pídeme algo', 'Abrir en Milop')
    new = lambda: max((n.get('text') for n in nodes() if n.get('package') == 'app.milop' and n.get('text') and n.get('text') != text and not n.get('text').startswith(old)), key=len, default='')
    said = until(new, secs, 1)
    return said or '', time.time() - began


def offered():
    """Goes to Devices, and takes the model that is offered there."""
    size = [int(x) for x in re.findall(r'(\d+)x(\d+)', sh('wm size'))[-1]]
    tap('Más', 20, exact=True)
    tap('Dispositivos', 10, exact=True)
    for _ in range(8):
        if (find('Descargar 1,9 GB') or (0, size[1]))[1] < size[1] * .78:  # above the bar at the bottom
            break
        sh(f'input swipe {size[0] // 2} {size[1] * 2 // 3} {size[0] // 2} {size[1] // 3} 400')
        time.sleep(1)
    shot('40-ia-elegir')
    return tap('Descargar 1,9 GB', 5)


def main():
    ready()
    print(adb('install', '-r', apk, wait=300), sh('grep MemTotal /proc/meminfo; nproc; df -h /data | tail -1'), flush=True)
    keyboard(double)
    sh('pm grant app.milop android.permission.POST_NOTIFICATIONS')
    settle()
    for again in range(3):
        sh('am start -W -n app.milop/.Main')
        if not ok(logged('page ready', 90), 'it opens'):
            return
        there = offered()
        # In a phone just turned on, the services of Google start again when the first page of an app uses them, and
        # Android closes that app with them. Whoever holds the phone opens it again. Closed by anything else, it fails.
        if there or again == 2 or not any('dying proc com.google.android.gms' in l for l in killed()):
            break
        print('       Android closed it with the services of Google, and it is opened again:', killed()[-1:], flush=True)
        fresh_log()
        settle()
    if not ok(there, 'it offers the model that suits the phone'):
        return
    if until(lambda: find('Bajarla con datos'), 8):  # this emulator says that its network is paid by the byte
        shot('41-ia-datos')
        print('       it waits for a wifi, until it is told', flush=True)
        tap('Bajarla con datos', 5)
    ok(until(lambda: 'Descargando la IA' in sh('dumpsys notification --noredact'), 30), 'a notice tells how the download goes')
    shot('41-ia-descargando')
    began = time.time()
    if not ok(until(lambda: find('Quitar la IA') or find('No se ha descargado'), 900, 5) and find('Quitar la IA'), f'downloaded in {time.time() - began:.0f} s'):
        shot('42-ia-fallo')
        return
    ok(until(lambda: 'Descargando la IA' not in sh('dumpsys notification --noredact'), 20), 'the notice goes')
    shot('42-ia-lista')

    said, took = ask('¿Cuál es la capital de Italia?', 420)
    ok('Roma' in said, f'the first answer, in {took:.0f} s: {said}')
    shot('43-ia-responde')
    print('      ', re.findall(r'ia: .*', sh('logcat -d -v raw Milop:I *:S')), flush=True)
    print('      ', sh('for p in $(pidof libllama-server.so); do grep -E "VmRSS|RssAnon" /proc/$p/status; done').split(), flush=True)
    said, took = ask('Escribe una frase para felicitar la Navidad a mi tía', 420)
    ok(len(said) > 15, f'the second, in {took:.0f} s: {said}')
    shot('44-ia-otra')
    sh('input keyevent BACK; input keyevent BACK; input keyevent HOME')
    ok(running(), 'it stays a while, for the next one')
    # Milop is out of sight, and Android stops its clocks: it has to wake up to let the memory go.
    ok(until(lambda: not running(), 420, 10), 'left alone, it goes and the memory is free again')


try:
    main()
finally:
    finish()
leave()
