"""Read the real seven-tab exports, keeping only synthetic IDs in output."""
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile
import sys
for name in ['current','history']:
    with ZipFile(Path(sys.argv[1])/(name+'.xlsx')) as z:
        names=[x.attrib['name'] for x in ET.fromstring(z.read('xl/workbook.xml')).findall('.//{*}sheet')]
        assert names==['方案历史','数据与排除','分析运行','结果','图表来源','陈述引用','待处理问题']
        for i,keys in enumerate([['P1'],['D2','104'],['A02','K3'],['Y2','0.19'],['F3','T2'],['CAP3','C2','Y3'],['替换']],1):
            raw=z.read('xl/worksheets/sheet%d.xml'%i).decode()
            sheet=ET.fromstring(raw)
            values=' '.join(sheet.itertext())
            assert all(k in values for k in keys)
            assert not sheet.findall('.//{*}f')
            assert all(x not in values for x in ('localProof','file://','test-digest','sentinel'))
            if i==6:assert ('历史' in values)==(name=='history')
        print(name,'7 tabs PASS IDs, history, references, numeric text and privacy')
