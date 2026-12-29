"""Llavisé for Android: makes the app, and sends out new versions of the game.

    python android-llavise/build.py app NUMBER NAME              device-out/Llavise-NAME.apk, with the game as it is in the last commit
    python android-llavise/build.py app 0 NAME --ligera          device-out/Llavise-NAME-instalador.apk, small: it fetches the game when it opens
    python android-llavise/build.py version NUMBER NAME "NEWS"   publicado/version.txt (signature and list): once pushed, every phone that has the app offers that version

NUMBER goes up by one each time, for both. The game is taken from the commit, never from loose files, because the phones fetch what
changed from GitHub by its commit: push the commit first. Needs ~/android-dev/env.sh of this computer (JDK, Android SDK, Gradle).
"""
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
ENV = Path.home() / "android-dev" / "env.sh"
KEY = Path.home() / ".android" / "debug.keystore"
BASH = "C:/Program Files/Git/bin/bash.exe" if Path("C:/Program Files/Git/bin/bash.exe").exists() else "bash"
SHELL = 1  # raise it when the game needs something new from the Java side: older apps then leave that version alone
INSTALLER = 2  # the number that Android sees of the small app: raise it when the Java side changes, or phones that have the older one refuse it
DENSE = ("h_espe.glb", "b_jacket.glb", "lista.json", "cara.bin", *(f"h_{n}.glb" for n in (  # of the dense people for computers a phone uses the heads of the cast: FINE in js/main.js
    "madeja maese inq remedios paqui nino seno encarna candao grey irving donjuan murillo valdesleal aguador manara tejedora tejedor1 tejedor2 tieso vieja amolao chiflo ortiz of1 of2 of3 beanie wood").split()))


SMALL = ("assets/ui/muro_l.webp", "fonts/ibarra-real-nova-latin-wght-normal.woff2", "fonts/ibarra-real-nova-latin-wght-italic.woff2")  # all that the small app carries, with instalador/index.html


def wanted(path):
    top = path.split("/")[0]
    if top in ("tools", "tests") or path.lower().endswith((".md", ".ink")) or path.split("/")[-1].startswith("."):
        return False
    return not path.startswith("assets/people/hi/") or path.split("/")[-1] in DENSE


def git(*args):
    return subprocess.run(["git", "-C", str(REPO), *args], check=True, capture_output=True).stdout


def files(commit):
    """The files of the game in that commit, byte for byte: {path: contents}."""
    names = []
    for line in git("ls-tree", "-r", "-z", commit, "llavise/").split(b"\0"):
        if line:
            about, path = line.split(b"\t", 1)
            path = path.decode()[len("llavise/"):]
            if wanted(path):
                names.append((path, about.split()[2].decode()))
    ask = "\n".join(blob for _, blob in names) + "\n"
    raw = subprocess.run(["git", "-C", str(REPO), "cat-file", "--batch"], input=ask.encode(), check=True, capture_output=True).stdout
    at, out = 0, {}
    for path, blob in names:
        end = raw.index(b"\n", at)
        size = int(raw[at:end].split()[2])
        out[path] = raw[end + 1:end + 1 + size]
        at = end + 2 + size
    return out


def listing(number, name, commit, game, news=""):
    rows = {p: [hashlib.sha256(b).hexdigest(), len(b)] for p, b in sorted(game.items())}
    return {"codigo": number, "nombre": name, "app": SHELL, "commit": commit, "novedades": news, "ficheros": rows}


def env(line):
    if subprocess.run([BASH, "-c", f'source "{ENV.as_posix()}" && {line}'], cwd=HERE).returncode:
        raise SystemExit("it failed: " + line)


def main():
    if len(sys.argv) < 4 or sys.argv[1] not in ("app", "version"):
        raise SystemExit(__doc__)
    what, number, name, news = sys.argv[1], int(sys.argv[2]), sys.argv[3], " ".join(sys.argv[4:])
    commit = git("rev-parse", "HEAD").decode().strip()
    game = files(commit)
    small = what == "app" and "--ligera" in sys.argv
    if small:
        number, game = 0, {**{p: game[p] for p in SMALL}, "index.html": (HERE / "instalador" / "index.html").read_bytes()}
    about = listing(number, name, commit, game, news)
    text = json.dumps(about, ensure_ascii=False, separators=(",", ":"))
    size = sum(len(b) for b in game.values()) / 1e6
    if what == "app":
        out = HERE / "app" / "build" / "juego"
        shutil.rmtree(out, ignore_errors=True)
        for p, b in game.items():
            f = out / "j" / p
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(b)
        (out / "base.json").write_text(text, encoding="utf-8")
        (HERE / "local.properties").write_text("sdk.dir=" + str(Path.home() / "android-dev" / "sdk").replace("\\", "\\\\").replace(":", "\\:") + "\n")
        kind = "Debug" if "--prueba" in sys.argv else "Release"
        env(f'gradle -p . --offline assemble{kind} -q -Pcodigo={INSTALLER if small else max(1, number)} -Pnombre={name}')
        made = HERE / "app/build/outputs/apk" / kind.lower() / f"app-{kind.lower()}.apk"
        (HERE / "device-out").mkdir(exist_ok=True)
        apk = HERE / "device-out" / (f"Llavise-{name}{'-instalador' if small else ''}.apk" if kind == "Release" else "prueba.apk")
        shutil.copyfile(made, apk)
        print(f"{apk}: {apk.stat().st_size / 1e6:.1f} MB, {len(game)} files of the game ({size:.1f} MB), commit {commit[:8]}")
    else:
        if not git("branch", "-r", "--contains", commit).strip():
            raise SystemExit("push the commit first: the phones fetch the files from GitHub")
        out = HERE / "publicado"
        out.mkdir(exist_ok=True)
        listed, sig = out / "lista.tmp", out / "firma.tmp"
        listed.write_bytes(text.encode("utf-8"))
        env(f'"$JAVA_HOME/bin/java" Firma.java "{KEY.as_posix()}" publicado/lista.tmp publicado/firma.tmp')
        (out / "version.txt").write_bytes(b"".join(sig.read_bytes().split()) + b"\n" + listed.read_bytes())  # one file: GitHub may serve old copies for some minutes
        listed.unlink()
        sig.unlink()
        print(f"version {name} ({number}): {len(game)} files, {size:.1f} MB in all. Commit publicado/ and push it: that is what sends it out")


if __name__ == "__main__":
    main()
