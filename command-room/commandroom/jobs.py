"""Jobs from the three places where work runs: this computer (the job files that ClaudeHub's jobtrack writes)
and the queues of the two clusters (Torque qstat, Slurm squeue).

Rules taken from ClaudeHub: a finished or failed job is shown for 5 minutes after it ended, then it only
stays in the history. A running job also gets a health from its file:
  running  it wrote progress lately;
  stalled  no update for longer than its own steps usually take (at least 20 min); hidden after a day of silence;
  paused   marked with `jobtrack.py pause`, stays until it moves again;
  stopped  it ran in a Windows process on this computer and that process is gone; hidden like a finished job.
"""
import glob
import os
import re
import socket
import threading
import time

from .settings import read_json

DONE_HIDE_S = 300
STALL_MIN_S = 1200
STALL_STEPS = 4
STALE_HIDE_S = 86400
RATE_WINDOW_S = 7200
FIELDS = ("name", "project", "total", "step", "metric", "phase", "state", "started", "updated", "cmd", "note", "paused", "work")
LEFT = re.compile(r"about\s+(?:(\d+)\s*d\s*)?(?:(\d+)\s*h\s*)?(?:(\d+)\s*min)?\s*left", re.I)

_samples = {}
_lock = threading.Lock()


def windows_alive(pid, updated):
    """True or False when the Windows process `pid` can be checked, None when it cannot.

    A process created after the job's last update is a new process that reused the number."""
    if os.name != "nt":
        return None
    import ctypes
    from ctypes import wintypes
    k = ctypes.WinDLL("kernel32", use_last_error=True)
    k.OpenProcess.restype = wintypes.HANDLE
    h = k.OpenProcess(0x1000, False, int(pid))
    if not h:
        return ctypes.get_last_error() == 5
    try:
        code = wintypes.DWORD()
        if not k.GetExitCodeProcess(h, ctypes.byref(code)) or code.value != 259:
            return False
        times = [wintypes.FILETIME() for _ in range(4)]
        if k.GetProcessTimes(h, *[ctypes.byref(t) for t in times]):
            made = ((times[0].dwHighDateTime << 32) | times[0].dwLowDateTime) / 1e7 - 11644473600
            if updated and made > updated + 2:
                return False
        return True
    finally:
        k.CloseHandle(h)


def checkable(job):
    """Only jobs that ran in a Windows Python process of their own on this computer can be checked by pid.

    Files written before jobtrack kept "os" count as Windows when their command starts with a drive letter."""
    cmd = job.get("cmd") or ""
    host = (job.get("host") or "").lower()
    windows = job.get("os") == "win32" if job.get("os") else re.match(r"^[A-Za-z]:[\\/]", cmd) is not None
    return (windows and isinstance(job.get("pid"), int) and not job.get("wsl") and "jobtrack.py" not in cmd
            and (not host or host == socket.gethostname().lower()))


def stall_after(job):
    """Seconds without an update before a running job counts as stalled: four of its usual steps, at least 20 min."""
    step, started, updated = job.get("step") or 0, job.get("started"), job.get("updated")
    per = (updated - started) / step if step and started and updated and updated > started else 0
    return max(STALL_MIN_S, STALL_STEPS * per)


def health(job, now, alive=windows_alive):
    state = job.get("state")
    if state in ("done", "failed", "paused"):
        return state
    if checkable(job) and alive(job["pid"], job.get("updated")) is False:
        return "stopped"
    return "stalled" if now - (job.get("updated") or 0) > stall_after(job) else "running"


def remember(job, now):
    """Keep the last two hours of (time, step) for each job, to measure its recent speed."""
    name, t, s = job.get("name"), job.get("updated"), job.get("step")
    if not t or s is None:
        return []
    with _lock:
        seen = _samples.setdefault(name, [])
        if seen and s < seen[-1][1]:
            seen.clear()
        if not seen or t > seen[-1][0]:
            seen.append((t, s))
        seen[:] = [p for p in seen if now - p[0] <= RATE_WINDOW_S]
        return list(seen)


