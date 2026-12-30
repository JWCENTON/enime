import xml.etree.ElementTree as ET
from pathlib import Path
src=Path(__file__).resolve().parents[2]/'assets/world/krakow/osm-source.osm'
r=ET.parse(src).getroot()
for n in r.findall('node'):
 t={x.attrib['k']:x.attrib['v'] for x in n.findall('tag')}
 name=t.get('name','')
 if any(s.lower() in name.lower() for s in ['Dżok','Smok Wawelski','Smocza Jama','Przystań Wawel','Baszta Sandomierska']): print(name,n.attrib['lat'],n.attrib['lon'])
