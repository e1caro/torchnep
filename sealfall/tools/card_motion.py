"""card_motion.py - makes the short moving version of each Sealfall card image with Kinema.

Each picture in sealfall/art (NAME.jpg) is given to Kinema's video model (Wan 2.2 on this PC's
graphics card) as the first frame of a short clip with very small motion. The clip is then
played forward and backward so it loops without a jump, made smaller, and saved as
sealfall/art/motion/NAME.mp4, with a NAME.webm copy for programs that cannot play MP4 (the PC program).
A clip whose last frame differs too much from the picture (the model
redrew it instead of moving it) is not saved: that card keeps its still picture. The list of finished clips goes to sealfall/art/motion/list.json;
the game reads that list and plays a clip when its card is opened to read.

Pictures that already have a clip are skipped, so the run can be stopped and started again.
Kinema's worker is started anew for each picture (it gathers memory from clip to clip). One picture
takes about 3 minutes. Progress shows as one bar in Command Room.

usage:
    python card_motion.py                       all pictures without a clip yet
    python card_motion.py --only ch_vael,c_drake    only these pictures
    python card_motion.py --redo --only c_drake     make a clip again
    python card_motion.py --list                only rewrite list.json from the clips on disk
    python card_motion.py --fill                only make the .webm copies that are missing (no graphics card needed)
    python card_motion.py --help

options:
    --kinema FOLDER   where Kinema is (default C:\\Users\\javic\\Kinema)
    --raw FOLDER      where the full-size clips are kept (default KINEMA\\sealfall_cards)
    --frames N        frames made by the model (default 33, 1.4 seconds)
    --steps N         model steps (default 20)
    --width N         width of the saved clip in pixels (default 360; height follows 5:7)
    --pc-width N      width of the .webm copy, the one the PC program plays (default 480, the size the model makes)
    --crf N           compression of the saved clip, higher is smaller (default 30)
    --drift X         largest allowed change between first and last frame, 0 to 100 (default 6)
"""
import argparse
import json
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ART = HERE.parent / "art"
OUT = ART / "motion"
PROMPT = ("A cinemagraph of this illustration, almost a still image. Only tiny motion: hair, fur, feathers and cloth stir "
          "slightly in a light breeze, flames, smoke and water flicker gently, the chest rises with slow breathing. "
          "The face, the eyes, the colours, the lighting and the drawing style stay exactly the same. "
          "The camera is locked and does not move.")
NEGATIVE = ("camera movement, zoom, pan, scene cut, new objects, new characters, text, letters, morphing, melting, fast motion, "
            "changing face, changing eye colour, flash, glare, lens flare, new glow, colour shift, green tint, talking, "
            "distorted face, extra limbs, blur, photo, 3d render")

sys.path.insert(0, r"C:\Users\javic\ClaudeHub")
try:
    from jobtrack import Job
except ImportError:
    Job = None


def write_list():
    names = sorted(p.stem for p in OUT.glob("*.mp4") if p.stat().st_size > 2000)
    (OUT / "list.json").write_text(json.dumps(names, separators=(",", ":")), encoding="utf-8")
    return names


def shrink(ffmpeg, raw, out, width, crf, pc_width):
    height = round(width * 7 / 5 / 2) * 2
    graph = (f"[0:v]scale={width}:{height}:flags=lanczos,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]")
    tmp = out.with_suffix(".tmp.mp4")
    r = subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", str(raw), "-filter_complex", graph, "-map", "[v]", "-an",
                        "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                        str(tmp)], capture_output=True, text=True)
    if r.returncode:
        tmp.unlink(missing_ok=True)
        raise RuntimeError(r.stderr.strip()[-300:])
    tmp.replace(out)
    webm(ffmpeg, raw, out.with_suffix(".webm"), pc_width)


def webm(ffmpeg, raw, out, width):
    height = round(width * 7 / 5 / 2) * 2
    graph = (f"[0:v]scale={width}:{height}:flags=lanczos,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]")
    tmp = out.with_suffix(".tmp.webm")
    r = subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", str(raw), "-filter_complex", graph, "-map", "[v]", "-an",
                        "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1", "-pix_fmt", "yuv420p", str(tmp)],
                       capture_output=True, text=True)
    if r.returncode:
        tmp.unlink(missing_ok=True)
        raise RuntimeError(r.stderr.strip()[-300:])
    tmp.replace(out)


def make(py, kinema, ask, say):
    worker = subprocess.Popen([str(py), str(kinema / "kinema" / "worker.py"), str(kinema / "models")], stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, encoding="utf-8", errors="replace", cwd=str(kinema))
    answer = ""
    try:
        worker.stdin.write(json.dumps(ask) + "\n")
        worker.stdin.close()
        for line in worker.stdout:
            line = line.strip()
            if line.startswith("@"):
                say(line.split(" ", 1)[-1][:40])
            if line == "DONE" or line.startswith("FAIL"):
                answer = line
                break
        worker.wait(timeout=120)
    except Exception:
        worker.kill()
    return answer or "FAIL the Kinema worker stopped"


