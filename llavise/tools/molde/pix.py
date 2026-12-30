# Runs on the desktop PC with ComfyUI's own python:  python pix.py tasks.json
# Starts ComfyUI without a window (only on this machine, no outside services), does the tasks one by one and stops it.
# tasks.json: list of
#   {"do": "edit",  "images": ["fotos/a.png", ...], "prompt": "...", "out": "sale/x", "seed": 1, "mp": 4, "steps": 4}
#   {"do": "model", "views": {"front": "...", "left": "...", "back": "...", "right": "..."}, "out": "sale/x", "seed": 42, "res": 1536, "tris": 700000, "tex": 4096, "cut": false}
#   {"do": "one",   "image": "...", "out": "sale/x", ...}   one picture only (objects)
import json, os, shutil, subprocess, sys, time, urllib.request, urllib.error, uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
SHOP = Path(r"C:\Users\javic\Apps\llavise-taller\pixal")
COMFY = SHOP / "comfy" / "ComfyUI_windows_portable"
PORT = 8192
URL = f"http://127.0.0.1:{PORT}"
NO_WINDOW = 0x08000000


def get(path):
    with urllib.request.urlopen(URL + path, timeout=30) as r:
        return json.loads(r.read())


def post(path, body):
    q = urllib.request.Request(URL + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(q, timeout=60) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raise SystemExit("REFUSED " + e.read().decode()[:3000])


def start():
    try:
        get("/system_stats")
        return None                                  # one is already serving
    except Exception:
        pass
    conf = SHOP / "rutas.yaml"
    conf.write_text("llavise:\n  base_path: " + (SHOP / "modelos").as_posix() + "\n" + "".join(
        f"  {k}: {k}/\n" for k in ("diffusion_models", "vae", "clip_vision", "background_removal", "text_encoders", "geometry_estimation")), encoding="utf-8")
    log = open(SHOP / "comfy.log", "w", encoding="utf-8")
    args = [str(COMFY / "python_embeded" / "python.exe"), "-s", str(COMFY / "ComfyUI" / "main.py"), "--windows-standalone-build", "--disable-auto-launch",
            "--listen", "127.0.0.1", "--port", str(PORT), "--extra-model-paths-config", str(conf), "--disable-api-nodes", "--preview-method", "none", "--disable-pinned-memory", "--fast-disk", "--cache-ram", "7", "7"]
    p = subprocess.Popen(args, stdout=log, stderr=subprocess.STDOUT, creationflags=NO_WINDOW, cwd=COMFY)
    for _ in range(400):
        if p.poll() is not None:
            raise SystemExit("ComfyUI did not start:\n" + (SHOP / "comfy.log").read_text(encoding="utf-8", errors="replace")[-3000:])
        try:
            get("/system_stats")
            return p
        except Exception:
            time.sleep(1)
    p.kill()
    raise SystemExit("ComfyUI did not answer")


class Graph:
    """A list of steps; what is not given takes the value the program itself proposes."""

    def __init__(self, info):
        self.info, self.g = info, {}

    def __call__(self, kind, **given):
        k = str(len(self.g) + 1)
        spec = self.info[kind]["input"]
        inp = {}
        for part in ("required", "optional"):
            for name, d in (spec.get(part) or {}).items():
                if name in given or any(x.startswith(name + ".") for x in given):
                    continue
                kind_, opt = d[0], (d[1] if len(d) > 1 else {})
                if isinstance(kind_, list) and kind_:
                    inp[name] = opt.get("default", kind_[0])
                elif "default" in opt:
                    inp[name] = opt["default"]
        inp.update(given)
        self.g[k] = {"class_type": kind, "inputs": inp}
        return k


def put(path, name=None):
    """A picture goes into ComfyUI's input folder under its own name."""
    name = name or uuid.uuid4().hex[:12] + Path(path).suffix
    shutil.copyfile(path, COMFY / "ComfyUI" / "input" / name)
    return name


def run(G, what):
    t = time.time()
    r = post("/prompt", {"prompt": G.g, "client_id": "llavise"})
    pid = r["prompt_id"]
    if r.get("node_errors"):
        print("node errors", json.dumps(r["node_errors"])[:1500])
    while True:
        h = get("/history/" + pid)
        if pid in h:
            break
        time.sleep(1)
    st = h[pid]["status"]
    if st.get("status_str") != "success":
        for m in st.get("messages", []):
            if m[0] == "execution_error":
                print("FAILED", what, m[1].get("node_type"), m[1].get("exception_message", "")[:1500], "".join(m[1].get("traceback", []))[-1500:])
        return None
    print(f"{what}: {time.time() - t:.0f} s", flush=True)
    return h[pid]["outputs"]


def fetch(outputs, node, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    for v in outputs.get(node, {}).values():
        for f in v if isinstance(v, list) else []:
            if isinstance(f, dict) and "filename" in f:
                shutil.move(COMFY / "ComfyUI" / f.get("type", "output") / f.get("subfolder", "") / f["filename"], dest)
                return True
    print("nothing came out of", node, json.dumps(outputs.get(node))[:300])
    return False


def edit(info, t):
    G = Graph(info)
    model = G("UNETLoader", unet_name="klein4b.safetensors\\flux-2-klein-4b-fp8.safetensors")
    clip = G("CLIPLoader", clip_name="qwen4b.safetensors\\qwen_3_4b_fp4_flux2.safetensors", type="flux2")
    vae = G("VAELoader", vae_name="flux2-vae.safetensors")
    pos = G("CLIPTextEncode", clip=[clip, 0], text=t["prompt"])
    neg = G("ConditioningZeroOut", conditioning=[pos, 0])
    pos, neg, size = [pos, 0], [neg, 0], None
    for i, f in enumerate(t["images"]):
        im = [G("LoadImage", image=put(HERE / f)), 0]
        if i == 0 and t.get("mp"):
            im = [G("ImageScaleToTotalPixels", image=im, upscale_method="lanczos", megapixels=t["mp"]), 0]
        elif i:
            im = [G("ImageScaleToTotalPixels", image=im, upscale_method="lanczos", megapixels=t.get("mp2", 1)), 0]
        size = size or G("GetImageSize", image=im)
        lat = [G("VAEEncode", pixels=im, vae=[vae, 0]), 0]
        base = lat if i == 0 else base
        pos = [G("ReferenceLatent", conditioning=pos, latent=lat), 0]
        neg = [G("ReferenceLatent", conditioning=neg, latent=lat), 0]
    w, h = [size, 0], [size, 1]
    empty = G("EmptyFlux2LatentImage", width=w, height=h, batch_size=1)
    sig = G("Flux2Scheduler", steps=t.get("steps", 4), width=w, height=h)
    first = [empty, 0]
    if t.get("hold"):                                 # start from our own picture, that much noise over it, and not from nothing
        sig, first = G("SplitSigmasDenoise", sigmas=[sig, 0], denoise=t["hold"]), base
    guide = G("CFGGuider", model=[model, 0], positive=pos, negative=neg, cfg=1)
    noise = G("RandomNoise", noise_seed=t.get("seed", 1))
    samp = G("KSamplerSelect", sampler_name="euler")
    s = G("SamplerCustomAdvanced", noise=[noise, 0], guider=[guide, 0], sampler=[samp, 0], sigmas=[sig, 1 if t.get("hold") else 0], latent_image=first)
    out = G("SaveImage", images=[G("VAEDecode", samples=[s, 0], vae=[vae, 0]), 0], filename_prefix="llv")
    o = run(G, "edit " + t["out"])
    return bool(o) and fetch(o, out, HERE / (t["out"] + ".png"))


def model(info, t):
    G, one = Graph(info), t["do"] == "one"
    net = [G("UNETLoader", unet_name="pixal3d_int8_convrot.safetensors" if one else "pixal3d_multiview_int8_convrot.safetensors"), 0]
    vis = [G("CLIPVisionLoader", clip_name="dino_v3_L_naf_fp32.safetensors"), 0]
    sv, tv = [G("VAELoader", vae_name="trellis_2_shape_vae_bf16.safetensors"), 0], [G("VAELoader", vae_name="trellis_2_texture_vae_bf16.safetensors"), 0]
    bg = [G("LoadBackgroundRemovalModel", bg_removal_name="birefnet.safetensors"), 0] if t.get("cut") else None

    def view(f):
        im = G("LoadImage", image=put(HERE / f))
        if bg:
            m = G("RemoveBackground", bg_removal_model=bg, image=[im, 0])
        else:                                        # the picture brings its own silhouette
            m = G("InvertMask", mask=[im, 1])
        return [G("ImageCompositeMasked", destination=[G("EmptyImage", width=t.get("px", 1024), height=t.get("px", 1024), color=0), 0], source=[im, 0], x=0, y=0, resize_source=True, mask=[m, 0]), 0]

    if one:
        c = G("Pixal3DConditioning", clip_vision_model=vis, image=view(t["image"]), **t.get("cam", {}))
    else:
        c = G("Pixal3DMultiViewConditioning", clip_vision_model=vis, fov=20.0, **{k: view(f) for k, f in t["views"].items()})
    P, N, seed = [c, 0], [c, 1], t.get("seed", 42)
    ma = [G("ModelSamplingSD3", model=[G("RescaleCFG", model=[G("CFGOverride", model=net, cfg=1.0, start_percent=0.667, end_percent=1.0), 0], multiplier=0.7), 0], shift=5.0), 0]
    mb = [G("RescaleCFG", model=[G("CFGOverride", model=net, cfg=1.0, start_percent=0.769, end_percent=1.0), 0], multiplier=0.5), 0]
    K = lambda m, p, n, l, s, steps, cfg, sch: [G("KSampler", model=m, positive=p, negative=n, latent_image=l, seed=s, steps=steps, cfg=cfg, sampler_name="euler", scheduler=sch, denoise=1.0), 0]
    a = K(ma, P, N, [G("EmptyTrellis2LatentStructure", batch_size=1), 0], seed + 14, t.get("steps", 12), 7.5, "normal")
    vox = [G("VaeDecodeStructureTrellis2", samples=a, vae=sv, resolution="32"), 0]
    s1 = G("Trellis2ShapeStage", positive=P, negative=N, voxel=vox)
    b = K(mb, [s1, 0], [s1, 1], [s1, 2], seed, 20, 7.5, "normal")
    s2 = G("Trellis2UpsampleStage", positive=[s1, 0], negative=[s1, 1], shape_latent=b, vae=sv, target_resolution=t.get("res", 1536))
    d = K(mb, [s2, 0], [s2, 1], [s2, 2], seed, 12, 7.5, "simple")
    shape = G("VaeDecodeShapeTrellis", samples=d, vae=sv)
    s3 = G("Trellis2TextureStage", positive=[s2, 0], negative=[s2, 1], shape_latent=d)
    e = K(net, [s3, 0], [s3, 1], [s3, 2], seed + 1, 12, 1.0, "normal")
    col = [G("VaeDecodeTextureTrellis", samples=e, vae=tv, shape_subdivides=[shape, 1]), 0]
    fine = [G("RemeshMesh", mesh=[shape, 0], resolution=t.get("remesh", 1280), sign_mode="solid", **{"sign_mode.fill": 20.0, "sign_mode.qef": False}, band=1.0, project_back=t.get("back", 0.0), smooth_iters=t.get("smooth", 5), drop_small_components=0.004), 0]
    low = [G("MeshSmoothNormals", mesh=[G("DecimateMesh", mesh=fine, target_face_count=t.get("tris", 300000), placement_mode="midpoint"), 0]), 0]
    size = t.get("tex", 4096)
    uv = [G("UnwrapMesh", mesh=low, segmenter="pec", resolution=size, padding=2, weld_distance=0.0002), 0]
    bk = G("BakeTextureFromVoxel", mesh=uv, voxel_colors=col, texture_size=size, reference_mesh=[shape, 0])
    nor = G("BakeNormalMapFromMesh", low_poly=uv, high_poly=fine, resolution=size, cage_distance=0.02)
    done = G("MeshSmoothNormals", mesh=[G("ApplyTextureToMesh", mesh=uv, base_color=[bk, 0], metallic=[bk, 1], roughness=[bk, 2], normal_map=[nor, 0]), 0])
    out = G("SaveGLB", mesh=low if t.get("bare") else [done, 0], filename_prefix="llv")            # bare: the shape alone, for relief: no texture, half the time
    o = run(G, "model " + t["out"])
    return bool(o) and fetch(o, out, HERE / (t["out"] + ".glb"))


if __name__ == "__main__":
    P = start()
    if sys.argv[1:] == ["serve"]:
        print("serving", flush=True)
        while P and P.poll() is None:
            time.sleep(5)
        raise SystemExit
    try:
        info = get("/object_info")
        if len(sys.argv) < 2 or sys.argv[1] == "info":
            keep = sys.argv[2].split(",") if len(sys.argv) > 2 else []
            for k in keep:
                print(k, json.dumps(info.get(k, {}).get("input"))[:1800], "->", info.get(k, {}).get("output"))
        else:
            for t in json.loads((HERE / sys.argv[1]).read_text(encoding="utf-8")):
                (edit if t["do"] == "edit" else model)(info, t)
    finally:
        try:
            post("/free", {"unload_models": True, "free_memory": True})
        except Exception:
            pass
        if P:
            P.terminate()
            try:
                P.wait(20)
            except Exception:
                P.kill()
