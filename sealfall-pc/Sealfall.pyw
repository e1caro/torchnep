"""Sealfall on the PC: opens the card game in its own window.

The game is the same one the phones play (https://e1caro.github.io/torchnep/sealfall/), shown in a window
without a Windows title bar and laid out for a PC: a wide playmat (both Champions, seals, five-card rows and
aether side by side, the hand along the bottom), a large copy of whatever card the mouse points at, wide
backdrops, and keys for the common moves (1-9 open a card in hand, Space plays it, ends the turn or
confirms, Esc closes, F11 full screen, right click opens a card). It needs the internet to load the game.
Saved duels, the collection and the online sign-in are kept by this program, apart from any browser.

usage:
    pythonw Sealfall.pyw                 open the game
    pythonw Sealfall.pyw --url URL       open another copy of the game (for tests, e.g. http://localhost:8795/)
    python Sealfall.pyw --help
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import window


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--url", default=window.HOME)
    return window.run(ap.parse_args().url)


if __name__ == "__main__":
    sys.exit(main())
