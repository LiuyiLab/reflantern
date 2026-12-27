"""Inspect actual product spreadsheets. Only rewrite generated test copies."""
import sys,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
folder=Path(sys.argv[1])
def sheets(path):
    with zipfile.ZipFile(path) as z:
        doc=ET.fromstring(z.read("xl/workbook.xml"))
        names=[x.attrib['name'] for x in doc.findall(".//{*}sheet")]
        for i in range(len(names)):
            xml=ET.fromstring(z.read('xl/worksheets/sheet%d.xml'%(i+1)))
            assert not xml.findall('.//{*}f')
        assert '=R1' in z.read('xl/worksheets/sheet2.xml').decode()
        return names
old=sheets(folder/'B12-old.xlsx')
assert len(old)==5
assert sheets(folder/'B12.xlsx')==old+['假设与版本','结果与判断','陈述与出处','待复核清单']
print('PASS 5 / 9 worksheets, formula-like title remains text')
with zipfile.ZipFile(folder/'W1.docx') as z:
    files={name:z.read(name) for name in z.namelist()}
with zipfile.ZipFile(folder/'plain.docx') as z:
    assert b'bookmarkStart' not in z.read('word/document.xml')
key='word/document.xml'
def emit(name,extra):
    with zipfile.ZipFile(folder/(name+'.docx'),'w',zipfile.ZIP_DEFLATED) as z:
        for path,content in {**files,**extra}.items():z.writestr(path,content)
root=ET.fromstring(files[key]);body=root.find('{*}body')
ET.register_namespace('w',root.tag.split('}')[0][1:])
assert len({next(v for k,v in x.attrib.items() if k.endswith('}name')) for x in root.findall('.//{*}bookmarkStart')})==5
body[0],body[1]=body[1],body[0]
emit('move',{key:ET.tostring(root)})
emit('edit',{key:files[key].replace(b'0.34',b'0.43')})
emit('revision',{key:files[key].replace(b'<w:r>',b'<w:ins><w:r>').replace(b'</w:r>',b'</w:r></w:ins>')})
emit('reject-link',{'_rels/.rels':files['_rels/.rels'].replace(b'<Relationship ',b'<Relationship TargetMode="External" ')})
emit('reject-macro',{'word/vbaProject.bin':b'inert'})
emit('reject-path',{'../unexpected.xml':b'inert'})
(folder/'reject-size.docx').write_bytes(bytes(16_000_001))
(folder/'reject-invalid.docx').write_bytes(b'invalid')
