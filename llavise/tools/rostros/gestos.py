"""What a face can do: the names the game asks for, each a sum of expressions of ICT-FaceKit. The same moves serve every head (js/rostro.js reads them from one picture)."""
def both(k, w): return {k + '_L': w, k + '_R': w}


def side(s, **k): return {(q if q in ('mouthShrugLower', 'mouthShrugUpper', 'jawOpen') else q + '_' + s): v for q, v in k.items()}


G = {}
for s in 'LR':
    G['blink' + s] = side(s, eyeBlink=1.)
    G['smile' + s] = side(s, mouthSmile=.62, mouthDimple=.12, cheekSquint=.42, eyeSquint=.18, mouthUpperUp=.10)
    G['frown' + s] = side(s, mouthFrown=.85, mouthShrugLower=.16, mouthStretch=.10)
    G['brow' + s] = side(s, browDown=1.15, eyeSquint=.32, noseSneer=.22, cheekSquint=.15)
    G['squint' + s] = side(s, eyeSquint=.9, cheekSquint=.45); G['wide' + s] = side(s, eyeWide=1.); G['cheek' + s] = side(s, cheekSquint=1.); G['sneer' + s] = side(s, noseSneer=.8, mouthUpperUp=.35); G['outerUp' + s] = side(s, browOuterUp=1.)
G['jaw'] = dict(jawOpen=.42)
G['aa'] = dict(jawOpen=.52, **both('mouthUpperUp', .16), **both('mouthLowerDown', .32), **both('mouthStretch', .05))
G['ee'] = dict(jawOpen=.09, **both('mouthStretch', .30), **both('mouthSmile', .20), **both('mouthLowerDown', .62), **both('mouthUpperUp', .30))
G['oh'] = dict(jawOpen=.33, mouthFunnel=.72, mouthPucker=.22)
G['uu'] = dict(jawOpen=.05, mouthPucker=.85, mouthFunnel=.30)
G['pp'] = dict(mouthRollLower=.28, mouthRollUpper=.22, **both('mouthPress', .55))
G['browUp'] = dict(**both('browInnerUp', 1.), **both('browOuterUp', .5), **both('eyeWide', .12))
G['lookUp'] = both('eyeLookUp', 1.); G['lookDown'] = both('eyeLookDown', 1.); G['lookL'] = dict(eyeLookOut_L=1., eyeLookIn_R=1.); G['lookR'] = dict(eyeLookIn_L=1., eyeLookOut_R=1.)
G['mouthL'] = dict(mouthLeft=.6); G['mouthR'] = dict(mouthRight=.6); G['press'] = dict(**both('mouthPress', 1.), mouthShrugLower=.35); G['puff'] = both('cheekPuff', .7)
FIRST = 'blinkL blinkR jaw aa ee oh uu pp smileL smileR frownL frownR browL browR browUp lookUp lookDown lookL lookR'.split()      # the phone has these
ALL = FIRST + [k for k in G if k not in FIRST]


def delta(I, k): return sum(w * I.E[e] for e, w in G[k].items())
