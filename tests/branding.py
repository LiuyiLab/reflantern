"""Keep the public name separate from existing local storage, model and app IDs."""
from pathlib import Path
from xml.etree import ElementTree as ET
import plistlib

root = Path(__file__).resolve().parents[1]
mac = root / "macos"
win = root / "windows"
info = plistlib.loads((mac / "Info.plist").read_bytes())
assert info["CFBundleDisplayName"] == info["CFBundleName"] == "卷中灯 reflantern"
assert info["CFBundleIdentifier"] == "org.museglimmer.mac"
assert info["CFBundleExecutable"] == "MuseGlimmer"
assert info["CFBundleIconFile"] == "Muse.icns"
assert '"Muse Glimmer/Chats"' in (mac / "Muse.swift").read_text(encoding="utf8")
assert ET.parse(win / "Shell.xaml").getroot().get("Title") == "卷中灯 reflantern"
proj = ET.parse(win / "MuseGlimmer.csproj")
assert proj.findtext(".//Product") == "卷中灯 reflantern"
assert proj.findtext(".//AssemblyName") == "MuseGlimmer"
assert proj.findtext(".//ApplicationIcon") == "app.ico"
assert 'LocalApplicationData),"MuseGlimmer"' in (win / "Library.cs").read_text(encoding="utf8")
setup = (win / "install.iss").read_text(encoding="utf-8-sig").splitlines()
for line in ["AppName=卷中灯 reflantern", "AppId=MuseGlimmer.Windows", "UsePreviousAppDir=yes",
             "SetupIconFile=app.ico", "AppVersion=" + proj.findtext(".//Version")]:
    assert line in setup, line
assert 'Name: "{autodesktop}\\卷中灯 reflantern"; Filename: "{app}\\MuseGlimmer.exe"' in setup
assert "DefaultDirName={localappdata}\\Programs\\Glimmer" in setup
assert (win / "icon.png").read_bytes() == (mac / "docs/images/icon.png").read_bytes()
assert "deskPatch" in (win / "Study.cs").read_text(encoding="utf8")
assert info["CFBundleShortVersionString"] == "3.3.1" and info["CFBundleVersion"] == "57"
assert proj.findtext(".//Version") == "3.3.1"
print("PASS reflantern names, versions, original app IDs, icons and storage paths")

# Keep the public link exceptions narrow across native builds and Git metadata.
import runpy
privacy=runpy.run_path(str(root/'privacy_scan.py'))
owner='L'+'iuyiLab'
endpoint='https://github.com/'+owner+'/reflantern'
lower=privacy['package_lower']
for encoding in ['utf8','utf-16le']:
    marker=owner.lower().encode(encoding)
    for suffix in ['', '/blob/main/docs/models.md']:
        assert marker not in lower((endpoint+suffix+'\0').encode(encoding))
    for item in [endpoint+'Private',endpoint+'/other','/'+ 'Users/'+owner+'/demo',owner,endpoint+'\0'+owner]:
        assert marker in lower((item+'\0').encode(encoding))
metadata=privacy['public_commit_metadata']
system='committer GitHub <noreply'+'@github.com> 0 +0000'
address='author '+owner+' <51122056+'+owner+'@users.noreply.github.com> 0 +0000'
assert '@' not in metadata(system+'\n'+address)
for line in (address.replace('51122056+', '1+'),system.replace('noreply','private'),address.replace('users.noreply.',''),owner+' private',address+' extra'):
    assert metadata(line)==line
print('PASS exact public URLs and GitHub attribution only')
