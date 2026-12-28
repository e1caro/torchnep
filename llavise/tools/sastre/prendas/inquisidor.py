"""The Inquisitor: a cassock down to the floor, a wide long cape, and a velvet shoulder cape down to the elbows, buttoned; the hood comes with his head and the ermine is laid on by the game. His sash is Ortiz's file."""
import ortiz

def sotana(C): return ortiz.sotana(C, de='inquisidor', baja=.085, color='7d1216')
def manteo(C): return ortiz.manteo(C, 'inquisidor', ['inquisidor_sotana', 'ortiz_faja'], baja=.075, vuelo=1.35, color='4f0b10')
def muceta(C): return ortiz.muceta(C, 'inquisidor', ['inquisidor_sotana', 'inquisidor_manteo'], cerrada=True, cuello=False, baja=.05, color='7d1216', tela='terciopelo')
