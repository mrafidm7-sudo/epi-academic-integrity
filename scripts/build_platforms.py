"""Generates dedicated /iphone/ and /windows/ PWA editions from frontend/dist."""
from __future__ import annotations

import json
import shutil
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
DIST = BASE / "frontend" / "dist"


def build_edition(target_dir: Path, edition_key: str, page_title: str, app_name: str) -> None:
    if target_dir.exists():
        shutil.rmtree(target_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    # Copy all root build artifacts except sub-edition folders
    for item in DIST.iterdir():
        if item.name in {"iphone", "windows"}:
            continue
        dest = target_dir / item.name
        if item.is_dir():
            shutil.copytree(item, dest)
        else:
            shutil.copy2(item, dest)

    # Inject edition flag & tailored title in index.html
    html_path = target_dir / "index.html"
    html = html_path.read_text(encoding="utf-8")
    flag_script = f'<script>window.__EPI_PLATFORM__ = "{edition_key}";</script>\n    <title>{page_title}</title>'
    import re
    html = re.sub(r"<title>.*?</title>", flag_script, html, count=1, flags=re.DOTALL)
    html_path.write_text(html, encoding="utf-8")

    # Customize manifest.webmanifest for this platform edition
    manifest_path = target_dir / "manifest.webmanifest"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest["name"] = app_name
    manifest["short_name"] = "EPI"
    manifest["start_url"] = "./"
    manifest["scope"] = "./"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    if not (DIST / "index.html").exists():
        raise SystemExit("frontend/dist not found. Run `bun run build` in frontend/ first.")

    build_edition(
        DIST / "iphone",
        edition_key="iphone",
        page_title="EPI — iPhone Edition | نظام الاستلال الإلكتروني",
        app_name="EPI — iPhone Edition",
    )
    build_edition(
        DIST / "windows",
        edition_key="windows",
        page_title="EPI — Windows 11 Desktop | نظام الاستلال الإلكتروني",
        app_name="EPI — Windows 11",
    )
    print("Built dedicated /iphone/ and /windows/ editions successfully.")


if __name__ == "__main__":
    main()
