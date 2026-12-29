import banda, ciudad, piezas   # how long each piece is, and whether every note can be asked for: nothing is played
import sys; V = int(sys.argv[1]) if len(sys.argv) > 1 else 1
banda.Banda.put = lambda s, *a: None; banda.pitched = lambda name, m, *a: banda.np.zeros(4000, 'f4') if (banda.bank(name) and 20 < m < 108) else 1 / 0
for n, f in [*ciudad.PIEZAS.items(), *piezas.PIEZAS.items()]:
    try: b, l = piezas.compone(ciudad.PIEZAS if n in ciudad.PIEZAS else piezas.PIEZAS, n, V); t = b.at(b.end); print(f'{n:10s} {int(t // 60)}:{int(t % 60):02d}', len(b.marks), b.marks[-1] if b.marks else '-', 'TOO SHORT A TAPE' if t + 8 > b.secs * V else '')
    except Exception as e: import traceback; print(n, 'FAILS', repr(e), traceback.extract_tb(e.__traceback__)[1].lineno, traceback.extract_tb(e.__traceback__)[-1].name)
