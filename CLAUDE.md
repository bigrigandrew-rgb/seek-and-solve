# Seek & Solve

Educational browser games for a Christian school's classrooms plus `tools/build.py`, which turns a hunt file (YAML) into a static
treasure-hunt site with encrypted station pages and a printable QR/answer sheet.
See README.md and docs/.

## Ground rules

- **Static only.** No PHP or server code. Everything must run from any static host
  (GitHub Pages included) and on school Chromebooks.
- **Public repo.** Never commit real hunt clues, school names, staff names or building
  details. Real hunts live in `hunts/private/` (git-ignored). `_archive/` holds the original
  2025 hunts locally and is git-ignored. Don't copy from it into tracked files.
- Each game in `games/<id>/` must work on its own (free play) and only talk to hunts through
  `games/common/game.js` (`Hunt.start`, `Hunt.win`, `Hunt.option`). Register games in
  `games/common/catalog.js` (plain JSON inside the array; build.py parses it).
- The encryption in `station/hunt.js` and `tools/build.py` must stay in step (PBKDF2-SHA256 →
  AES-GCM, passwords normalized: trimmed, lowercased, whitespace collapsed).
- `games/joseph-adventure/` has its own CLAUDE.md with design rules for that game.

## Commands

    .venv/bin/pip install -r requirements.txt
    .venv/bin/python tools/build.py hunts/example.yaml          # -> build/example/{site,print}
    .venv/bin/python tools/build.py --demo-assets               # regenerate free-play demo pictures
    python3 -m http.server -d build/example/site                # test locally (crypto needs http://localhost or https)
