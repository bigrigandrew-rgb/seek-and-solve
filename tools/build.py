#!/usr/bin/env python3
"""Build a QR-code treasure hunt from a hunt file.

    python tools/build.py hunts/example.yaml --base-url https://example.org/hunt/

Writes two folders under build/<hunt name>/:

    site/   static web pages: upload this folder to base_url
    print/  QR codes, start cards and the answer key: print it, never upload it

Every station page is encrypted with its password, so the site can live on any
static host (GitHub Pages included) without giving the answers away in the source.

Station URLs are stored in <hunt file>.ids.json next to the hunt file and reused
on every build, so QR codes you have printed keep working after you edit the hunt.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import html
import io
import json
import os
import random
import secrets
import shutil
import string
import sys
import textwrap
from pathlib import Path

try:
    import numpy as np
    import segno
    import yaml
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
except ImportError as missing:
    sys.exit(f"Missing a Python package ({missing.name}). Run: pip install -r requirements.txt")

ROOT = Path(__file__).resolve().parent.parent
GAMES_DIR = ROOT / "games"
STATION_DIR = ROOT / "station"
ITERATIONS = 200_000

# Options that only the build uses; they are not passed on to the game.
BUILD_ONLY_OPTIONS = {"photo", "caption"}


class HuntError(Exception):
    pass


# ── Game catalog ───────────────────────────────────────────────────────────────

def load_catalog() -> dict[str, dict]:
    text = (GAMES_DIR / "common" / "catalog.js").read_text(encoding="utf-8")
    games = json.loads(text[text.index("= [") + 2: text.rindex("]") + 1])
    return {game["id"]: game for game in games}


# ── Encryption (matches station/hunt.js) ───────────────────────────────────────

def normalize(password: str) -> str:
    return " ".join(str(password).strip().lower().split())


def encrypt(secret: str, payload: dict) -> dict:
    salt = os.urandom(16)
    iv = os.urandom(12)
    key = hashlib.pbkdf2_hmac("sha256", secret.encode("utf-8"), salt, ITERATIONS, 32)
    data = AESGCM(key).encrypt(iv, json.dumps(payload).encode("utf-8"), None)
    b64 = lambda raw: base64.b64encode(raw).decode("ascii")
    return {"salt": b64(salt), "iv": b64(iv), "data": b64(data), "iterations": ITERATIONS}


# ── Pictures for the image puzzles ─────────────────────────────────────────────

def font(size: int, mono: bool = False) -> ImageFont.FreeTypeFont:
    names = (["DejaVuSansMono-Bold.ttf", "Courier New Bold.ttf", "courbd.ttf", "Menlo.ttc"] if mono
             else ["DejaVuSans-Bold.ttf", "Arial Bold.ttf", "arialbd.ttf", "Helvetica.ttc"])
    for name in names:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


def secret_text(reveal: dict) -> str:
    clue = " ".join(reveal["clue"].split())
    lines = textwrap.wrap(clue, 34)
    password = f'Password: "{reveal["password"]}"' if reveal["password"] else "No password needed for the next one!"
    return "Next clue:\n" + "\n".join(lines) + "\n\n" + password


def colorful_background(width: int, height: int, rng: random.Random) -> Image.Image:
    """A soft, blotchy color field to hide a message in when no photo is given."""
    small = Image.new("RGB", (6, 4))
    small.putdata([tuple(rng.randrange(40, 230) for _ in range(3)) for _ in range(24)])
    image = small.resize((width, height), Image.BICUBIC)
    draw = ImageDraw.Draw(image, "RGBA")
    for _ in range(60):
        r = rng.randrange(20, width // 5)
        x, y = rng.randrange(width), rng.randrange(height)
        draw.ellipse((x - r, y - r, x + r, y + r), fill=tuple(rng.randrange(256) for _ in range(3)) + (40,))
    return image.filter(ImageFilter.GaussianBlur(6))


def jpeg_data_url(image: Image.Image, quality: int = 92) -> str:
    out = io.BytesIO()
    image.save(out, "JPEG", quality=quality)
    return "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode("ascii")


def png_data_url(image: Image.Image) -> str:
    out = io.BytesIO()
    image.save(out, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(out.getvalue()).decode("ascii")


def make_image_diff(text: str, options: dict, base_dir: Path) -> list[Image.Image]:
    """Two copies of a picture with film grain. Inside the letters the second copy has
    different grain, so the pictures look the same, but their difference shows the text."""
    rng = random.Random()
    if options.get("photo"):
        photo = Image.open(base_dir / options["photo"]).convert("RGB")
        photo.thumbnail((1920, 1920))
    else:
        photo = colorful_background(1600, 900, rng)
    width, height = photo.size

    caption = options.get("caption", "The next password is hidden between the two pictures")
    if caption:
        draw = ImageDraw.Draw(photo)
        draw.multiline_text((width * 0.03, height * 0.03), "\n".join(textwrap.wrap(caption, 40)),
                            font=font(max(18, width // 45), mono=True), fill="white",
                            stroke_width=2, stroke_fill="black")

    mask = Image.new("L", photo.size, 0)
    draw = ImageDraw.Draw(mask)
    size = max(18, width // 34)
    draw.multiline_text((width * 0.05, height * 0.3), text, font=font(size, mono=True), fill=255, spacing=size // 3)

    noise = np.random.default_rng()
    sigma = float(options.get("strength", 10))
    base = np.asarray(photo, dtype=np.float32)
    grain_a = noise.normal(0, sigma, (height, width, 1))
    grain_b = noise.normal(0, sigma, (height, width, 1))
    inside = (np.asarray(mask) > 127)[..., None]
    a = np.clip(base + grain_a, 0, 255).astype(np.uint8)
    b = np.clip(base + np.where(inside, grain_b, grain_a), 0, 255).astype(np.uint8)
    return [Image.fromarray(a), Image.fromarray(b)]


def make_hidden_image(text: str, options: dict, base_dir: Path) -> list[Image.Image]:
    """A picture that looks black: faint static, with the text only 3 levels brighter."""
    width = height = 900
    rng = np.random.default_rng()
    noise = (rng.random((height, width)) < 0.12).astype(np.uint8)
    mask = Image.new("L", (width, height), 0)
    draw = ImageDraw.Draw(mask)
    size = 40
    draw.multiline_text((width / 2, height / 2), text, font=font(size), fill=255, anchor="mm",
                        align="center", spacing=12)
    m = np.asarray(mask, dtype=np.float32) / 255.0
    level = np.maximum(noise, np.round(m * 3)).astype(np.uint8)
    return [Image.fromarray(np.stack([level] * 3, axis=-1))]


IMAGE_MAKERS = {"image-diff": make_image_diff, "hidden-image": make_hidden_image}


def write_demo_assets() -> None:
    """Regenerate the pictures the image games use in free play."""
    demo = {"clue": "This is only a demo. In a real hunt, this says where to look next.", "password": "example"}
    a, b = make_image_diff(secret_text(demo), {}, ROOT)
    a.save(GAMES_DIR / "image-diff" / "demo-a.jpg", quality=92)
    b.save(GAMES_DIR / "image-diff" / "demo-b.jpg", quality=92)
    make_hidden_image(secret_text(demo), {}, ROOT)[0].save(GAMES_DIR / "hidden-image" / "demo.png", optimize=True)
    print("Wrote demo pictures for image-diff and hidden-image.")


# ── Reading the hunt file ──────────────────────────────────────────────────────

def load_hunt(path: Path, catalog: dict) -> dict:
    hunt = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    stations = hunt.get("stations") or []
    if not stations:
        raise HuntError("The hunt has no stations.")
    hunt.setdefault("title", "Treasure Hunt")
    hunt.setdefault("loop", False)
    hunt.setdefault("arcade", False)
    hunt["finale"] = hunt.get("finale") or {}

    seen_names, seen_passwords = set(), {}
    for number, station in enumerate(stations, 1):
        where = f"Station {number}"
        station.setdefault("name", f"station-{number}")
        if station["name"] in seen_names:
            raise HuntError(f"{where}: the name {station['name']!r} is used twice.")
        seen_names.add(station["name"])
        game = catalog.get(station.get("game"))
        if not game:
            hunt_games = ", ".join(g for g, info in catalog.items() if info["hunt"])
            raise HuntError(f"{where}: unknown game {station.get('game')!r}. Choose one of: {hunt_games}")
        if not game["hunt"]:
            raise HuntError(f"{where}: {game['title']} can't be a hunt station.")
        for field in ("password", "clue"):
            if not str(station.get(field) or "").strip():
                raise HuntError(f"{where} ({station['name']}): needs a {field}.")
        key = normalize(station["password"])
        if key in seen_passwords:
            raise HuntError(f"{where}: password {station['password']!r} is also used by station {seen_passwords[key]}. "
                            "Every station needs its own password, because the final page asks for all of them.")
        seen_passwords[key] = number
        station["options"] = station.get("options") or {}
    return hunt


def load_ids(path: Path, hunt: dict) -> dict:
    ids = json.loads(path.read_text()) if path.exists() else {}
    ids.setdefault("stations", {})
    alphabet = string.ascii_lowercase + string.digits
    new_id = lambda: "".join(secrets.choice(alphabet) for _ in range(10))
    for station in hunt["stations"]:
        ids["stations"].setdefault(station["name"], new_id())
    ids.setdefault("finale", new_id())
    path.write_text(json.dumps(ids, indent=2) + "\n")
    return ids


def next_reveal(hunt: dict, index: int) -> dict:
    stations = hunt["stations"]
    if index + 1 < len(stations) or hunt["loop"]:
        nxt = stations[(index + 1) % len(stations)]
        return {"clue": nxt["clue"].strip(), "password": str(nxt["password"]).strip()}
    clue = hunt["finale"].get("clue") or "You've finished every station! Ask your guide for the final page."
    return {"clue": clue.strip(), "password": None}


# ── Writing the site ───────────────────────────────────────────────────────────

def fill(template: str, **values: str) -> str:
    for key, value in values.items():
        template = template.replace("{{" + key + "}}", value)
    return template


def script_json(value: dict) -> str:
    return json.dumps(value).replace("</", "<\\/")


def build(hunt_path: Path, out_root: Path, base_url: str | None) -> Path:
    catalog = load_catalog()
    hunt = load_hunt(hunt_path, catalog)
    base_url = base_url or hunt.get("base_url")
    if not base_url:
        raise HuntError("No base_url. Add `base_url:` to the hunt file or pass --base-url "
                        "(the web address where you will upload the site folder).")
    base_url = base_url.rstrip("/") + "/"
    ids = load_ids(hunt_path.with_name(hunt_path.stem + ".ids.json"), hunt)

    out = out_root / hunt_path.stem
    site, printed = out / "site", out / "print"
    for folder in (site, printed):
        if folder.exists():
            shutil.rmtree(folder)
        folder.mkdir(parents=True)

    # Shared files and the games this hunt uses.
    (site / "assets").mkdir()
    for name in ("hunt.js", "hunt.css"):
        shutil.copy(STATION_DIR / name, site / "assets" / name)
    used = sorted({s["game"] for s in hunt["stations"]})
    copy_games = list(catalog) if hunt["arcade"] else used
    for game in ["common", *copy_games]:
        shutil.copytree(GAMES_DIR / game, site / "games" / game,
                        ignore=shutil.ignore_patterns("CLAUDE.md", ".git*"))
    blank = (STATION_DIR / "blank.html").read_text(encoding="utf-8")
    if hunt["arcade"]:
        shutil.copy(GAMES_DIR / "index.html", site / "games" / "index.html")
        (site / "index.html").write_text(
            '<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=games/">'
            '<a href="games/">Puzzle Arcade</a>\n', encoding="utf-8")
    else:
        (site / "games" / "index.html").write_text(blank, encoding="utf-8")
        (site / "index.html").write_text(blank, encoding="utf-8")

    station_template = (STATION_DIR / "station.html").read_text(encoding="utf-8")
    title = html.escape(hunt["title"])
    cards = []
    for index, station in enumerate(hunt["stations"]):
        game = catalog[station["game"]]
        reveal = next_reveal(hunt, index)
        options = {k: v for k, v in station["options"].items() if k not in BUILD_ONLY_OPTIONS}
        payload = {
            "title": f"{hunt['title']}: {game['title']}",
            "game": f"games/{game['id']}/index.html",
            "options": options,
        }
        if game["reveal"] == "overlay":
            payload["reveal"] = reveal
        elif game["reveal"] == "secret":
            payload["secret"] = reveal
        elif game["reveal"] == "image":
            pictures = IMAGE_MAKERS[game["id"]](secret_text(reveal), station["options"], hunt_path.parent)
            urls = [png_data_url(p) if game["id"] == "hidden-image" else jpeg_data_url(p) for p in pictures]
            payload["secret"] = {"images": urls}
        data = {"kind": "station", **encrypt(normalize(station["password"]), payload)}
        page_id = ids["stations"][station["name"]]
        (site / f"{page_id}.html").write_text(
            fill(station_template, TITLE=title, STATION=script_json(data)), encoding="utf-8")
        cards.append({"number": index + 1, "station": station, "game": game,
                      "url": f"{base_url}{page_id}.html", "reveal": reveal})

    finale = hunt["finale"]
    secret = "\n".join(sorted(normalize(s["password"]) for s in hunt["stations"]))
    games_list = [{"title": catalog[g]["title"], "url": f"games/{g}/index.html"} for g in used]
    payload = {
        "title": finale.get("title", "You win! Congratulations!"),
        "message": finale.get("message", "You worked together, step by step, and cracked every clue. "
                                         "Great job, great fun. Let's do it again!").strip(),
        "games": games_list if finale.get("show_games", True) else [],
    }
    data = {"kind": "finale", "count": len(hunt["stations"]), **encrypt(secret, payload)}
    finale_url = f"{base_url}{ids['finale']}.html"
    (site / f"{ids['finale']}.html").write_text(
        fill((STATION_DIR / "finale.html").read_text(encoding="utf-8"),
             TITLE=title, STATION=script_json(data)), encoding="utf-8")

    (printed / "index.html").write_text(print_sheet(hunt, cards, finale_url), encoding="utf-8")
    return out


# ── The printable sheet ────────────────────────────────────────────────────────

def qr_svg(url: str) -> str:
    return segno.make(url, error="m").svg_inline(border=2, omitsize=True)


def text_html(value: str) -> str:
    return html.escape(value.strip()).replace("\n", "<br>")


def print_sheet(hunt: dict, cards: list[dict], finale_url: str) -> str:
    e = html.escape
    stations_html, answers_html, starts_html = [], [], []
    starts = cards if hunt["loop"] else cards[:1]
    for card in cards:
        s = card["station"]
        stations_html.append(f"""
      <section class="qr-card">
        <div class="qr">{qr_svg(card["url"])}</div>
        <div>
          <h2>Station {card["number"]}</h2>
          <p class="game">{e(card["game"]["emoji"])} {e(card["game"]["title"])}</p>
          <p class="url">{e(card["url"])}</p>
        </div>
      </section>""")
        password = e(card["reveal"]["password"]) if card["reveal"]["password"] else "<em>(final page)</em>"
        answers_html.append(f"""
        <tr><td>{card["number"]}</td><td>{e(s["name"])}<br><small>{e(card["game"]["title"])}</small></td>
          <td>{text_html(s.get("hidden_at") or "")}</td><td><code>{e(str(s["password"]))}</code></td>
          <td>{text_html(card["reveal"]["clue"])}<br>Next password: <code>{password}</code></td></tr>""")
    for card in starts:
        s = card["station"]
        starts_html.append(f"""
      <section class="start-card">
        <h3>{e(hunt["title"])}</h3>
        <p class="clue">{text_html(s["clue"])}</p>
        <p>Password: <code>{e(str(s["password"]))}</code></p>
      </section>""")

    mode = "loop: every station leads to the next, and the last leads back to the first" if hunt["loop"] \
        else "line: station 1 to the end, then the final page"
    finale_hidden = text_html(hunt["finale"].get("hidden_at") or "")
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Print sheet: {e(hunt["title"])}</title>
<style>
  body {{ font: 14px/1.4 system-ui, sans-serif; color: #111; margin: 24px; }}
  h1 {{ margin: 0 0 4px; }}
  .note {{ background: #fff3c4; border: 1px solid #e0a800; padding: 8px 12px; border-radius: 6px; }}
  .qr-card {{ display: flex; gap: 20px; align-items: center; border: 2px dashed #999; padding: 16px;
             margin: 14px 0; break-inside: avoid; }}
  .qr svg {{ width: 230px; height: 230px; display: block; }}
  .qr-card h2 {{ margin: 0; font-size: 28px; }}
  .game {{ font-size: 18px; margin: 4px 0; }}
  .url {{ font-size: 11px; color: #555; word-break: break-all; }}
  .starts {{ display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }}
  .start-card {{ border: 2px dashed #999; padding: 14px; break-inside: avoid; }}
  .start-card h3 {{ margin: 0 0 6px; }}
  .clue {{ font-size: 16px; }}
  table {{ border-collapse: collapse; width: 100%; }}
  td, th {{ border: 1px solid #bbb; padding: 6px 8px; vertical-align: top; text-align: left; }}
  code {{ font-size: 1.05em; background: #f2f2f2; padding: 1px 4px; }}
  .page {{ break-before: page; }}
  @media print {{ .note {{ display: none; }} body {{ margin: 0; }} }}
</style>
</head>
<body>
  <h1>{e(hunt["title"])}: print sheet</h1>
  <p class="note">This page contains every answer. Print it, but don't upload it with the site.</p>

  <h2>1. QR codes</h2>
  <p>Cut these out and hide each one where the table in part 3 says.</p>
  {"".join(stations_html)}
  <section class="qr-card">
    <div class="qr">{qr_svg(finale_url)}</div>
    <div><h2>Final page</h2><p class="game">🏆 Enter all {len(cards)} passwords</p>
    <p class="url">{e(finale_url)}</p></div>
  </section>

  <h2 class="page">2. Start cards</h2>
  <p>Hand one to each team. This hunt is a {mode}.</p>
  <div class="starts">{"".join(starts_html)}</div>

  <h2 class="page">3. Answer key</h2>
  <table>
    <tr><th>#</th><th>Station</th><th>Hide the QR code</th><th>Unlock password</th><th>Winning shows</th></tr>
    {"".join(answers_html)}
    <tr><td>🏆</td><td>Final page</td><td>{finale_hidden}</td><td colspan="2">All {len(cards)} passwords, any order</td></tr>
  </table>
</body>
</html>
"""


# ── Command line ───────────────────────────────────────────────────────────────

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("hunt", nargs="?", type=Path, help="the hunt file (YAML)")
    parser.add_argument("--base-url", help="web address the site folder will be uploaded to (overrides the hunt file)")
    parser.add_argument("--out", type=Path, default=ROOT / "build", help="output folder (default: build/)")
    parser.add_argument("--demo-assets", action="store_true", help="regenerate the free-play demo pictures")
    args = parser.parse_args()

    if args.demo_assets:
        write_demo_assets()
        if not args.hunt:
            return
    if not args.hunt:
        parser.error("give a hunt file, e.g. hunts/example.yaml")
    try:
        out = build(args.hunt, args.out, args.base_url)
    except HuntError as problem:
        sys.exit(f"Problem with {args.hunt}: {problem}")
    print(f"Built {out}")
    print(f"  Upload:  {out / 'site'}")
    print(f"  Print:   {out / 'print' / 'index.html'}")


if __name__ == "__main__":
    main()
