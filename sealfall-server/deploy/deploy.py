"""Put the Sealfall online server on the Hetzner server that already runs GPUShare and Pliego.

Sends sealfall_server.py to /opt/sealfall, starts it in Docker (same image Pliego uses, nothing
is downloaded) and gives it one address in the Caddy web server:

    https://sealfall.A-B-C-D.sslip.io   accounts, friends and duels for the game

No GPUShare file is changed and Caddy is not restarted: one file is added,
/opt/pliego/caddy/sites/sealfall.caddy, one line "import /etc/caddy/pliego/sites/*.caddy" is added to
/opt/pliego/caddy/Caddyfile if it is not there, and Caddy reloads its setup without dropping
connections. The new setup is checked before the reload; if it is refused, or gpushare.eu or Pliego
stop answering afterwards, the two changes are undone.

Usage:
    python deploy.py --check      only look: is the server ready for it (changes nothing)
    python deploy.py              first install: send the files, start the server, add its address to Caddy
    python deploy.py --update     new version of the program only: send sealfall_server.py and restart the
                                  Sealfall container; Caddy, GPUShare and Pliego are not touched, accounts
                                  and running duels are kept, and the old program comes back if the new one
                                  does not answer
    python deploy.py --status     show whether it is running and how many accounts it has
    python deploy.py --remove     take it off the web (accounts stay in /opt/sealfall/data)

Options:
    --ip IP      server address (default 5.222.1.213)
    --key FILE   SSH key (default ~/.ssh/gpushare_server)
"""
import argparse
import io
import ssl
import subprocess
import sys
import tarfile
import time
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path.home() / "ClaudeHub"))
try:
    from jobtrack import Job
except ImportError:
    Job = None

IP = "5.222.1.213"
KEY = Path.home() / ".ssh" / "gpushare_server"
APP = "/opt/sealfall"
GPU = "/opt/gpushare"
PLIEGO = "/opt/pliego"
IMPORT = "import /etc/caddy/pliego/sites/*.caddy"
VALIDATE = (f"docker run --rm --env-file {GPU}/.env -v {GPU}/deploy/hetzner/Caddyfile:/etc/caddy/Caddyfile:ro "
            f"-v {PLIEGO}/caddy:/etc/caddy/pliego:ro caddy:2 caddy validate --config /etc/caddy/pliego/Caddyfile --adapter caddyfile")
RELOAD = f"cd {GPU} && docker compose exec -T caddy caddy reload --config /etc/caddy/pliego/Caddyfile --adapter caddyfile"


def ssh(a, command, data=None, check=True):
    cmd = ["ssh", "-i", str(a.key), "-o", "BatchMode=yes", "-o", "ConnectTimeout=15", "-o", "LogLevel=ERROR",
           f"root@{a.ip}", command]
    r = subprocess.run(cmd, input=data, capture_output=True)
    out = (r.stdout + r.stderr).decode(errors="replace").strip()
    if check and r.returncode:
        raise SystemExit(f"failed on the server: {command[:70]}\n{out[-1500:]}")
    return out


def status_of(url, tries=1, want=(200,)):
    code = 0
    for i in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=10, context=ssl.create_default_context()) as r:
                code = r.status
        except urllib.error.HTTPError as e:
            code = e.code
        except (urllib.error.URLError, OSError):
            code = 0
        if code in want:
            return code
        if i + 1 < tries:
            time.sleep(5)
    return code


def server_facts(a):
    env = ssh(a, f"grep -E '^GPUSHARE_(HOST|SITE_HOST)=' {GPU}/.env")
    facts = dict(line.split("=", 1) for line in env.splitlines() if "=" in line)
    host = facts.get("GPUSHARE_HOST", "").strip()
    if not host:
        raise SystemExit("GPUSHARE_HOST is not set on the server, so the Sealfall address is not known")
    nets = ssh(a, "docker network ls --format '{{.Name}}'").split()
    net = "gpushare_default" if "gpushare_default" in nets else next((n for n in nets if n.startswith("gpushare")), "")
    if not net:
        raise SystemExit("the GPUShare Docker network was not found on the server")
    live = ssh(a, f"cat {PLIEGO}/caddy/Caddyfile 2>/dev/null", check=False)
    override = ssh(a, f"cat {GPU}/docker-compose.override.yml 2>/dev/null", check=False)
    if "/etc/caddy/pliego/Caddyfile" not in override or "import /etc/caddy/Caddyfile" not in live:
        raise SystemExit("Caddy on the server does not use the Pliego setup this script builds on; nothing was changed")
    return {"host": f"sealfall.{host}", "net": net, "site": facts.get("GPUSHARE_SITE_HOST", "").strip(),
            "pliego": f"pliego.{host}", "has_import": IMPORT in live,
            "image": bool(ssh(a, "docker images -q python:3.12-alpine", check=False)),
            "free_mb": ssh(a, "free -m | awk '/^Mem:/{print $7}'", check=False)}


def bundle(f):
    files = {
        "server/sealfall_server.py": (HERE.parent / "sealfall_server.py").read_bytes(),
        "docker-compose.yml": (HERE / "docker-compose.yml").read_bytes(),
        ".env": f"SEALFALL_NETWORK={f['net']}\n".encode(),
    }
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w") as tar:
        for name, data in files.items():
            info = tarfile.TarInfo(name)
            info.size = len(data)
            info.mode = 0o644
            info.mtime = int(time.time())
            tar.addfile(info, io.BytesIO(data))
    return buf.getvalue()


def step(job, n, phase):
    print(phase)
    if job:
        job.step(n, phase=phase)