def eta(job, now, seen=()):
    """Seconds left for a running job, from the time its own metric says, its recent speed or its average speed.

    None when it cannot be told, or when the job is already past the time it should have taken."""
    total, step, updated = job.get("total") or 0, job.get("step") or 0, job.get("updated") or now
    if not total or step >= total:
        return None
    m = LEFT.search(job.get("metric") or "")
    if m and any(m.groups()):
        d, h, mi = (int(x or 0) for x in m.groups())
        left = d * 86400 + h * 3600 + mi * 60 - (now - updated)
        return left if left > 0 else None
    if len(seen) >= 2 and seen[-1][0] - seen[0][0] >= 60 and seen[-1][1] > seen[0][1]:
        rate = (seen[-1][1] - seen[0][1]) / (seen[-1][0] - seen[0][0])
    elif step and job.get("started") and updated > job["started"]:
        rate = step / (updated - job["started"])
    else:
        return None
    left = (total - step) / rate - (now - updated)
    return left if left > 0 else None


def local(folder, now=None, alive=windows_alive):
    """Return {"live": [...], "history": [...]} from the job files, or None when the folder is not there."""
    if not folder or not os.path.isdir(folder):
        return None
    now = now or time.time()
    jobs = []
    for path in glob.glob(os.path.join(folder, "*.json")):
        raw = read_json(path)
        if not (isinstance(raw, dict) and raw.get("name")):
            continue
        job = {k: raw.get(k) for k in FIELDS}
        job["health"] = health(raw, now, alive)
        job["quiet"] = max(0, now - (raw.get("updated") or now))
        if job["health"] in ("running", "stalled"):
            job["stall_after"] = stall_after(raw)
            job["eta"] = eta(raw, now, remember(raw, now)) if job["health"] == "running" else None
        jobs.append(job)
    jobs.sort(key=lambda j: j.get("updated") or 0)

    def shown(j):
        h = j["health"]
        if h in ("running", "paused"):
            return True
        if h == "stalled":
            return j["quiet"] <= STALE_HIDE_S
        return j["quiet"] <= DONE_HIDE_S

    live = [j for j in jobs if shown(j)]
    history = [j for j in jobs if not shown(j)][-30:]
    return {"live": live, "history": history[::-1]}


TORQUE_STATE = {"R": "running", "Q": "queued", "H": "held", "W": "queued", "E": "running", "C": "done", "T": "queued", "S": "held"}


def parse_qstat(text):
    """Jobs from `qstat -u USER` (Torque): id, user, queue, name, session, nodes, tasks, memory, limit, state, elapsed."""
    jobs = []
    for line in text.splitlines():
        p = line.split()
        if len(p) < 11 or not re.match(r"^\d+", p[0]):
            continue
        jobs.append({"id": p[0].split(".")[0], "name": p[3], "queue": p[2], "nodes": p[5], "limit": p[8],
                     "state": TORQUE_STATE.get(p[9], p[9]), "elapsed": p[10] if p[10] != "--" else ""})
    return jobs


SQUEUE_FORMAT = "%i|%j|%T|%M|%l|%D|%R"
SLURM_STATE = {"RUNNING": "running", "PENDING": "queued", "COMPLETING": "running", "CONFIGURING": "queued", "SUSPENDED": "held",
               "COMPLETED": "done", "FAILED": "failed", "CANCELLED": "failed", "TIMEOUT": "failed", "NODE_FAIL": "failed"}


def parse_squeue(text):
    """Jobs from `squeue -h -o "%i|%j|%T|%M|%l|%D|%R"` (Slurm)."""
    jobs = []
    for line in text.splitlines():
        p = line.strip().split("|")
        if len(p) < 7 or not p[0]:
            continue
        jobs.append({"id": p[0], "name": p[1], "state": SLURM_STATE.get(p[2], p[2].lower()), "elapsed": p[3], "limit": p[4],
                     "nodes": p[5], "where": p[6]})
    return jobs


def match_step(job_name, lanes, stages):
    """Guess which row a queue job belongs to from its name; None when nothing matches."""
    low = job_name.lower()
    best = None
    for lane in lanes:
        key = re.sub(r"[^a-z0-9]", "", lane["name"].lower())
        if key and key in re.sub(r"[^a-z0-9]", "", low) and (best is None or len(key) > len(best[1])):
            best = (lane["name"], key)
    return best[0] if best else None
