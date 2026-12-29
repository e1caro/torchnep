"""The stout officers: the same patterns on a wider body (jobs/sastre/cuerpos/c_oficialg.npz: halfway from Ortiz to m_grueso of tipos.py)."""
import ortiz

def sotana(C): return ortiz.sotana(C, de='oficialg', color='7d1216')
def faja(C): return ortiz.faja(C, 'oficialg')
def muceta(C): return ortiz.muceta(C, 'oficialg', ['oficialg_sotana'], cerrada=True, color='7d1216')
