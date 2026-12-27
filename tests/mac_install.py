"""Exercise the actual updater on a temporary home and a signed acceptance ZIP."""
import os
import runpy
import zipfile
from pathlib import Path
import subprocess as sp
import sys
import tempfile
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import mac_update
from mac_product import APP, ARCHIVE, LEGACY, MAIN, MCP, ROOT, digest

archive = Path(sys.argv[1]).resolve()
assert APP == "卷中灯 reflantern.app" and archive.name == ARCHIVE == "卷中灯 reflantern.zip"
checksum = digest(archive)


def refused(fn):
    try:
        fn()
    except ValueError:
        return
    raise AssertionError("Expected refusal")


# Both helper paths must still undergo the binary privacy checks.
scanner = runpy.run_path(str(ROOT / "privacy_scan.py"))
for base in (APP, LEGACY):
    scanner["scan"](str(Path(base) / MCP), b"\0" + b"/Users/" + b"demo", base, True)
    assert (base, "binary identity") in scanner["failures"]
scanner["scan"]("other.app/" + str(MCP), b"\0", "foreign", True)
assert ("foreign", "unknown binary") in scanner["failures"]

with tempfile.TemporaryDirectory() as folder:
    home = Path(folder).resolve() / "模拟 用户"
    apps = home / "Applications"
    app, old = apps / APP, apps / LEGACY
    data = home / "Library/Application Support/Muse Glimmer/Chats"
    pref = home / "Library/Preferences/org.museglimmer.mac.plist"
    model = home / "Models/sample"
    for p in (apps, data, pref.parent, model.parent):
        p.mkdir(parents=True)
    samples = (data.parent / ".api_vault73.bin", data / "note", data / "GlimmerMode25.settings", pref, model)
    for p in samples:
        p.write_bytes(b"synthetic")

    def run(value=checksum):
        return mac_update.install(home, archive, value, lambda: None)

    bad = home / "invalid.zip"
    with zipfile.ZipFile(bad, "w") as z:
        z.writestr(APP + "/../escape", "blocked")
    refused(lambda: mac_update.restore(bad, home / "unpack"))
    assert not (home / "unpack").exists()
    refused(lambda: run("0" * 64))
    assert not list(apps.iterdir())
    run()
    assert old.is_symlink() and app.is_dir()
    # Preserve the old spelling and hidden MCP target on failure, then migrate both.
    import stat
    old.unlink()
    mixed = apps / mac_update.MIXED
    app.rename(home / "case-stage")
    (home / "case-stage").rename(mixed)
    old.symlink_to(mixed.name)
    os.lchflags(old, stat.UF_HIDDEN)
    before = mixed.stat().st_ino
    with patch.object(mac_update, "check_result", side_effect=ValueError("synthetic fault")):
        refused(run)
    assert mixed.stat().st_ino == before and os.readlink(old) == mixed.name
    assert (run() / "Original.bundle").stat().st_ino == before
    assert APP in os.listdir(apps) and os.readlink(old) == APP and (app / MCP).samefile(old / MCP)
    print("PASS case migration, restored name on failure and MCP alias")
    # Simulate a pre-rename physical install. A failure must restore its original inode.
    old.unlink()
    app.rename(old)
    before = old.stat().st_ino
    with patch.object(mac_update, "check_result", side_effect=ValueError("synthetic fault")):
        refused(run)
    assert not app.exists() and not old.is_symlink() and old.stat().st_ino == before
    b = run()
    assert (b / "Original.bundle").stat().st_ino == before
    assert (b / "Previous.bundle" / MAIN).is_file()
    assert (b / "Muse Glimmer/Chats/note").read_bytes() == b"synthetic"
    assert not (b / "Muse Glimmer/.api_vault73.bin").exists()
    assert (b / pref.name).read_bytes() == b"synthetic"
    before, alias = app.stat().st_ino, old.lstat().st_ino
    with patch.object(mac_update, "check_result", side_effect=ValueError("synthetic fault")):
        refused(run)
    assert app.stat().st_ino == before and old.lstat().st_ino == alias
    run()
    assert app.stat().st_ino != before and old.lstat().st_ino == alias
    assert all(p.read_bytes() == b"synthetic" for p in samples)
    assert not (home / "Library/Application Support/RefLantern").exists()
    for exe in (MAIN, MCP):
        assert os.path.samefile(app / exe, old / exe)
        sp.run([sys.executable, ROOT / "tests/mcp_stdio.py", old / exe], check=True,
               env=dict(os.environ, HOME=str(home), CFFIXED_USER_HOME=str(home)))
    old.unlink()
    old.symlink_to(home / "Models")
    refused(run)
    assert old.is_symlink() and model.read_bytes() == b"synthetic"
    old.unlink()
    old.mkdir()
    refused(run)
    old.rmdir()
    app.rename(home / "other")
    app.symlink_to(home / "other")
    refused(run)
    assert app.is_symlink()
    print("PASS install, physical migration, repeat update, both rollbacks, data, old MCP, conflicts")
