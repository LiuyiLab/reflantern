"""Exercise two concurrent stdio sessions, including legacy exec and client EOF."""
import json
import os
from pathlib import Path
import plistlib
import select
import subprocess
import sys
import time

app = Path(sys.argv[1]).resolve()
helper = app / "Contents/Helpers/GlimmerMCP.app"

def info(bundle):
    return plistlib.loads((bundle / "Contents/Info.plist").read_bytes())

def exe(bundle):
    return bundle / "Contents/MacOS" / info(bundle)["CFBundleExecutable"]

def rpc(proc, method, seq):
    packet = dict(jsonrpc="2.0", id=seq, method=method, params={})
    proc.stdin.write((json.dumps(packet) + "\n").encode())
    proc.stdin.flush()
    assert select.select([proc.stdout], [], [], 15)[0], "MCP timeout"
    reply = json.loads(proc.stdout.readline())
    assert reply["id"] == seq
    return reply["result"]

def connected(executable):
    p = subprocess.Popen([executable, "--mcp"], stdin=subprocess.PIPE,
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    try:
        assert rpc(p, "initialize", 1)["serverInfo"]["name"] == "glimmer"
        assert rpc(p, "tools/list", 2)["tools"][0]["name"] == "glimmer_search"
        path = subprocess.check_output(["ps", "-p", str(p.pid), "-o", "comm="], text=True).strip()
        assert os.path.samefile(path, exe(helper)), "MCP still uses desktop process"
        return p
    except BaseException:
        p.terminate()
        p.wait(timeout=5)
        raise

assert info(helper)["CFBundleIdentifier"] != info(app)["CFBundleIdentifier"]
assert info(helper)["LSUIElement"] is True
assert not info(app).get("LSUIElement")
sessions = []
try:
    for bundle in [app, helper]:
        sessions.append(connected(exe(bundle)))
    time.sleep(0.5)
    sessions[0].stdin.close()
    assert sessions[0].wait(timeout=8) == 0
    assert rpc(sessions[1], "ping", 3) == {}
    sessions[1].stdin.close()
    assert sessions[1].wait(timeout=8) == 0
finally:
    for proc in sessions:
        if proc.poll() is None:
            proc.terminate()
            proc.wait(timeout=5)
print("PASS MCP helper identity, legacy exec, parallel clients and EOF")