def drift(ffmpeg, raw, frames):
    r = subprocess.run([ffmpeg, "-loglevel", "error", "-i", str(raw), "-vf", f"select='eq(n,0)+eq(n,{frames - 1})',scale=60:84",
                        "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True)
    size = 60 * 84 * 3
    if r.returncode or len(r.stdout) < 2 * size:
        return 100.0
    a, b = r.stdout[:size], r.stdout[size:2 * size]
    return sum(abs(x - y) for x, y in zip(a, b)) / size / 255 * 100


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", default="")
    ap.add_argument("--redo", action="store_true")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--fill", action="store_true")
    ap.add_argument("--kinema", type=Path, default=Path(r"C:\Users\javic\Kinema"))
    ap.add_argument("--raw", type=Path)
    ap.add_argument("--frames", type=int, default=33)
    ap.add_argument("--steps", type=int, default=20)
    ap.add_argument("--width", type=int, default=360)
    ap.add_argument("--pc-width", type=int, default=480)
    ap.add_argument("--crf", type=int, default=30)
    ap.add_argument("--drift", type=float, default=6.0)
    a = ap.parse_args()
    OUT.mkdir(exist_ok=True)
    if a.list:
        print(f"{len(write_list())} clips listed")
        return
    raw_dir = a.raw or a.kinema / "sealfall_cards"
    raw_dir.mkdir(parents=True, exist_ok=True)
    py = a.kinema / "venv" / "Scripts" / "python.exe"
    ffmpeg = subprocess.run([str(py), "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                            capture_output=True, text=True).stdout.strip()
    if a.fill:
        made = 0
        for clip in sorted(OUT.glob("*.mp4")):
            raw = raw_dir / clip.name
            if raw.exists() and not clip.with_suffix(".webm").exists():
                webm(ffmpeg, raw, clip.with_suffix(".webm"), a.pc_width)
                made += 1
        print(f"{made} .webm copies made")
        return
    only = [n.strip() for n in a.only.split(",") if n.strip()]
    todo = [p for p in sorted(ART.glob("*.jpg")) if (not only or p.stem in only) and (a.redo or not (OUT / f"{p.stem}.mp4").exists())]
    if not todo:
        print(f"nothing to do; {len(write_list())} clips listed")
        return
    job = Job("sealfall-card-motion", len(todo), project="Sealfall", phase="starting") if Job else None
    failed = skipped = 0
    try:
        for n, pic in enumerate(todo):
            t0 = time.time()
            raw = raw_dir / f"{pic.stem}.mp4"
            if a.redo or not raw.exists():
                ask = {"prompt": PROMPT, "negative": NEGATIVE, "w": 480, "h": 672, "frames": a.frames, "fps": 24, "steps": a.steps,
                       "seed": 1, "guidance": 5.0, "image": str(pic), "out": str(raw)}
                answer = make(py, a.kinema, ask, lambda text: job and job.step(n, phase=f"{pic.stem}: {text}"))
                if answer != "DONE":
                    answer = make(py, a.kinema, ask, lambda text: job and job.step(n, phase=f"{pic.stem} again: {text}"))
                if answer != "DONE":
                    failed += 1
                    print(f"{pic.stem}: {answer}", flush=True)
                    continue
            change = drift(ffmpeg, raw, a.frames)
            if change > a.drift:
                skipped += 1
                (OUT / f"{pic.stem}.mp4").unlink(missing_ok=True)
                (OUT / f"{pic.stem}.webm").unlink(missing_ok=True)
                write_list()
                print(f"{n + 1}/{len(todo)} {pic.stem}: not used, the picture changed too much ({change:.1f})", flush=True)
                if job:
                    job.step(n + 1, phase=pic.stem, metric="not used")
                continue
            try:
                shrink(ffmpeg, raw, OUT / f"{pic.stem}.mp4", a.width, a.crf, a.pc_width)
            except RuntimeError as e:
                failed += 1
                print(f"{pic.stem}: could not save the clip: {e}", flush=True)
                continue
            write_list()
            size = (OUT / f"{pic.stem}.mp4").stat().st_size // 1024
            print(f"{n + 1}/{len(todo)} {pic.stem}: {size} KB, change {change:.1f}, {time.time() - t0:.0f} s", flush=True)
            if job:
                job.step(n + 1, phase=pic.stem, metric=f"{size} KB")
    finally:
        if job:
            job.done(failed=failed > 0)
    print(f"{len(write_list())} clips listed, {skipped} not used, {failed} failed")


if __name__ == "__main__":
    main()
