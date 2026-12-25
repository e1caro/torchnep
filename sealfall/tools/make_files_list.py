"""make_files_list.py - write files.txt, the list from which installed Android apps see what changed.

usage: python make_files_list.py FOLDER TIME [--shell N]

FOLDER   the published game folder; files.txt is written into it
TIME     time of the commit in seconds: git log -1 --format=%ct
--shell  the oldest native version (sealfallShell in android-sealfall/app/build.gradle) that can show this game, default 2

Stops when the numbers in sw.js and index.html differ, or when a name has a sign that the app does not accept.
Left out: the music for the PC program (*.ogg), the wide pictures (*_wide.jpg), get.html, tools and README.md, which the Android app does not use.
"""
import argparse
import hashlib
import re
import sys
from pathlib import Path

NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]*(/[A-Za-z0-9][A-Za-z0-9_.-]*)*")


def files(root):
    for f in sorted(root.rglob("*")):
        p = f.relative_to(root).as_posix()
        if f.is_file() and not p.startswith("tools/") and not p.endswith((".ogg", "_wide.jpg")) and p not in ("get.html", "README.md", "files.txt"):
            yield p, f.read_bytes()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder", type=Path)
    ap.add_argument("time", type=int)
    ap.add_argument("--shell", type=int, default=2)
    a = ap.parse_args()
    n = [re.search(q, (a.folder / f).read_text(encoding="utf-8")) for f, q in (("sw.js", r"sealfall-v(\d+)"), ("index.html", r"const BUILD=(\d+)"))]
    if not all(n) or n[0].group(1) != n[1].group(1):
        sys.exit("the number of the game differs between sw.js and index.html")
    bad = [p for p, _ in files(a.folder) if not NAME.fullmatch(p)]
    if bad:
        sys.exit(f"names with signs that the app does not accept: {bad}")
    rows = [f"{hashlib.sha256(b).hexdigest()} {len(b)} {p}" for p, b in files(a.folder)]
    (a.folder / "files.txt").write_text("\n".join([f"sealfall 1 {a.time} {a.shell} {len(rows)}", *rows]) + "\n", encoding="utf-8", newline="\n")
    print(f"{len(rows)} files listed")


if __name__ == "__main__":
    main()
