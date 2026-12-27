"""Mac package names and checks shared by CI, local acceptance and upgrades."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import re
import stat
import subprocess as sp
import zipfile

ROOT = Path(__file__).resolve().parents[1]
INFO = plistlib.loads((ROOT / "macos/Info.plist").read_bytes())
NAME = INFO["CFBundleDisplayName"]
VERSION = INFO["CFBundleShortVersionString"]
APP = NAME + ".app"
ARCHIVE = NAME + ".zip"
LEGACY = "Glimmer.app"
HELPER = Path("Contents/Helpers/GlimmerMCP.app")
MCP = HELPER / "Contents/MacOS/GlimmerMCP"
MAIN = Path("Contents/MacOS/MuseGlimmer")
BUNDLE_ID = "org.museglimmer.mac"


def require(test, reason):
    if not test:
        raise ValueError(reason)


require(NAME == INFO["CFBundleName"] == "卷中灯 reflantern", "Mac 应用名称不一致")
require(INFO["CFBundleIdentifier"] == BUNDLE_ID and INFO["CFBundleExecutable"] == MAIN.name,
        "主程序身份改变")
require(re.fullmatch(r"\d+(\.\d+){1,2}", VERSION), "版本号格式错误")


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def verify(app, *, previous=False):
    require(app.is_dir() and not app.is_symlink(), "应用包路径异常")
    require(not any(p.is_symlink() for p in app.rglob("*")), "应用包内存在链接")
    info = plistlib.loads((app / "Contents/Info.plist").read_bytes())
    helper = plistlib.loads((app / HELPER / "Contents/Info.plist").read_bytes())
    require(info["CFBundleIdentifier"] == BUNDLE_ID and info["CFBundleExecutable"] == MAIN.name,
            "主程序身份不符")
    require(helper["CFBundleIdentifier"] == BUNDLE_ID + ".mcp" and
            helper["CFBundleExecutable"] == MCP.name and helper["LSUIElement"] is True,
            "MCP 身份不符")
    for exe in (MAIN, MCP):
        require((app / exe).is_file() and os.access(app / exe, os.X_OK), "缺少可执行程序")
    if not previous:
        require(helper["CFBundleDisplayName"] == NAME + " MCP" and
                helper["CFBundleName"] == "GlimmerMCP", "MCP 显示名称不符")
        require(app.name == APP and info == INFO, "文件名或应用元数据与源码不符")
        require(digest(app / "Contents/Resources/Muse.icns") == digest(ROOT / "macos/Muse.icns"),
                "图标不符")
    sp.run(["/usr/bin/codesign", "--verify", "--deep", "--strict", app], check=True)


def verified_archive(folder):
    report = json.loads((folder / "report.json").read_bytes())
    archive = folder / ARCHIVE
    steps = report["steps"]
    require(report["mode"] == "full" and report["result"] == "PASS" and
            len(steps) >= 36 and all(s["status"] == "PASS" for s in steps) and
            any(s["name"] == "安装、升级与旧 MCP 路径" for s in steps), "缺少完整验收")
    head = sp.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    require(report["source"]["dirty"] is False and head == report["source"]["commit"] and
            not sp.check_output(["git", "status", "--porcelain"], cwd=ROOT),
            "请使用对应验收提交的干净工作树")
    require(report["package"] == ARCHIVE and report["build"] == INFO["CFBundleVersion"]
            and not archive.is_symlink() and digest(archive) == report["package_sha256"],
            "验收包摘要或版本不符")
    return archive


def restore(archive, stage):
    # Only accept the self-contained macOS bundle produced by ditto.
    with zipfile.ZipFile(archive) as z:
        for entry in z.infolist():
            # ditto can write UTF-8 without the ZIP language encoding bit.
            name = entry.filename
            if not entry.flag_bits & 0x800:
                name = name.encode("cp437").decode("utf-8")
            path = Path(name)
            require(path.parts and (path.parts[0] == APP or path.parts[:2] == ("__MACOSX", APP)) and
                    ".." not in path.parts and not stat.S_ISLNK(entry.external_attr >> 16),
                    "异常归档路径")
    sp.run(["/usr/bin/ditto", "-xk", archive, stage], check=True)
    require(set(stage.iterdir()) == {stage / APP}, "归档须仅含一个应用")
    verify(stage / APP)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("name", "version", "verify", "restore"))
    parser.add_argument("paths", nargs="*", type=Path)
    args = parser.parse_args()
    if args.command == "restore":
        folder, dest = args.paths
        restore(verified_archive(folder), dest)
    elif args.command == "verify":
        verify(args.paths[0])
    else:
        print(NAME if args.command == "name" else VERSION)
