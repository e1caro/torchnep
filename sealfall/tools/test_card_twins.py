"""test_card_twins.py - no Sealfall card may be a worse copy of another card that costs less.

Two cards with the same rules text break the rule when one costs more and is no better in power,
cover or keywords. Any clan counts, because decks take guest cards from other clans.

    python -m pytest sealfall/tools/test_card_twins.py
"""
import re
from pathlib import Path

HTML = Path(__file__).resolve().parents[1] / "index.html"
LINE = re.compile(r"^def2?\('([a-z_]+)','([a-z]+)','([a-z]+)','[^']*','[^']*',(\d+),(\d+),(\d+)(?:,(\{.*\}))?\);\s*$", re.M)
KW = re.compile(r"kw:\[([^\]]*)\],?")


def cards():
    out = []
    for cid, clan, kind, cost, power, cover, opts in LINE.findall(HTML.read_text(encoding="utf-8")):
        opts = opts or "{}"
        m = KW.search(opts)
        kws = set(re.findall(r"'([a-z]+)'", m.group(1))) if m else set()
        rest = KW.sub("", opts)
        out.append((cid, kind, int(cost), int(power), int(cover), kws, rest))
    return out


def twins():
    cs = [c for c in cards() if c[1] != "champ"]
    bad = []
    for a in cs:
        for b in cs:
            if a[0] != b[0] and a[1] == b[1] and a[6] == b[6] and a[2] < b[2] and a[3] >= b[3] and a[4] >= b[4] and b[5] <= a[5]:
                bad.append(f"{b[0]} costs {b[2]} but is no better than {a[0]} at {a[2]}")
    return bad


def test_cards_found():
    assert len(cards()) > 100


def test_no_worse_twin():
    assert twins() == []


if __name__ == "__main__":
    print("\n".join(twins()) or "no twins")
