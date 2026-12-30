import xml.etree.ElementTree as ET
from pathlib import Path
r=ET.parse(Path(__file__).resolve().parents[2]/'assets/world/krakow/osm-source.osm').getroot()
for n in r.findall('relation'):
 t={v.attrib['k']:v.attrib['v'] for v in n.findall('tag')}
 if t.get('natural')=='water' or t.get('water')=='river':
  print(n.attrib['id'],t.get('name'),len(n.findall('member')))
