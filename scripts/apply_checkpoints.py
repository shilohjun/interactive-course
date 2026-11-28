"""Merge data/checkpoints/<lecture>.json into each pack's transcript.json.

Checkpoint wording is content, not code, so it lives in `data/checkpoints/` and
is merged here. Run this after any step that rewrites a transcript
(`build_cues.py`, `build_lecture10_pack.py`) so the checks are not lost.

Usage: python scripts/apply_checkpoints.py [lecture-id ...]
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHECKPOINTS = ROOT / "data" / "checkpoints"
LECTURES = ROOT / "public" / "course" / "lectures"


def validate(lecture_id: str, checks: list[dict], slide_count: int) -> None:
    """Fail loudly on an authoring mistake instead of shipping a broken check."""
    if not isinstance(checks, list):
        raise SystemExit(f"{lecture_id}: checkpoints must be a list")
    for index, check in enumerate(checks):
        where = f"{lecture_id} checkpoint #{index + 1}"
        slide = check.get("after_slide")
        if not isinstance(slide, int) or not 1 <= slide <= slide_count:
            raise SystemExit(f"{where}: after_slide {slide!r} is outside 1..{slide_count}")
        if not check.get("prompt"):
            raise SystemExit(f"{where}: missing prompt")
        if not check.get("explain"):
            raise SystemExit(f"{where}: missing explain")
        options = check.get("options") or []
        if len(options) < 2:
            raise SystemExit(f"{where}: needs at least two options")
        correct = [option for option in options if option.get("correct")]
        if len(correct) != 1:
            raise SystemExit(f"{where}: needs exactly one correct option, found {len(correct)}")
        for option in options:
            if not option.get("text"):
                raise SystemExit(f"{where}: an option has no text")
            if not option.get("correct") and not option.get("hint"):
                raise SystemExit(f"{where}: wrong option {option['text']!r} needs a hint")


def merge(lecture_id: str) -> int:
    source = CHECKPOINTS / f"{lecture_id}.json"
    if not source.exists():
        return 0
    pack = LECTURES / lecture_id
    transcript_path = pack / "transcript.json"
    if not transcript_path.exists():
        raise SystemExit(f"{lecture_id}: no transcript at {transcript_path}")

    checks = json.loads(source.read_text(encoding="utf-8"))
    meta = json.loads((pack / "meta.json").read_text(encoding="utf-8"))
    validate(lecture_id, checks, int(meta["slides"]["count"]))

    transcript = json.loads(transcript_path.read_text(encoding="utf-8"))
    transcript["checkpoints"] = checks
    transcript_path.write_text(
        json.dumps(transcript, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"{lecture_id}: merged {len(checks)} checkpoints")
    return len(checks)


def main() -> None:
    wanted = sys.argv[1:]
    if wanted:
        targets = wanted
    else:
        targets = sorted(path.stem for path in CHECKPOINTS.glob("*.json"))
    total = sum(merge(lecture_id) for lecture_id in targets)
    print(f"done, {total} checkpoints in place")


if __name__ == "__main__":
    main()
