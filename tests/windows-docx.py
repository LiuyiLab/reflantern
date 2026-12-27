"""Change only synthetic exports, then let the packaged native reader decode them."""
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

out = Path("windows/out/research")
w = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
for name in ["move", "edit", "revision", "RefLantern-C17-synthetic"]:
    caption = name.startswith("RefLantern")
    with ZipFile(out / ("C17.docx" if caption else "W1.docx")) as z:
        files = {k: z.read(k) for k in z.namelist()}
    doc = ET.fromstring(files["word/document.xml"])
    body = doc.find(w + "body")
    if name == "move":
        row = body[1]
        body.remove(row)
        body.insert(0, row)
    elif name == "revision":
        run = body[0].find(w + "r")
        ix = list(body[0]).index(run)
        body[0].remove(run)
        ins = ET.Element(w + "ins", {w + "id": "42"})
        ins.append(run)
        body[0].insert(ix, ins)
    else:
        before, after = ("104", "107") if caption else ("0.34", "0.43")
        texts = [e for e in body.iter(w + "t") if before in (e.text or "")]
        assert texts
        for e in texts:
            e.text = e.text.replace(before, after)
    files["word/document.xml"] = ET.tostring(doc, encoding="utf-8", xml_declaration=True)
    with ZipFile(out / (name + ".docx"), "x") as z:
        for key, data in files.items():
            z.writestr(key, data)
