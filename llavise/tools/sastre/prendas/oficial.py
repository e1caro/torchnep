"""The officers of the Holy Office, of middling build. Their cassock and sash are Ortiz's files in another red (assets/ropa/lista.json); only the shoulder cape is their own: buttoned down to the hem, over the cassock alone."""
import ortiz

def muceta(C): return ortiz.muceta(C, 'oficial', ['ortiz_sotana'], cerrada=True, color='7d1216')
