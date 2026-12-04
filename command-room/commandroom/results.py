"""Results: read what the codes wrote and turn it into numbers with units. Nothing is estimated here.

Thermal conductivity comes from ShengBTE's BTE.KappaTensorVsT_CONV (iterative solution) and _RTA files:
one row per temperature in K with the nine tensor components in W/(m K). The value shown is the mean of
xx, yy and zz. Potentials come from the files the training harness writes for every run: NAME.json (errors
per data set and per structure) and NAME.log (the error after each stretch of training).
"""
import fnmatch
import glob
import math
import os
import re

from .library import SYMBOLS
from .settings import read_json

FIT = {"ls": "least squares", "rfe": "RFE"}
GRID_END = re.compile(r"_g(\d+)$", re.I)
ELEMENT_KEYS = ("element", "elements", "species", "material")


def formula(name):
    """The name itself when it reads as a chemical formula ('C', 'MgO', 'CoSb3'); "" otherwise."""
    name = str(name or "")
    parts = re.findall(r"([A-Z][a-z]?)(\d*)", name)
    if not parts or "".join(a + b for a, b in parts) != name or any(a not in SYMBOLS for a, _ in parts):
        return ""
    return name


def parse_kappa(text):
    """Rows of a KappaTensorVsT file: [{"T": K, "k": mean of xx yy zz, "xx", "yy", "zz"}] in W/(m K)."""
    rows = []
    for line in text.splitlines():
        p = line.split()
        if len(p) < 10:
            continue
        try:
            v = [float(x) for x in p[:10]]
        except ValueError:
            continue
        rows.append({"T": v[0], "xx": v[1], "yy": v[5], "zz": v[9], "k": (v[1] + v[5] + v[9]) / 3.0})
    return rows


def parse_control(text):
    """The settings of a ShengBTE run that matter when two runs are compared."""
    out = {}
    for key in ("ngrid", "scell"):
        m = re.search(key + r"\(:\)\s*=\s*([0-9 ]+)", text)
        if m:
            out[key] = " ".join(m.group(1).split())
    m = re.search(r"scalebroad\s*=\s*([0-9.eE+-]+)", text)
    if m:
        out["scalebroad"] = m.group(1)
    out["nonanalytic"] = bool(re.search(r"nonanalytic\s*=\s*\.true\.", text, re.I))
    out["material"] = control_material(text)
    return out


