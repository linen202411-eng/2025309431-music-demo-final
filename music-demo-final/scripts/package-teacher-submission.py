# -*- coding: utf-8 -*-
"""Build the teacher-facing ZIP from the verified GitHub repository tree."""

from __future__ import annotations

import hashlib
import os
import shutil
import subprocess
import zipfile
from datetime import datetime
from pathlib import Path


REPO = Path(__file__).resolve().parents[2]
OUTPUT = Path(r"D:\移动应用开发\MusicCloudFinal\2025309431-王修杰-移动应用开发期末项目.zip")
REPO_OUTPUT = REPO / "docs" / OUTPUT.name
OUTPUT_CHECKSUM = OUTPUT.with_name(OUTPUT.name + ".sha256")
REPO_OUTPUT_CHECKSUM = REPO_OUTPUT.with_name(REPO_OUTPUT.name + ".sha256")
ROOT_NAME = "2025309431-王修杰-移动应用开发期末项目"

EXCLUDED_DIRS = {"unpackage", "node_modules", ".edge-headless", "__pycache__", ".git"}
EXCLUDED_FILES = {
    "_contact_sheet.png",
    "_wechat_contact_sheet.png",
    "微信小程序_启动广告_烟测.png",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def git_commit() -> str:
    try:
        result = subprocess.run(
            ["git", "-C", str(REPO), "rev-parse", "HEAD"],
            check=True,
            capture_output=True,
            text=True,
        )
        return result.stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return "working-tree"


def iter_project_files(project: Path):
    for path in sorted(project.rglob("*")):
        if not path.is_file():
            continue
        relative = path.relative_to(project)
        if any(part in EXCLUDED_DIRS for part in relative.parts):
            continue
        if path.name in EXCLUDED_FILES:
            continue
        if path.suffix.lower() in {".tmp", ".log"}:
            continue
        yield path


def main() -> None:
    docs = REPO / "docs"
    screenshots = REPO / "screenshots"
    project = REPO / "music-demo-final"
    report_docx = docs / "2025309431_王修杰_移动应用开发期末项目报告.docx"
    report_pdf = docs / "2025309431_王修杰_移动应用开发期末项目报告.pdf"

    required = [
        REPO / "README.md",
        REPO / "LICENSE",
        docs / "提交说明.md",
        docs / "GitHub仓库演示说明.md",
        docs / "需求对照清单.md",
        report_docx,
        report_pdf,
        project / "pages.json",
        project / "manifest.json",
        screenshots / "H5真实运行记录.json",
        screenshots / "微信小程序真实运行记录.json",
        screenshots / "云函数逻辑测试记录.json",
    ]
    missing = [str(path) for path in required if not path.is_file()]
    if missing:
        raise FileNotFoundError("Missing required files:\n" + "\n".join(missing))

    files: list[tuple[Path, str]] = []

    readme_text = (REPO / "README.md").read_text(encoding="utf-8")
    readme_text = "\n".join(
        line
        for line in readme_text.splitlines()
        if not line.startswith("| 教师提交压缩包 |")
    ) + "\n"

    for path, arcname in [
        (REPO / "LICENSE", f"{ROOT_NAME}/LICENSE"),
        (docs / "提交说明.md", f"{ROOT_NAME}/docs/提交说明.md"),
        (docs / "GitHub仓库演示说明.md", f"{ROOT_NAME}/docs/GitHub仓库演示说明.md"),
        (docs / "需求对照清单.md", f"{ROOT_NAME}/docs/需求对照清单.md"),
        (report_docx, f"{ROOT_NAME}/docs/{report_docx.name}"),
        (report_pdf, f"{ROOT_NAME}/docs/{report_pdf.name}"),
    ]:
        files.append((path, arcname))

    for path in iter_project_files(project):
        files.append((path, f"{ROOT_NAME}/music-demo-final/{path.relative_to(project).as_posix()}"))

    for path in sorted(screenshots.iterdir()):
        if path.is_file() and path.name not in EXCLUDED_FILES:
            files.append((path, f"{ROOT_NAME}/screenshots/{path.name}"))

    version_text = (
        "项目：云音乐 App：共享播放、音乐地图与云端数据\n"
        "版本：v2.0.0 / versionCode 200\n"
        f"源码基线提交：{git_commit()}\n"
        f"打包时间：{datetime.now().astimezone().isoformat(timespec='seconds')}\n"
        "演示方式：GitHub 代码仓库\n"
        "仓库地址：https://github.com/linen202411-eng/2025309431-music-demo-final\n"
    )

    checksum_lines = []
    for path, arcname in files:
        checksum_lines.append(f"{sha256(path)}  {arcname.removeprefix(ROOT_NAME + '/')}")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(
        OUTPUT,
        "w",
        compression=zipfile.ZIP_DEFLATED,
        compresslevel=9,
        strict_timestamps=False,
    ) as archive:
        archive.writestr(f"{ROOT_NAME}/README.md", readme_text.encode("utf-8"))
        archive.writestr(f"{ROOT_NAME}/VERSION.txt", version_text.encode("utf-8"))
        for path, arcname in files:
            archive.write(path, arcname)
        archive.writestr(
            f"{ROOT_NAME}/SHA256SUMS.txt",
            ("\n".join(checksum_lines) + "\n").encode("utf-8"),
        )

    REPO_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(OUTPUT, REPO_OUTPUT)
    checksum_text = f"{sha256(OUTPUT)}  {OUTPUT.name}\n"
    OUTPUT_CHECKSUM.write_text(checksum_text, encoding="utf-8")
    REPO_OUTPUT_CHECKSUM.write_text(checksum_text, encoding="utf-8")
    print(OUTPUT)
    print(REPO_OUTPUT)
    print(OUTPUT_CHECKSUM)
    print(REPO_OUTPUT_CHECKSUM)


if __name__ == "__main__":
    main()