def undo_caddy(a, f):
    ssh(a, f"rm -f {PLIEGO}/caddy/sites/sealfall.caddy", check=False)
    if not f["has_import"]:
        ssh(a, f"test -f {PLIEGO}/caddy/Caddyfile.before_sealfall && cp {PLIEGO}/caddy/Caddyfile.before_sealfall {PLIEGO}/caddy/Caddyfile", check=False)
    ssh(a, RELOAD, check=False)
    print("the Caddy change was undone; GPUShare and Pliego run as before")


def caddy_add(a, f):
    site = (HERE / "site.caddy.tmpl").read_text(encoding="utf-8").replace("{HOST}", f["host"])
    ssh(a, f"mkdir -p {PLIEGO}/caddy/sites && cat > {PLIEGO}/caddy/sites/sealfall.caddy", site.encode())
    if not f["has_import"]:
        ssh(a, f"cp {PLIEGO}/caddy/Caddyfile {PLIEGO}/caddy/Caddyfile.before_sealfall && printf '\\n{IMPORT}\\n' >> {PLIEGO}/caddy/Caddyfile")
    try:
        ssh(a, VALIDATE)
        ssh(a, RELOAD)
        for name, url in (("GPUShare", f"https://{f['site'] or f['host'].split('.', 1)[1]}"), ("Pliego", f"https://{f['pliego']}/api/info")):
            if status_of(url, tries=6) != 200:
                raise SystemExit(f"{name} does not answer at {url} after the change")
    except SystemExit:
        undo_caddy(a, f)
        raise


def deploy(a, job):
    step(job, 0, "reading the server")
    f = server_facts(a)
    step(job, 1, "sending the Sealfall server")
    ssh(a, f"mkdir -p {APP}/data {APP}/server && cd {APP} && tar -xf - && chown -R 1000:1000 data", bundle(f))
    step(job, 2, "starting it")
    ssh(a, f"cd {APP} && docker compose up -d --force-recreate")
    probe = ("docker compose exec -T sealfall python -c \"import urllib.request as u;"
             "print(u.urlopen('http://127.0.0.1:8796/api/health').status)\"")
    for _ in range(10):
        if ssh(a, f"cd {APP} && {probe}", check=False).endswith("200"):
            break
        time.sleep(2)
    else:
        raise SystemExit("the Sealfall server did not start\n" + ssh(a, f"cd {APP} && docker compose logs --tail 20", check=False))
    step(job, 3, "adding its address to Caddy")
    caddy_add(a, f)
    step(job, 4, "waiting for HTTPS")
    if status_of(f"https://{f['host']}/api/health", tries=36) != 200:
        raise SystemExit(f"https://{f['host']} does not answer yet\n" + ssh(a, f"cd {GPU} && docker compose logs --tail 20 caddy", check=False))
    print(f"Online: https://{f['host']}")
    if job:
        job.step(5, phase="done")


def update(a, job):
    step(job, 0, "reading the server")
    f = server_facts(a)
    if ssh(a, f"test -f {APP}/server/sealfall_server.py && test -f {PLIEGO}/caddy/sites/sealfall.caddy && echo yes", check=False) != "yes":
        raise SystemExit("Sealfall is not installed on the server yet; run deploy.py without --update first")
    step(job, 1, "sending the new program")
    ssh(a, f"cd {APP}/server && cp sealfall_server.py sealfall_server.py.before && cat > sealfall_server.py.new && mv sealfall_server.py.new sealfall_server.py",
        (HERE.parent / "sealfall_server.py").read_bytes())
    step(job, 2, "restarting the Sealfall container")
    ssh(a, f"cd {APP} && docker compose up -d --force-recreate")
    step(job, 3, "checking that it answers")
    if status_of(f"https://{f['host']}/api/health", tries=12) != 200:
        ssh(a, f"cd {APP}/server && cp sealfall_server.py.before sealfall_server.py && cd {APP} && docker compose up -d --force-recreate", check=False)
        raise SystemExit("the new program did not answer; the old one was put back\n" + ssh(a, f"cd {APP} && docker compose logs --tail 20", check=False))
    print(f"Updated: https://{f['host']}")
    if job:
        job.step(4, phase="done")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--ip", default=IP)
    ap.add_argument("--key", type=Path, default=KEY)
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--status", action="store_true")
    ap.add_argument("--remove", action="store_true")
    ap.add_argument("--update", action="store_true")
    a = ap.parse_args()
    if a.check:
        f = server_facts(a)
        print(f"address: https://{f['host']}")
        print(f"Docker network: {f['net']}; python:3.12-alpine already there: {f['image']}; free memory: {f['free_mb']} MB")
        print(f"import line already in the Caddy setup: {f['has_import']}")
        return
    if a.status:
        f = server_facts(a)
        print(ssh(a, f"cd {APP} && docker compose ps --format '{{{{.Service}}}}: {{{{.Status}}}}'", check=False))
        print(f"https://{f['host']}/api/health ->", status_of(f"https://{f['host']}/api/health"))
        return
    if a.remove:
        f = server_facts(a)
        ssh(a, f"rm -f {PLIEGO}/caddy/sites/sealfall.caddy", check=False)
        ssh(a, RELOAD, check=False)
        ssh(a, f"cd {APP} && docker compose down", check=False)
        print(f"Sealfall online is off the web. The accounts are still in {APP}/data on the server.")
        return
    if a.update:
        if Job:
            with Job("sealfall_update", total=4, project="Sealfall") as job:
                update(a, job)
        else:
            update(a, None)
        return
    if Job:
        with Job("sealfall_deploy", total=5, project="Sealfall") as job:
            deploy(a, job)
    else:
        deploy(a, None)


if __name__ == "__main__":
    main()