def control_material(text):
    """The compound of a ShengBTE CONTROL from its elements and types lines: 'C', 'MgO', 'CoSb3'."""
    m = re.search(r"^\s*elements\s*=\s*(.+)$", text, re.M)
    names = re.findall(r"[\"']\s*([A-Za-z]+)\s*[\"']", m.group(1)) if m else []
    if not names:
        return ""
    m = re.search(r"^\s*types\s*=\s*([0-9 ,]+)", text, re.M)
    types = [int(t) for t in re.findall(r"\d+", m.group(1))] if m else []
    counts = [types.count(i + 1) for i in range(len(names))]
    if not all(counts):
        return "".join(names)
    g = math.gcd(*counts)
    return "".join(n + (str(c // g) if c // g > 1 else "") for n, c in zip(names, counts))


def split_name(name):
    """'DFT_rfe' -> ('DFT', 'rfe', ''); 'TORCH_x_ls_g18' -> ('TORCH_x', 'ls', '18'): where the forces came from, the fit and
    the q grid. A name may end in _g<N> (ShengBTE on N x N x N q points); a piece the name does not have stays empty."""
    m = GRID_END.search(name)
    base, grid = (name[:m.start()], m.group(1)) if m else (name, "")
    for tag in FIT:
        if base.lower().endswith("_" + tag):
            return base[:-len(tag) - 1], tag, grid
    return base, "", grid


def grid_key(control, named=""):
    """The q grid of a run as a short key: '18' for 18 x 18 x 18, '8 8 4' when the three numbers differ, '' when not known.
    The CONTROL file decides, because it is what ShengBTE read; the name (_g18) is used only when there is no CONTROL."""
    n = str((control or {}).get("ngrid") or "").split()
    if len(n) == 3:
        return n[0] if len(set(n)) == 1 else " ".join(n)
    return str(named or "")


def grid_points(grid):
    """How many q points a grid key stands for (5832 for '18'), to put the finest grid first; 0 when not known."""
    n = [int(x) for x in str(grid or "").split() if x.isdigit()]
    return n[0] ** 3 if len(n) == 1 else math.prod(n) if n else 0


def grid_words(grid):
    """'18' -> '18 × 18 × 18'; '8 8 4' -> '8 × 8 × 4'; '' -> ''."""
    n = str(grid or "").split()
    return " × ".join(n * 3 if len(n) == 1 else n)


def _text(path, limit=400000):
    try:
        with open(path, encoding="utf-8", errors="replace") as f:
            return f.read(limit)
    except OSError:
        return ""


def roots(folders):
    """The folders to search: a name with * stands for every folder that matches it."""
    out = []
    for folder in folders or []:
        for path in (sorted(glob.glob(folder)) if "*" in folder else [folder]):
            if path not in out:
                out.append(path)
    return out


def kappa_runs(folders, names=None):
    """Every folder (one level below the given ones) that holds a KappaTensorVsT file."""
    runs = []
    for root in roots(folders):
        for folder in sorted(glob.glob(os.path.join(root, "*", ""))):
            conv = parse_kappa(_text(os.path.join(folder, "BTE.KappaTensorVsT_CONV")))
            rta = parse_kappa(_text(os.path.join(folder, "BTE.KappaTensorVsT_RTA")))
            if not conv and not rta:
                continue
            name = os.path.basename(os.path.normpath(folder))
            source, method, named = split_name(name)
            runs.append({"id": f"{os.path.basename(os.path.normpath(root))}/{name}", "group": os.path.basename(os.path.normpath(os.path.dirname(os.path.normpath(root)))) or root,
                         "name": name, "source": source, "method": method, "conv": conv, "rta": rta, "folder": os.path.normpath(folder).replace(os.sep, "/"),
                         "control": parse_control(_text(os.path.join(folder, "CONTROL")))})
            runs[-1]["material"] = runs[-1]["control"].pop("material")
            runs[-1]["grid"] = grid_key(runs[-1]["control"], named)
            runs[-1]["about"] = describe_kappa(runs[-1])
            runs[-1]["decoded"] = decode_name(name, names)
            if runs[-1]["decoded"] and runs[-1]["decoded"]["says"]:
                runs[-1]["about"].insert(0, {"label": "Name", "text": runs[-1]["decoded"]["says"] + "."})
            if named and named != runs[-1]["grid"]:
                wrong = f"the name says a q grid of {grid_words(named)} but its CONTROL file has {grid_words(runs[-1]['grid'])}; the CONTROL file is what was run"
                runs[-1]["about"].append({"label": "Warning", "text": wrong[0].upper() + wrong[1:] + "."})
                if runs[-1]["decoded"]:
                    runs[-1]["decoded"]["warn"].append(wrong)
    return runs


def reference_of(run, runs, source="DFT"):
    """The run a run is measured against: forces from the reference source, the same material, the same fit and the same
    q grid. None when there is none: two q grids are never compared, because the conductivity itself changes with the grid."""
    return next((r for r in runs if r["source"] == source and r["method"] == run["method"] and (r.get("grid") or "") == (run.get("grid") or "")
                 and (r.get("material") or "") == (run.get("material") or "")), None)


def difference(run, reference, which="conv"):
    """Difference of a run to its reference in % at every temperature both have."""
    ref = {r["T"]: r["k"] for r in reference.get(which) or []}
    return [{"T": r["T"], "pct": 100.0 * (r["k"] - ref[r["T"]]) / ref[r["T"]]} for r in run.get(which) or [] if ref.get(r["T"])]


def comparable(run, reference):
    """Reasons why two ShengBTE runs cannot be compared fairly; empty when the settings match."""
    reasons = []
    a, b = run.get("grid") or "", reference.get("grid") or ""
    if a != b:
        reasons.append(f"q grid differs ({grid_words(a) or 'not known'} against {grid_words(b) or 'not known'})")
    for key, label in (("scell", "supercell"), ("scalebroad", "scalebroad")):
        a, b = run["control"].get(key), reference["control"].get(key)
        if a and b and a != b:
            reasons.append(f"{label} differs ({a} against {b})")
    if run["method"] != reference["method"]:
        reasons.append("the fit method differs")
    return reasons


EPOCH = re.compile(r"epoch\s+(\d+) loss \S+ lr \S+ train E (\S+) F (\S+) \| test E (\S+) F (\S+)")
LBFGS = re.compile(r"after L-BFGS \((\d+) it\) train E (\S+) F (\S+) \| test E (\S+) F (\S+)")


def parse_training_log(text):
    """Force error in meV/A on training and held-out structures after each printed step."""
    points = []
    for line in text.splitlines():
        m = EPOCH.match(line)
        if m:
            points.append({"step": int(m[1]), "train": float(m[3]), "test": float(m[5]), "phase": "Adam"})
            continue
        m = LBFGS.match(line)
        if m:
            points.append({"step": (points[-1]["step"] if points else 0) + int(m[1]), "train": float(m[3]), "test": float(m[5]), "phase": "L-BFGS"})
    return points


def _mean(group):
    values = [v["rel_pct"] for v in (group or {}).values() if isinstance(v, dict) and "rel_pct" in v and v is not None]
    return sum(values) / len(values) if values else None


def _sets(data):
    """Names of the data sets a run used: from its table per structure and from its error groups."""
    names = {str(r.get("src")) for r in data.get("rows") or [] if isinstance(r, dict) and r.get("src")}
    for box in ("test", "train", "unseen"):
        names.update(k for k in (data.get(box) or {}) if k != "all")
    return names


def element_of(data, name, rules=None):
    """The element or compound a training run is for; "" when nothing says it.

    Asked in this order: a field of the run file (element, elements, species, material); the rules of the
    local settings, {"C": {"splits": [...], "names": ["pattern*"], "sets": [...]}}; a data set whose name is
    a chemical formula ('C', 'MgO'), when the run has only one such. Potentials of different elements are never compared, so this decides the section.
    """
    for box in (data, data.get("args") or {}, data.get("cfg") or {}):
        for key in ELEMENT_KEYS:
            value = box.get(key) if isinstance(box, dict) else None
            if isinstance(value, (list, tuple)) and value:
                return "".join(str(v) for v in value)
            if isinstance(value, str) and value.strip():
                return value.strip()
    rules = {k: v for k, v in (rules or {}).items() if isinstance(v, dict)}
    split, sets = str((data.get("args") or {}).get("split") or ""), _sets(data)
    for element, rule in rules.items():
        if split and split in (rule.get("splits") or []):
            return element
    for element, rule in rules.items():
        if any(fnmatch.fnmatchcase(name, pattern) for pattern in rule.get("names") or []):
            return element
    for element, rule in rules.items():
        if sets & set(rule.get("sets") or []):
            return element
    named = sorted(s for s in sets if formula(s))
    return named[0] if len(named) == 1 else ""


def stamp(cfg):
    """Changes whenever a result file appears or is rewritten: [number of files, newest change]."""
    files = [p for root in roots(cfg.get("kappa")) for p in glob.glob(os.path.join(root, "*", "BTE.KappaTensorVsT_*"))]
    files += [p for root in cfg.get("runs") or [] for p in glob.glob(os.path.join(root, "*.json"))]
    newest = 0.0
    for path in files:
        try:
            newest = max(newest, os.path.getmtime(path))
        except OSError:
            pass
    return [len(files), round(newest, 3)]


def _num(value):
    return f"{value:g}" if isinstance(value, (int, float)) and not isinstance(value, bool) else str(value)


def _layers(hidden):
    if isinstance(hidden, str):
        hidden = [h for h in hidden.replace(" ", "").split(",") if h]
    elif isinstance(hidden, (int, float)):
        hidden = [hidden]
    hidden = [_num(h) for h in hidden or []]
    if not hidden:
        return ""
    return f"one hidden layer of {hidden[0]} neurons" if len(hidden) == 1 else f"{len(hidden)} hidden layers of {' and '.join(hidden)} neurons"


def _role(row):
    return row.get("role") or ("test" if row.get("test") else "train")


def describe_run(data):
    """What a training run is, in plain sentences taken from its own file: the model, the data, the training."""
    cfg, args, out = data.get("cfg") or {}, data.get("args") or {}, []
    model = []
    if cfg.get("rc_r") is not None:
        model.append(f"Each atom sees its neighbours up to {_num(cfg['rc_r'])} Å for distances"
                     + (f" and {_num(cfg['rc_a'])} Å for angles" if cfg.get("rc_a") is not None else "") + ".")
    if cfg.get("n_r") is not None and cfg.get("n_a") is not None:
        model.append(f"Its surroundings are described with {_num(cfg['n_r'])} radial and {_num(cfg['n_a'])} angular functions"
                     + (f", built from {_num(cfg['k_r'])} and {_num(cfg['k_a'])} basis functions" if cfg.get("k_r") is not None and cfg.get("k_a") is not None else "")
                     + (f", with angular terms up to l = {_num(cfg['lmax'])}" if cfg.get("lmax") is not None else "")
                     + ("; four- and five-body terms are added" if cfg.get("body45") else "") + ".")
    layers = _layers(cfg.get("hidden"))
    if layers:
        model.append(f"A network with {layers}" + (f" ({cfg['act']})" if cfg.get("act") else "") + " turns that description into the energy"
                     + (f"; {data['n_params']} parameters in all" if isinstance(data.get("n_params"), int) else "") + ".")
    if model:
        out.append({"label": "Model", "text": " ".join(model)})
    rows, text = [r for r in data.get("rows") or [] if isinstance(r, dict)], []
    if rows:
        def part(role):
            mine = [r for r in rows if _role(r) == role]
            return len(mine), ", ".join(sorted({str(r.get("src")) for r in mine if r.get("src")}))
        (n, a), (m, b), (k, c) = part("train"), part("test"), part("unseen")
        text.append(f"Trained on {n} structure{'s' if n != 1 else ''}" + (f" ({a})" if a else "") + ".")
        text.append(f"Checked on {m} structure{'s' if m != 1 else ''} it never saw" + (f" ({b})" if b else "") + "." if m
                    else "No structure was held out, so its error is a training error.")
        if k:
            text.append(f"{k} more {'were' if k != 1 else 'was'} left out of both" + (f" ({c})" if c else "") + ".")
    if args.get("split"):
        text.append(f"This choice of structures is the split called {args['split']}.")
    if text:
        out.append({"label": "Data", "text": " ".join(text)})
    text = []
    if args.get("epochs") is not None:
        text.append(f"{_num(args['epochs'])} steps of Adam" + (
            f", then at most {_num(args['lbfgs'])} steps of L-BFGS (it stops earlier when the loss changes by less than {args['lbfgs_tol']:g})" if args.get("lbfgs") and args.get("lbfgs_tol")
            else f", then {_num(args['lbfgs'])} steps of L-BFGS" if args.get("lbfgs") else "") + ".")
    if args.get("init"):
        start = os.path.splitext(os.path.basename(str(args["init"]).replace("\\", "/")))[0]
        text.append(f"It started from the model {start}" + (", with the descriptor scale recomputed for this data" if args.get("rescale") else "") + ".")
    elif "init" in args:
        text.append("It started from random weights.")
    if args.get("seed") is not None:
        text.append(f"Seed {_num(args['seed'])}.")
    if text:
        out.append({"label": "Training", "text": " ".join(text)})
    return out


def brief_run(data):
    """One short line that tells a run from its neighbours in a list."""
    cfg, args, rows, out = data.get("cfg") or {}, data.get("args") or {}, [r for r in data.get("rows") or [] if isinstance(r, dict)], []
    if cfg.get("rc_r") is not None and cfg.get("rc_a") is not None:
        out.append(f"cutoffs {_num(cfg['rc_r'])} and {_num(cfg['rc_a'])} Å")
    layers = _layers(cfg.get("hidden"))
    if layers:
        out.append(layers.replace("one hidden layer of ", "").replace(" hidden layers of ", " layers of "))
    if rows:
        held = sum(1 for r in rows if _role(r) == "test")
        out.append(f"{sum(1 for r in rows if _role(r) == 'train')} trained, {held} held out" if held else f"{sum(1 for r in rows if _role(r) == 'train')} trained, none held out")
    if args.get("init"):
        out.append("continues " + os.path.splitext(os.path.basename(str(args["init"]).replace("\\", "/")))[0])
    return "; ".join(out)


def describe_kappa(run):
    """What a ShengBTE run is, in plain sentences: where its forces came from, the fit and the settings."""
    control, out = run.get("control") or {}, []
    if run["source"].upper() == "DFT":
        out.append({"label": "Forces", "text": "The forces of the displaced supercells come from VASP (DFT). The runs with the same fit and the same q grid are measured against this one."})
    else:
        out.append({"label": "Forces", "text": f"The forces come from the potential {run['source']} instead of VASP."})
    out.append({"label": "Fit", "text": {"ls": "The force constants were fitted with least squares, which keeps every parameter.",
                                         "rfe": "The force constants were fitted with RFE, which removes the parameters that do not matter."}
                .get(run["method"], "The folder name does not say which fit was used.")})
    text, grid = [], run.get("grid") or grid_key(control)
    if grid:
        text.append(f"ShengBTE used a q grid of {grid_words(grid)} points" + ("" if control.get("ngrid") else " (from the name; its CONTROL file is not here)")
                    + (f" and force constants from a {grid_words(control['scell'])} supercell" if control.get("scell") else "") + ".")
    if control.get("nonanalytic"):
        text.append("The non-analytic correction for polar materials is on.")
    solved = [label for key, label in (("conv", "iterative"), ("rta", "relaxation time")) if run.get(key)]
    if solved:
        text.append(f"It has the {' and the '.join(solved)} solution.")
    if text:
        out.append({"label": "ShengBTE", "text": " ".join(text)})
    return out


def _same(a, b):
    try:
        return float(a) == float(b)
    except (TypeError, ValueError):
        return str(a).replace(" ", "") == str(b).replace(" ", "")


def decode_name(name, rules, data=None):
    """What a run name says, piece by piece, with the naming rules of the local settings (results, names).

    A name is cut at "_"; inside each piece the rules are tried in their order, each a regular expression matched at the
    current position ({"part", "means", "short", "check", "when"}). {1}, {2} in the texts are the groups of the match.
    A rule with "when" (a regular expression) is used only for names that match it, so one piece can mean different
    things in different families of names. "check"
    maps a field of the run file (cfg, then args) to the value the name claims; a claim that differs is reported in
    "warn". Pieces no rule explains are listed with means None. Returns None when there are no rules."""
    if not rules or not name:
        return None
    parts, warn = [], []
    cfg, args = ((data or {}).get("cfg") or {}), ((data or {}).get("args") or {})
    for token in name.split("_"):
        pos = 0
        while pos < len(token):
            for index, rule in enumerate(rules):
                try:
                    m = re.match(rule.get("part") or "(?!)", token[pos:]) if not rule.get("when") or re.search(rule["when"], name) else None
                except re.error:
                    m = None
                if m and m.end() > 0:
                    def fill(text, m=m):
                        return re.sub(r"\{(\d)\}", lambda g: m.group(int(g[1])) or "", text or "")
                    ok = None
                    for key, claim in (rule.get("check") or {}).items():
                        have = cfg.get(key, args.get(key))
                        if isinstance(have, (list, tuple)):
                            have = ",".join(str(x) for x in have)
                        if have is None or not data:
                            continue
                        same = _same(fill(str(claim)), have)
                        ok = same if ok is None else ok and same
                        if not same:
                            warn.append(f"the name says {m.group(0)} ({key} {fill(str(claim))}) but the run file has {key} {have}")
                    parts.append({"piece": m.group(0), "means": fill(rule.get("means")), "short": fill(rule.get("short") or rule.get("means")), "ok": ok, "rule": index})
                    pos += m.end()
                    break
            else:
                parts.append({"piece": token[pos:], "means": None, "short": None, "ok": None, "rule": None})
                pos = len(token)
    known = [p for p in parts if p["means"]]
    return {"parts": parts, "short": ", ".join(p["short"] for p in known), "says": "; ".join(f"{p['piece']} = {p['means']}" for p in known),
            "unknown": [p["piece"] for p in parts if not p["means"]], "warn": warn}


def name_legend(rules):
    """One line per naming rule that has an example: the piece as it looks in that example, its meaning, the example."""
    out = []
    for index, rule in enumerate(rules or []):
        d = decode_name(rule.get("example") or "", rules)
        part = next((p for p in (d or {}).get("parts", []) if p["rule"] == index), None)
        if part:
            out.append({"piece": part["piece"], "means": part["means"], "example": rule.get("example")})
    return out


def held_out_without_hardest(data):
    """(mean held-out force error without the worst held-out structure, {"structure", "pct"} of that structure), or (None, None).

    Only for runs with at least 3 held-out structures in their table per structure: one violent structure can dominate
    a small test set, and this second number shows how the run does on the others."""
    table = [r for r in data.get("rows") or [] if isinstance(r, dict) and isinstance(r.get("rel_pct"), (int, float))]
    rows = [r for r in table if r.get("held")] or [r for r in table if r.get("role") == "test" or (r.get("role") is None and r.get("test"))]
    if len(rows) < 3:
        return None, None
    worst = max(rows, key=lambda r: r["rel_pct"])
    rest = [r["rel_pct"] for r in rows if r is not worst]
    label = " ".join(str(x) for x in (worst.get("src"), worst.get("job")) if x)
    return sum(rest) / len(rest), {"structure": label, "pct": worst["rel_pct"]}


def potential_runs(folders, rules=None, names=None):
    """One line per finished training run: held-out and training force error in % of the DFT force RMS.

    A run file with a "held" group (the same held-out structures for every model of its family, whatever each model
    trained on) is scored on that group, so that models trained on different data are compared on the same structures.
    "stress" is the stress error in GPa on those structures, when the run file has it."""
    runs = []
    for root in folders or []:
        for path in glob.glob(os.path.join(root, "*.json")):
            data = read_json(path)
            if not isinstance(data, dict) or "test" not in data:
                continue
            name = os.path.basename(path)[:-5]
            test = {k: v for k, v in (data.get("held") or data.get("test") or {}).items() if isinstance(v, dict)}
            wo, hardest = held_out_without_hardest(data)
            runs.append({"name": name, "element": element_of(data, name, rules), "group": os.path.basename(os.path.dirname(os.path.normpath(root))) or root,
                         "test": _mean(test), "test_wo": wo, "hardest": hardest, "train": _mean(data.get("train")), "sets": {k: v.get("rel_pct") for k, v in test.items()}, "stress": (test.get("all") or {}).get("S_GPa"), "common_test": bool(data.get("held")),
                         "seconds": data.get("seconds"), "split": (data.get("args") or {}).get("split"), "cfg": data.get("cfg"),
                         "modified": os.path.getmtime(path), "about": describe_run(data), "brief": brief_run(data)})
            decoded = decode_name(name, names, data)
            runs[-1]["decoded"] = decoded
            if decoded and decoded["says"]:
                runs[-1]["about"].insert(0, {"label": "Name", "text": decoded["says"] + "." + (" Not explained: " + ", ".join(decoded["unknown"]) + "." if decoded["unknown"] else "")
                                             + (" Warning: " + "; ".join(decoded["warn"]) + "." if decoded["warn"] else "")})
    runs.sort(key=lambda r: (r["test"] is None, r["test"] if r["test"] is not None else 0))
    return runs


STUDY_FIGS = ("parity", "variability", "elastic_2nd", "elastic_3rd", "eos")
STUDY_CONSTANTS = ("C11", "C12", "C44", "B", "G_V", "C111", "C112", "C123", "C144", "C155", "C456")


def study_names(patterns):
    """The potentials that have a study: NAME/study.json under one of the study folders (glob patterns)."""
    out = {}
    for pat in patterns or []:
        for path in sorted(glob.glob(os.path.join(pat, "*", "study.json"))):
            out.setdefault(os.path.basename(os.path.dirname(path)), os.path.dirname(path))
    return out


def study_dir(patterns, name):
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", name or ""):
        return None
    return study_names(patterns).get(name)


def study_of(patterns, name):
    """What the study of one potential found, next to DFT: errors on the held-out fifth of every source, elastic
    constants, pressure at the reference cell, equation of state; and which figures and PDF it has."""
    d = study_dir(patterns, name)
    data = read_json(os.path.join(d, "study.json")) if d else None
    if not isinstance(data, dict):
        return None
    el, eos = data.get("elastic") or {}, data.get("eos") or {}
    dft, mod, de, me = (el.get(k) or {} for k in ("dft", "model", "dft_err", "model_err"))
    held = {k: v for k, v in (data.get("held_out_fifth") or {}).items() if isinstance(v, dict)}
    return {"made": data.get("made"), "trained_on": data.get("trained_on") or [], "held": held,
            "elastic": [{"name": k, "dft": dft[k], "model": mod.get(k), "dft_err": de.get(k), "model_err": me.get(k)} for k in STUDY_CONSTANTS if k in dft],
            "structures": el.get("structures"), "reference_a": el.get("reference_a_A"), "p0": [dft.get("P0"), mod.get("P0")],
            "eos": {k: eos[k] for k in ("dft", "model", "dft_E", "model_E") if isinstance(eos.get(k), dict)}, "pulay": eos.get("pulay_GPa"),
            "variability": data.get("variability") if isinstance(data.get("variability"), dict) else None,
            "figures": [f for f in STUDY_FIGS if os.path.isfile(os.path.join(d, f + ".png"))],
            "pdf": os.path.isfile(os.path.join(d, name + "_study.pdf"))}


def study_file(patterns, name, what):
    """The PDF ("pdf"), a figure (one of STUDY_FIGS) or the folder ("folder") of a study; never a path from outside."""
    d = study_dir(patterns, name)
    if not d:
        return None
    path = d if what == "folder" else os.path.join(d, name + "_study.pdf") if what == "pdf" else os.path.join(d, what + ".png") if what in STUDY_FIGS else None
    return path if path and os.path.exists(path) else None


COMPARE_FIGS = ("accuracy", "variability", "growth", "elastic", "eos", "kappa", "modes", "checks", "md", "jobs", "timing")


def _compare_dirs(patterns):
    out = {}
    for pat in patterns or []:
        for path in sorted(glob.glob(os.path.join(pat, "_compare", "compare.json"))):
            d = os.path.dirname(path)
            out.setdefault(os.path.basename(os.path.dirname(os.path.dirname(d))), d)
    return out


def study_compares(patterns):
    """The comparisons of studied potentials: _compare/compare.json in a study folder (written by mgo_compare.py), with the figures
    and PDF that exist. The id is the folder above the study folder, for example MgO_data."""
    out = []
    for cid, d in _compare_dirs(patterns).items():
        data = read_json(os.path.join(d, "compare.json"))
        if not isinstance(data, dict) or not isinstance(data.get("models"), list):
            continue
        out.append({"id": cid, "material": data.get("material"), "made": data.get("made"), "models": data["models"], "dft": data.get("dft") or {},
                    "ranking": data.get("ranking") or {}, "conclusions": data.get("conclusions") or {}, "pending": data.get("pending") or [],
                    "figures": [f for f in COMPARE_FIGS if os.path.isfile(os.path.join(d, f + ".png"))],
                    "pdf": bool(glob.glob(os.path.join(d, "*_compare.pdf")))})
    return out


def compare_file(patterns, cid, what):
    """The PDF ("pdf"), a figure (one of COMPARE_FIGS) or the folder ("folder") of one comparison; never a path from outside."""
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", cid or ""):
        return None
    d = _compare_dirs(patterns).get(cid)
    if not d:
        return None
    pdfs = sorted(glob.glob(os.path.join(d, "*_compare.pdf")))
    path = d if what == "folder" else (pdfs[0] if pdfs else None) if what == "pdf" else os.path.join(d, what + ".png") if what in COMPARE_FIGS else None
    return path if path and os.path.exists(path) else None


def potential_run(folders, name):
    """The detail of one run: error per structure and the training curve."""
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", name or ""):
        return None
    for root in folders or []:
        data = read_json(os.path.join(root, name + ".json"))
        if isinstance(data, dict):
            rows = [{"set": r.get("src"), "structure": r.get("job"), "dft_rms": r.get("dft_frms_meV"), "force": r.get("F_meV_A"),
                     "pct": r.get("rel_pct"), "energy": r.get("E_meV_atom"), "role": r.get("role") or ("test" if r.get("test") else "train")}
                    for r in data.get("rows") or [] if isinstance(r, dict)]
            return {"name": name, "rows": rows, "curve": parse_training_log(_text(os.path.join(root, name + ".log"))),
                    "cfg": data.get("cfg"), "args": data.get("args"), "seconds": data.get("seconds")}
    return None
