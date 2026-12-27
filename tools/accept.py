"""Local Mac checks. No deployment or access to a running RefLantern instance."""
import argparse
import hashlib
import html
import json
import os
import plistlib
import re
import shutil
import signal
import subprocess as sp
import sys
import tempfile
import time
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
sys.path.insert(0, str(ROOT / "tools"))
from mac_product import APP, ARCHIVE, NAME, verify
parser = argparse.ArgumentParser()
parser.add_argument("--quick", action="store_true", help="仅运行脚本级回归")
args = parser.parse_args()
out = ROOT / "out/acceptance" / (time.strftime("%Y%m%d-%H%M%S-") + uuid.uuid4().hex[:8])
out.mkdir(parents=True, mode=0o700)
print("本次验收", out, flush=True)
report = dict(mode="quick" if args.quick else "full", result="INCOMPLETE", steps=[])
env = dict(PATH=os.environ["PATH"], LANG="en_US.UTF-8", PYTHONDONTWRITEBYTECODE="1")
py = sys.executable


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def source():
    def git(*argv):
        return sp.check_output(["git", *argv], env=env, timeout=30)
    files = git("ls-files", "--cached", "--others", "--exclude-standard", "-z").decode().split("\0")
    h = hashlib.sha256()
    for name in filter(None, sorted(files)):
        p = Path(name)
        if p.is_symlink() or not p.is_file():
            raise ValueError("源码存在链接或缺失文件")
        h.update((name + "\0" + str(p.stat().st_mode & 0o111) + "\0" + sha(p)).encode())
    return dict(commit=git("rev-parse", "HEAD").decode().strip(), sha256=h.hexdigest(),
                dirty=bool(git("status", "--porcelain")))


def save():
    tmp = out / ".partial"
    tmp.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf8")
    tmp.replace(out / "report.json")


def run(name, *cmd, timeout=120):
    print("·", name, flush=True)
    step = dict(name=name, status="FAIL", log="%02d.log" % (len(report["steps"]) + 1))
    report["steps"].append(step)
    started = time.monotonic()
    try:
        with (out / step["log"]).open("wb") as log:
            # Preserve the scanner's local username rule without exposing real HOME to tests.
            child = dict(env, HOME=str(Path.home())) if "privacy_scan.py" in cmd else env
            proc = sp.Popen(cmd, env=child, stdout=log, stderr=sp.STDOUT, start_new_session=True)
            try:
                code = proc.wait(timeout=timeout)
            except BaseException:
                if proc.poll() is None:
                    os.killpg(proc.pid, signal.SIGKILL)
                    proc.wait()
                raise
            if code:
                raise RuntimeError(name + " 未通过，见 " + step["log"])
            step["status"] = "PASS"
    finally:
        step["seconds"] = round(time.monotonic()-started, 2)
        save()


def quick(d):
    run("工作区差异", "git", "diff", "--check")
    run("暂存差异", "git", "diff", "--cached", "--check")
    run("源码隐私检查", py, "privacy_scan.py", "--include-untracked")
    run("生成文献页面", py, "study/pack.py", d/"Study.html")
    for name in ("study", "review", "reading", "ideas", "focus", "quality", "verdict"):
        run(name, "node", "tests/" + name + ".js")
    for name in ("branding", "mac_recovery"):
        run(name, py, "tests/" + name + ".py")


