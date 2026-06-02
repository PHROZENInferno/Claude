#!/usr/bin/env python3
"""
Apply asset rename mapping to ALL source files in the project.

Reads /app/project_analysis/extracted/docs/asset_mapping.json and replaces
every occurrence of an old asset path with the new one across:
- *.js, *.json, *.html, *.css, *.php, *.md, *.svg, *.htaccess, *.webmanifest
- Service worker
- Loader manifest
- Excludes /docs/, /tools/, /admin_tools/sprite-editor/assets/ (compiled
  build output bundles, do not modify)

Sorted longest-key-first to avoid prefix collisions (e.g. "bens1" vs "bens10").
"""
import json
import os
import re
from pathlib import Path

ROOT = Path("/app/project_analysis/extracted")
MAP_FILE = ROOT / "docs" / "asset_mapping.json"

CODE_EXTS = {".js", ".json", ".html", ".css", ".php", ".md", ".svg",
             ".htaccess", ".webmanifest", ".txt"}
EXCLUDE_DIRS = {
    ROOT / "docs",
    ROOT / "tools",
    ROOT / "admin_tools" / "sprite-editor" / "assets",
    ROOT / "node_modules",
    ROOT / ".git",
}


def should_process(path: Path) -> bool:
    for excl in EXCLUDE_DIRS:
        try:
            path.relative_to(excl)
            return False
        except ValueError:
            continue
    if path.suffix.lower() in CODE_EXTS:
        return True
    if path.name in ("manifest.json", "manifest.webmanifest", "service-worker.js",
                     "PROJECT_FILE_INVENTORY.md", ".htaccess"):
        return True
    return False


def main():
    mapping = json.loads(MAP_FILE.read_text())
    # Sort longest first so prefixes like bens1.png don't match before bens10.png.
    keys_sorted = sorted(mapping.keys(), key=lambda s: (-len(s), s))

    # Also build a second mapping that strips the "assets/" prefix, since some
    # PHP/JS code references e.g. "img/items/bud-item.png" without "assets/".
    second_map = {}
    for old, new in mapping.items():
        if old.startswith("assets/") and new.startswith("assets/"):
            stripped_old = old[len("assets/"):]
            stripped_new = new[len("assets/"):]
            if stripped_old != stripped_new:
                second_map[stripped_old] = stripped_new
    keys_sorted_second = sorted(second_map.keys(), key=lambda s: (-len(s), s))

    files_scanned = 0
    files_changed = 0
    total_replacements = 0
    examples = []

    for path in ROOT.rglob("*"):
        if not path.is_file():
            continue
        if not should_process(path):
            continue
        files_scanned += 1
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        original = text
        count_here = 0

        # Pass 1: full assets/ prefix
        for key in keys_sorted:
            if key in text:
                new = mapping[key]
                n = text.count(key)
                text = text.replace(key, new)
                count_here += n

        # Pass 2: stripped-prefix (only if no assets/ already there for the same key)
        for key in keys_sorted_second:
            if key in text:
                new = second_map[key]
                n = text.count(key)
                text = text.replace(key, new)
                count_here += n

        if text != original:
            path.write_text(text, encoding="utf-8")
            files_changed += 1
            total_replacements += count_here
            if len(examples) < 12:
                examples.append((str(path.relative_to(ROOT)), count_here))

    print(f"Files scanned:      {files_scanned}")
    print(f"Files changed:      {files_changed}")
    print(f"Total replacements: {total_replacements}")
    print("Sample changes:")
    for p, c in examples:
        print(f"  {p}: {c} replacements")


if __name__ == "__main__":
    main()
