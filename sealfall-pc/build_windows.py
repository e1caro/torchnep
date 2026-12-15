"""Build the Sealfall PC program for other people: a folder with Sealfall.exe that runs without Python, and a zip of it.

It needs PyInstaller and PySide6 (pip install pyinstaller PySide6). The browser languages other than English, the
browser's developer tools and the Qt translations are removed to keep the download small. The result is dist/Sealfall/Sealfall.exe and
dist/Sealfall-PC.zip. Progress shows as one bar in Command Room (Jobs).

usage:
    python build_windows.py [--no-zip] [--dist FOLDER]
    python build_windows.py --help
"""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.append(r"C:\Users\javic\ClaudeHub")
LEAVE_OUT = ["tkinter", "numpy", "torch", "matplotlib", "PIL", "scipy", "pandas", "IPython", "pytest"]


def trim(out):
    for folder in out.rglob("qtwebengine_locales"):
        for f in folder.glob("*.pak"):
            if f.stem != "en-US":
                f.unlink()
    for f in out.rglob("qtwebengine_devtools_resources*.pak"):
        f.unlink()
    for folder in out.rglob("translations"):
        if folder.parent.name in ("Qt6", "Qt", "PySide6"):
            for f in folder.glob("*.qm"):
                f.unlink()


def build(job, no_zip, dist):
    cmd = [sys.executable, "-m", "PyInstaller", "--noconfirm", "--clean", "--windowed", "--name", "Sealfall",
           "--icon", str(HERE / "sealfall_v2.ico"), "--add-data", f"{HERE / 'sealfall_v2.ico'};.",
           "--distpath", str(dist), "--workpath", str(HERE / "build"), "--specpath", str(HERE / "build")]
    for m in LEAVE_OUT:
        cmd += ["--exclude-module", m]
    r = subprocess.run(cmd + [str(HERE / "Sealfall.pyw")], capture_output=True, text=True, cwd=HERE)
    if r.returncode:
        raise SystemExit("PyInstaller failed:\n" + r.stderr[-1500:])
    out = dist / "Sealfall"
    if job:
        job.step(1, phase="trimming")
    trim(out)
    shutil.copy(HERE / "README.md", out / "README.md")
    size = sum(f.stat().st_size for f in out.rglob("*") if f.is_file()) / 1e6
    print(f"Program: {out / 'Sealfall.exe'} ({size:.0f} MB folder)")
    if job:
        job.step(2, phase="zip")
    if not no_zip:
        z = shutil.make_archive(str(dist / "Sealfall-PC"), "zip", dist, "Sealfall")
        print(f"Zip: {z} ({Path(z).stat().st_size / 1e6:.0f} MB)")
    if job:
        job.step(3, phase="done")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--no-zip", action="store_true")
    ap.add_argument("--dist", default=str(HERE / "dist"), help="output folder")
    a = ap.parse_args()
    dist = Path(a.dist).resolve()
    try:
        from jobtrack import Job
        job = Job("sealfall-pc-build", 3, project="Sealfall")
    except Exception:
        job = None
    try:
        build(job, a.no_zip, dist)
    except BaseException:
        if job:
            job.done(failed=True)
        raise
    if job:
        job.done()


if __name__ == "__main__":
    main()
