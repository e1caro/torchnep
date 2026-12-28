# Builds a plan with this repo's build.py and my own framing. usage: gen.py <name> <outdir>; reads cfg_<name>.py (dict CFG)
import sys,os,importlib.util,json
D='/tmp/claude-0/s/125024575263/scratchpad/map/'; name,out=sys.argv[1:3]
cfg={}; exec(open(D+f'triana/cfg_{name}.py').read(),cfg)
sys.argv=['build.py',D]; sys.path.insert(0,'/home/user/torchnep/llavise/tools/map'); sys.dont_write_bytecode=True
import build
build.OUT=out; build.district(name,cfg['CFG'])
