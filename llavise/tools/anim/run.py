"""Runs a script of this folder inside an installed Blender, which does not put the folder on the path or cut its own arguments:
   blender -b --factory-startup -P run.py -- build.py <dataDir> <buildOut> --sheet"""
import sys, os, runpy
here = os.path.dirname(os.path.abspath(__file__)); a = sys.argv[sys.argv.index('--') + 1:]; sys.path.insert(0, here); sys.argv = [os.path.join(here, a[0])] + a[1:]; runpy.run_path(sys.argv[0], run_name='__main__')
