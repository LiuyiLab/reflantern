"""User-local Mac upgrades. Read-only preflight unless --apply is supplied."""
import argparse
import ctypes
import os
from pathlib import Path
import stat
import subprocess as sp
import tempfile
import time

from mac_product import (APP, LEGACY, MCP, BUNDLE_ID, digest, require, restore,
                         verified_archive, verify)


def real_dir(path):
    require(path.is_dir() and path.resolve() == path and path.stat().st_uid == os.getuid(),
            "目录缺失、指向别处或不属于当前用户")


def tree(path):
    """Compare opaque files and links without following data symlinks."""
    if not os.path.lexists(path):
        return None
    if path.is_symlink():
        return ("link", os.readlink(path))
    if path.is_dir():
        return {p.name: tree(p) for p in path.iterdir()}
    require(path.is_file(), "备份遇到特殊文件")
    return ("file", digest(path))


MIXED = "卷中灯 RefLantern.app"


def layout(apps):
    real_dir(apps)
    current, legacy = apps / APP, apps / LEGACY
    actual = [p for p in apps.iterdir() if p.name in (APP, MIXED)]
    require(len(actual) <= 1, "检测到两个不同大小写的卷中灯应用")
    if actual:
        current = actual[0]
    require(not os.path.lexists(apps / "Muse Glimmer.app"), "发现更早安装，需先确认其兼容性")
    require(not current.is_symlink(), "新应用路径不能是链接")
    if legacy.is_symlink():
        require(current.is_dir() and os.readlink(legacy) == current.name and
                legacy.lstat().st_flags & stat.UF_HIDDEN, "旧路径链接异常，停止更新")
    elif legacy.exists():
        require(not current.exists(), "同时存在新旧两个实体应用，请先核对")
        current = legacy
    if current.exists():
        real_dir(current)
        verify(current, previous=True)
        return current
    return None


def rename(src, dst, *, swap=False):
    # Darwin renamex_np: RENAME_SWAP exchanges two entries, RENAME_EXCL never clobbers.
    libc = ctypes.CDLL(None, use_errno=True)
    if libc.renamex_np(os.fsencode(src), os.fsencode(dst), 2 if swap else 4):
        raise OSError(ctypes.get_errno(), "无法安全交换应用")


def idle():
    require(sp.run(["/usr/bin/pgrep", "-x", "MuseGlimmer"], stdout=sp.DEVNULL).returncode == 1,
            "请先保存工作并正常退出卷中灯")


def check_result(apps, expected):
    current, legacy = apps / APP, apps / LEGACY
    verify(current)
    require(tree(current) == expected, "安装内容不符")
    require(legacy.is_symlink() and legacy.lstat().st_flags & stat.UF_HIDDEN and
            os.readlink(legacy) == APP and (legacy / MCP).samefile(current / MCP),
            "旧 MCP 路径未指向新程序")


