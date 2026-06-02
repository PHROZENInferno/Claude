#!/usr/bin/env python3
"""
Generate asset rename mapping for BCBSDC 1.9.8 r27.

Reads /tmp/asset_list_all.txt and produces:
- /app/project_analysis/extracted/docs/asset_mapping.json (old -> new)
- /app/project_analysis/extracted/docs/asset_mapping.csv
- /app/project_analysis/extracted/tools/rename_assets.sh (POSIX batch script)
- /app/project_analysis/extracted/tools/rename_assets.ps1 (Windows PowerShell)

Naming convention: {kategorie}_{funktion}-{variant}[_{index}].{ext}
Folder structure remains unchanged (user requirement 2a).
"""
import json
import re
from pathlib import Path

SRC = Path("/tmp/asset_list_all.txt")
OUT_DIR = Path("/app/project_analysis/extracted/docs")
TOOLS_DIR = Path("/app/project_analysis/extracted/tools")
OUT_DIR.mkdir(parents=True, exist_ok=True)
TOOLS_DIR.mkdir(parents=True, exist_ok=True)


def pad(n, width=2):
    return str(int(n)).zfill(width)


def rename(path):
    """Return new asset path or None if unchanged."""
    m = re.match(r"^assets/(.+)$", path)
    if not m:
        return None
    rest = m.group(1)
    parts = rest.rsplit("/", 1)
    folder = parts[0] if len(parts) > 1 else ""
    fname = parts[-1]
    stem, _, ext = fname.rpartition(".")
    if not ext:
        return None
    ext = ext.lower()
    new_stem = None

    # POD: pod0..pod15, pod-default
    if folder == "img/pod":
        if stem == "pod-default":
            new_stem = "pod_skin-default"
        else:
            m = re.match(r"^pod(\d+)$", stem)
            if m:
                new_stem = f"pod_skin-{pad(m.group(1))}"

    # DRONE: {type}drone{action}[N]
    elif folder == "img/drone":
        # apedrone* = anti-pest
        type_map = {"ape": "anti-pest", "atk": "atk", "def": "def", "mag": "magnet"}
        m = re.match(r"^(ape|atk|def|mag)drone(idle|atk|ex)(\d*)$", stem)
        if m:
            t = type_map[m.group(1)]
            act = m.group(2)
            idx = m.group(3)
            if idx:
                new_stem = f"drone_{t}-{act}_{pad(idx)}"
            else:
                new_stem = f"drone_{t}-{act}"

    # ENEMY: E{N}_{K} or e{N}_{K} (case-insensitive), enemy{N}, *-enemy
    elif folder == "img/enemy":
        m = re.match(r"^[Ee](\d+)_(\d+)$", stem)
        if m:
            new_stem = f"enemy_E{pad(m.group(1))}-frame_{pad(m.group(2))}"
        else:
            m = re.match(r"^enemy(\d+)$", stem)
            if m:
                new_stem = f"enemy_legacy_{pad(m.group(1))}"
            else:
                m = re.match(r"^(.+)-enemy$", stem)
                if m:
                    # fly-enemy, grief-enemy, aphidblob-enemy, etc.
                    new_stem = f"enemy_{m.group(1)}"

    # ENDBOSS
    elif folder == "img/endboss":
        # bugbuddy_atk1, bugbuddy_atk12, bugbuddy_atk123, bugbuddy_dmg, bugbuddy_idle, bugbuddyidle1..3
        m = re.match(r"^bugbuddy_?(atk|dmg|idle)(\d+)?$", stem)
        if m:
            act = m.group(1)
            idx = m.group(2)
            if idx:
                new_stem = f"boss_bugbuddy-{act}_{pad(idx)}"
            else:
                new_stem = f"boss_bugbuddy-{act}"
        else:
            # mecha[act]N: mechashot3, mechaidle2, mechadmg4, mechadead1
            m = re.match(r"^mecha(shot|idle|dmg|dead)(\d+)$", stem)
            if m:
                new_stem = f"boss_mecha-{m.group(1)}_{pad(m.group(2))}"

    # BADGES: badge_001
    elif folder == "img/badges":
        m = re.match(r"^badge_?(\d+)$", stem)
        if m:
            new_stem = f"badge_{pad(m.group(1), 3)}"

    # HUD
    elif folder == "img/hud":
        hud_map = {
            "buds_panel": "hud_panel-buds",
            "combo_bar": "hud_bar-combo",
            "drones_level_bar": "hud_bar-drones-level",
            "frame_bottom": "hud_frame-bottom",
            "frame_left": "hud_frame-left",
            "frame_right": "hud_frame-right",
            "hud_top_full": "hud_top-full",
            "hud_top_only": "hud_top-only",
            "killed_panel": "hud_panel-killed",
            "leben_schild_panel": "hud_panel-life-shield",
            "left_cannon": "hud_cannon-left",
            "level_panel": "hud_panel-level",
            "right_cannon": "hud_cannon-right",
            "special_panel": "hud_panel-special",
            "top_hud_only": "hud_top-only-alt",  # was a dupe of hud_top_only
            "waffe_panel": "hud_panel-weapon",
            "zeit_panel": "hud_panel-time",
        }
        if stem in hud_map:
            new_stem = hud_map[stem]

    # ITEMS: *-item
    elif folder == "img/items":
        m = re.match(r"^(.+)-item$", stem)
        if m:
            base = m.group(1)
            # Pickup vs Drop classification
            pickup_class = {"medkit", "weapons", "seedcache", "terpshard",
                            "shield", "vacmag", "epiclean", "pestcontrol",
                            "laser", "drone", "nero", "combospark"}
            drop_class = {"bud", "blackbud", "crystalbud", "drybud", "glitch",
                          "goldenbud", "infectedbud", "moldbud", "primebud"}
            if base in pickup_class:
                new_stem = f"item_pickup-{base}"
            elif base in drop_class:
                new_stem = f"item_drop-{base}"
            else:
                new_stem = f"item_misc-{base}"

    # PROJECTILE: {kind}{N}
    elif folder == "img/projectile":
        m = re.match(r"^(bens|flame)(\d+)$", stem)
        if m:
            new_stem = f"projectile_{m.group(1)}_{pad(m.group(2))}"

    # ADS
    elif folder == "img/ads":
        m = re.match(r"^ad(\d+)$", stem)
        if m:
            new_stem = f"ad_{pad(m.group(1))}"

    # CONTENT
    elif folder == "img/content":
        content_map = {
            "exit": "content_exit",
            "loadout16x9": "content_loadout-horizontal",
            "loadout9x16": "content_loadout-vertical",
        }
        if stem in content_map:
            new_stem = content_map[stem]

    # BACKGND
    elif folder == "img/backgnd":
        bg_map = {
            "fallback": "bg_fallback",
            "game-overlay": "bg_game-overlay",
            "intro-bg": "bg_intro",
            "menu-bg": "bg_menu",
            "modes-bg": "bg_modes",
            "scores-bg": "bg_scores",
            "settings-bg": "bg_settings",
            "shop-bg": "bg_shop",
            "tutorial-bg": "bg_tutorial",
            "campaign": "bg_campaign",
        }
        if stem in bg_map:
            new_stem = bg_map[stem]
        else:
            m = re.match(r"^arcadeparallax(\d+)$", stem)
            if m:
                new_stem = f"bg_arcade-parallax_{pad(m.group(1))}"
            else:
                m = re.match(r"^parallax(\d+)(_9x16)?$", stem)
                if m:
                    suffix = "-vertical" if m.group(2) else ""
                    new_stem = f"bg_parallax_{pad(m.group(1))}{suffix}"
                else:
                    m = re.match(r"^(chapter|campaign)(\d+)$", stem)
                    if m:
                        new_stem = f"bg_{m.group(1)}_{pad(m.group(2))}"

    # MINIGAME
    elif folder == "img/minigame":
        mg_map = {
            "backbutton": "minigame_button-back",
            "lockedbutton": "minigame_button-locked",
            "startbutton": "minigame_button-start",
            "dailyspin": "minigame_daily-spin",
            "terpmatchcard": "minigame_terpmatch-card",
            "terpmatchfullskin16x9": "minigame_terpmatch-full-horizontal",
            "terpmatchfullskin9x16": "minigame_terpmatch-full-vertical",
            "terpmatchskin16x9": "minigame_terpmatch-horizontal",
            "terpmatchskin9x16": "minigame_terpmatch-vertical",
            "pesttrapperfullskin16x9": "minigame_pesttrapper-full-horizontal",
            "pesttrapperfullskin9x16": "minigame_pesttrapper-full-vertical",
            "pesttrapperskin16x9": "minigame_pesttrapper-horizontal",
            "pesttrapperskin9x16": "minigame_pesttrapper-vertical",
            "wheeloff16x9": "minigame_wheel-off-horizontal",
            "wheeloff9x16": "minigame_wheel-off-vertical",
            "wheelofskin16x9": "minigame_wheel-on-horizontal",
            "wheelofskin9x16": "minigame_wheel-on-vertical",
        }
        if stem in mg_map:
            new_stem = mg_map[stem]
        else:
            m = re.match(r"^ptrapitem(\d+)$", stem)
            if m:
                new_stem = f"minigame_pest-trap-item_{pad(m.group(1))}"

    # AUDIO
    elif folder == "audio":
        audio_map = {
            "bensc": "sfx_weapon-bens",
            "bugbuddyfinal": "bgm_boss-bugbuddy-final",
            "heart": "sfx_heartbeat",
            "realityeraser": "sfx_reality-eraser",
            "sfx-sprite": "sfx_sprite",
        }
        if stem in audio_map:
            new_stem = audio_map[stem]
        else:
            m = re.match(r"^(drone|mech|timestop)(\d+)$", stem)
            if m:
                kind_map = {"drone": "drone", "mech": "mech", "timestop": "time-stop"}
                new_stem = f"sfx_{kind_map[m.group(1)]}_{pad(m.group(2))}"

    # VFX – nur Prefix vfx_ vorsetzen
    elif folder == "vfx":
        new_stem = f"vfx_{stem}"

    # VID
    elif folder == "vid":
        vid_map = {
            "actionplay": "vid_action-play",
            "bens": "vid_weapon-bens",
            "bugbuddy": "vid_boss-bugbuddy",
            "bugbuddydead": "vid_boss-bugbuddy-dead",
            "bugbuddyfinal": "vid_boss-bugbuddy-final",
            "eyeplant": "vid_eye-plant",
            "podtransform": "vid_pod-transform",
            "realityeraser": "vid_reality-eraser",
            "shieldbug": "vid_shield-bug",
            "tutorialplay": "vid_tutorial-play",
        }
        if stem in vid_map:
            new_stem = vid_map[stem]
        else:
            m = re.match(r"^intro(\d+)$", stem)
            if m:
                new_stem = f"vid_intro_{pad(m.group(1))}"
            else:
                m = re.match(r"^level(\d+)(in)?$", stem)
                if m:
                    suffix = "-in" if m.group(2) else ""
                    new_stem = f"vid_level_{pad(m.group(1))}{suffix}"

    if not new_stem:
        return None
    new_path = f"assets/{folder}/{new_stem}.{ext}" if folder else f"assets/{new_stem}.{ext}"
    if new_path == path:
        return None
    return new_path