def full(d):
    swift = ["xcrun", "swiftc", "-j", "4", "-target", "arm64-apple-macos14.0",
             "-swift-version", "5", "-parse-as-library", "-module-cache-path", d/"cache"]
    sources = re.search(r" (Muse\.swift [\w. ]*\.swift) \"\$@\"", Path("macos/build.sh").read_text())
    if not sources:
        raise ValueError("请核查正式构建的 Swift 文件列表")
    core = swift + [Path("macos")/s for s in sources.group(1).split()]
    run("Office 运行组件与源码指纹", "shasum", "-a", "256", "-c", "tools/office.sha256")
    run("编译离屏测试", *swift, "tests/StudySnapshot.swift", "-o", d/"snap")
    run("WebKit 六个操作状态", d/"snap", d, timeout=55)
    shutil.copyfile(d/"frames.json", out/"frames.json")
    for name in ("home", "folders", "read", "menu"):
        shutil.copyfile(d/(name+".png"), out/(name+".png"))
    run("实测指标判定", "node", "tests/verdict.js", out/"frames.json")
    run("编译原生回归", *core, "-D", "TEST", "macos/HistoryTests.swift", "-o", d/"history", timeout=420)
    shutil.copy2("out/runtime/glimmer-office", d/"glimmer-office")
    run("Office 样例", py, "office/fixtures.py", d/"fixtures")
    run("知识库、撤销、同步与 Office", d/"history", "--office", timeout=360)
    run("编译 PDF 阅读测试", *core, "-D", "TEST", "tests/ReaderAudit.swift", "-o", d/"reader", timeout=420)
    run("合成 PDF 批注、笔记与原件校验", d/"reader", d)
    shutil.copyfile(d/"reader.png", out/"reader.png")
    stage = d/"stage"
    app = stage/APP
    a = app/"Contents"
    helper = a/"Helpers/GlimmerMCP.app"
    b = helper/"Contents"
    for folder in (a/"MacOS", a/"Resources", b/"MacOS"):
        folder.mkdir(parents=True)
    exe = a/"MacOS/MuseGlimmer"
    mcp = b/"MacOS/GlimmerMCP"
    run("编译应用", *core, "-O", "-o", exe, timeout=600)
    shutil.copy2(exe, mcp)
    shutil.copy2("macos/Info.plist", a)
    info = plistlib.loads((a/"Info.plist").read_bytes())
    report["build"] = info["CFBundleVersion"]
    info.update(CFBundleIdentifier="org.museglimmer.mac.mcp", CFBundleExecutable="GlimmerMCP",
                CFBundleName="GlimmerMCP", CFBundleDisplayName=NAME + " MCP", LSUIElement=True)
    del info["CFBundleIconFile"]
    (b/"Info.plist").write_bytes(plistlib.dumps(info))
    for item in ("macos/Muse.icns", "macos/Setup.command", "out/runtime/Office-Licenses.txt", d/"Study.html"):
        shutil.copy2(item, a/"Resources")
    shutil.copy2(d/"glimmer-office", a/"MacOS")
    for bundle in (helper, app):
        run("本机签名 "+bundle.name, "codesign", "--force", "--sign", "-", bundle)
    run("签名检查", "codesign", "--verify", "--deep", "--strict", app)
    for binary in (exe, mcp):
        run("MCP "+binary.name, py, "tests/mcp_stdio.py", binary)
    run("并发和进程隔离", py, "tests/mac_mcp_isolation.py", app)
    run("成品隐私检查", py, "privacy_scan.py", "--package", stage)
    verify(app)
    archive = out/ARCHIVE
    report["package"] = ARCHIVE
    run("归档候选应用", "ditto", "-ck", "--keepParent", app, archive)
    run("校验压缩包", "unzip", "-tq", archive)
    run("还原演练", "ditto", "-xk", archive, d/"restore")
    run("核对还原内容", "diff", "-qr", app, d/"restore"/APP)
    run("还原签名", "codesign", "--verify", "--deep", "--strict", d/"restore"/APP)
    run("安装、升级与旧 MCP 路径", py, "tests/mac_install.py", archive)
    report["package_sha256"] = sha(archive)
    report["snapshots"] = {p.name:sha(p) for p in sorted(out.glob("*.png"))}


def finish():
    rows = "".join('<li><a href="%s">%s</a>　%s　%s s</li>' %
                   (s["log"], html.escape(s["name"]), s["status"], s["seconds"]) for s in report["steps"])
    pictures = "".join('<figure><img width="100%%" src="%s"><figcaption>%s</figcaption></figure>' %
                       (p.name,p.stem) for p in sorted(out.glob("*.png")))
    (out/"index.html").write_text(
        '<!doctype html><meta charset="utf-8"><title>'+NAME+' 本机验收</title>'
        '<style>body{max-width:1000px;margin:3em auto;font:16px/1.8 system-ui;color:#213359}'
        'a{color:#4053c4}figure{margin:28px 0}li{break-inside:avoid}ol{columns:2}</style>'
        '<h1>'+NAME+' · '+report["mode"]+' · '+report["result"]+'</h1>'
        '<p>仅使用合成数据。完整检查通过后仍需独立复核，不自动安装。'
        ' <a href="report.json">查看校验值与明细</a></p><ol>'+rows+'</ol>'+pictures, encoding="utf8")
    save()
    print(report["result"], out/"index.html", flush=True)


save()
try:
    with tempfile.TemporaryDirectory(prefix="glimmer-check-", dir="/private/tmp") as tmp:
        d = Path(tmp)
        for name in ("cache","tmp","home"):
            (d/name).mkdir()
        env.update(HOME=str(d/"home"), CFFIXED_USER_HOME=str(d/"home"), TMPDIR=str(d/"tmp")+"/")
        report["source"] = source()
        quick(d)
        if not args.quick:
            full(d)
        if source() != report["source"]:
            raise ValueError("验收期间源码发生变化")
    report["result"] = "QUICK_ONLY" if args.quick else "PASS"
except BaseException as error:
    report.update(result="FAIL", error=str(error)[:300])
    raise
finally:
    finish()