def install(home, archive, expected_digest, check_idle):
    apps = home / "Applications"
    support = home / "Library/Application Support"
    data = support / "Muse Glimmer"
    prefs = home / ("Library/Preferences/" + BUNDLE_ID + ".plist")
    base = support / "Glimmer Backups"
    check_idle()
    old = layout(apps)
    current, legacy = apps / APP, apps / LEGACY
    for folder in (support, prefs.parent):
        real_dir(folder)
    require(not data.is_symlink() and not prefs.is_symlink(), "数据或偏好设置路径异常")
    base.mkdir(mode=0o700, exist_ok=True)
    real_dir(base)
    require(base.stat().st_dev == apps.stat().st_dev, "备份和应用须在同一卷")
    backup = Path(tempfile.mkdtemp(prefix=time.strftime("RefLantern-%Y%m%d-%H%M%S-"), dir=base))
    print("备份目录", backup.name, flush=True)
    stage = backup / "Stage"
    stage.mkdir()
    local_zip = backup / "Candidate.zip"
    sp.run(["/usr/bin/ditto", archive, local_zip], check=True)
    require(digest(local_zip) == expected_digest, "候选包与审查摘要不一致")
    restore(local_zip, stage)
    candidate = stage / APP
    expected = tree(candidate)
    previous = backup / "Previous.bundle"
    saved = {}
    for src in (data, prefs, old):
        if src is None:
            continue
        dst = previous if src == old else backup / src.name
        saved[src] = tree(src)
        if saved[src] is not None:
            expected_backup = saved[src]
            if src == data:
                require(isinstance(expected_backup, dict), "数据目录异常")
                expected_backup = {k: v for k, v in expected_backup.items() if k != ".api_vault73.bin"}
                dst.mkdir(mode=0o700)
                for name, entry in expected_backup.items():
                    if isinstance(entry, tuple) and entry[0] == "link":
                        (dst / name).symlink_to(entry[1])
                    else:
                        sp.run(["/usr/bin/ditto", src / name, dst / name], check=True)
            else:
                sp.run(["/usr/bin/ditto", src, dst], check=True)
            require(tree(dst) == expected_backup, "备份校验失败")
    if old:
        verify(previous, previous=True)
    link = backup / "LegacyLink"
    recase = old == apps / MIXED
    if recase or not legacy.is_symlink():
        link.symlink_to(APP)
        os.lchflags(link, stat.UF_HIDDEN)

    def intact():
        return all(tree(p) == saved[p] for p in (data, prefs))

    require(layout(apps) == old and (not old or tree(old) == saved[old]) and intact(),
            "备份期间应用或数据发生变化")
    check_idle()
    # Keep the previous entry available until every postcondition passes.
    exchange = old == current
    if recase:
        # Stage the previous bundle first, including on case-insensitive APFS.
        original = backup / "Original.bundle"
        had_link = legacy.is_symlink()
        installed = linked = False
        rename(old, original)
        try:
            rename(candidate, current)
            installed = True
            rename(link, legacy, swap=had_link)
            linked = True
            check_result(apps, expected)
            require(intact(), "安装期间数据已变化")
        except BaseException:
            if linked:
                rename(legacy, link, swap=had_link)
            if installed:
                rename(current, candidate)
            rename(original, old)
            raise
        return backup
    need_link = not legacy.is_symlink()
    rename(candidate, current, swap=exchange)
    linked = False
    try:
        if need_link:
            rename(link, legacy, swap=old == legacy)
            linked = True
        check_result(apps, expected)
        require(intact(), "安装期间数据已变化")
    except BaseException:
        if linked:
            rename(legacy, link, swap=old == legacy)
        rename(current, candidate, swap=exchange)
        raise
    if old:
        rename(candidate if exchange else link, backup / "Original.bundle")
    return backup


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("acceptance", type=Path)
    parser.add_argument("--apply", metavar="REVIEWED_SHA256", help="经单独授权后提供独立核对的摘要")
    args = parser.parse_args()
    archive = verified_archive(args.acceptance)
    home = Path.home()
    require(os.getuid() != 0 and home.resolve() == home, "仅限普通用户")
    require(not any(os.path.lexists(Path("/Applications") / n) for n in (APP, MIXED, LEGACY, "Muse Glimmer.app")),
            "检测到系统级安装，请先核对位置，避免多份应用")
    applications = home / "Applications"
    if not applications.exists() and not applications.is_symlink():
        if args.apply is not None:
            require(digest(archive) == args.apply, "审查摘要不符")
            applications.mkdir(mode=0o700)
        old = None
    else:
        old = layout(applications)
    print("目标", APP, "原版本", old.name if old else "无", "SHA-256", digest(archive))
    if args.apply is None:
        print("仅预检，未修改应用")
        return
    require(digest(archive) == args.apply, "审查摘要不符")
    install(home, archive, args.apply, idle)
    print("安装和备份校验完成，请从新路径启动并核对 Dock")


if __name__ == "__main__":
    main()