def main():
    mapping = {}
    skipped = []
    with open(SRC, "r") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            new = rename(line)
            if new:
                mapping[line] = new
            else:
                skipped.append(line)

    # Sort by old path for stable output
    mapping_sorted = dict(sorted(mapping.items()))

    # Write JSON mapping
    json_path = OUT_DIR / "asset_mapping.json"
    json_path.write_text(json.dumps(mapping_sorted, indent=2, sort_keys=True) + "\n")

    # Write CSV
    csv_path = OUT_DIR / "asset_mapping.csv"
    with open(csv_path, "w") as fh:
        fh.write("old_path,new_path\n")
        for old, new in mapping_sorted.items():
            fh.write(f"{old},{new}\n")

    # Skipped list (for transparency)
    skipped_path = OUT_DIR / "asset_mapping_skipped.txt"
    skipped_path.write_text("\n".join(sorted(skipped)) + "\n" if skipped else "")

    # POSIX batch script
    sh_path = TOOLS_DIR / "rename_assets.sh"
    with open(sh_path, "w") as fh:
        fh.write("#!/usr/bin/env bash\n")
        fh.write("# Auto-generated by build_asset_mapping.py — BCBSDC r27 asset rename.\n")
        fh.write("# Usage: cd <project-root>; bash tools/rename_assets.sh\n")
        fh.write("set -euo pipefail\n")
        fh.write("renamed=0\nmissing=0\nskipped=0\n\n")
        for old, new in mapping_sorted.items():
            fh.write(f'if [ -f "{old}" ]; then\n')
            fh.write(f'  mkdir -p "$(dirname "{new}")"\n')
            fh.write(f'  if [ -f "{new}" ]; then echo "SKIP exists: {new}"; skipped=$((skipped+1));\n')
            fh.write(f'  else mv "{old}" "{new}"; renamed=$((renamed+1)); fi\n')
            fh.write(f'else echo "MISS: {old}"; missing=$((missing+1)); fi\n')
        fh.write('\necho ""\necho "renamed=$renamed missing=$missing skipped=$skipped"\n')
    sh_path.chmod(0o755)

    # PowerShell variant
    ps_path = TOOLS_DIR / "rename_assets.ps1"
    with open(ps_path, "w") as fh:
        fh.write("# Auto-generated by build_asset_mapping.py — BCBSDC r27 asset rename.\n")
        fh.write("# Usage: cd <project-root>; pwsh tools/rename_assets.ps1\n")
        fh.write("$renamed = 0; $missing = 0; $skipped = 0\n\n")
        for old, new in mapping_sorted.items():
            new_dir = "/".join(new.split("/")[:-1])
            fh.write(f'if (Test-Path -LiteralPath "{old}") {{\n')
            fh.write(f'  New-Item -ItemType Directory -Force -Path "{new_dir}" | Out-Null\n')
            fh.write(f'  if (Test-Path -LiteralPath "{new}") {{ Write-Host "SKIP exists: {new}"; $skipped++ }}\n')
            fh.write(f'  else {{ Move-Item -LiteralPath "{old}" -Destination "{new}"; $renamed++ }}\n')
            fh.write(f'}} else {{ Write-Host "MISS: {old}"; $missing++ }}\n')
        fh.write('\nWrite-Host ""\nWrite-Host "renamed=$renamed missing=$missing skipped=$skipped"\n')

    print(f"Mapping rules generated: {len(mapping_sorted)} pairs")
    print(f"Skipped (no rule):       {len(skipped)} paths")
    print(f"  JSON: {json_path}")
    print(f"  CSV:  {csv_path}")
    print(f"  SH:   {sh_path}")
    print(f"  PS1:  {ps_path}")
    return mapping_sorted


if __name__ == "__main__":
    main()
