import xml.etree.ElementTree as ET,json,math
from pathlib import Path
DATA=Path(__file__).resolve().parents[2]/'assets/world/krakow';root=ET.parse(DATA/'osm-source.osm').getroot()
out=[]
for n in root.findall('node'):
 t={v.attrib['k']:v.attrib['v'] for v in n.findall('tag')};kind='tree' if t.get('natural')=='tree' else t.get('amenity') if t.get('amenity') in ('bench','waste_basket','bicycle_parking') else 'lamp' if t.get('highway')=='street_lamp' else 'landmark' if t.get('name') in ('Smok Wawelski','Pies Dżok','Smocza Jama') else None
 if not kind:continue
 lat,lon=float(n.attrib['lat']),float(n.attrib['lon'])
 if not(50.049<lat<50.057 and 19.930<lon<19.941):continue
 out.append({'kind':kind,'name':t.get('name',''),'x':-(lat-50.05265)*111195,'z':-(lon-19.93210)*111195*math.cos(math.radians(50.05265))})
(DATA/'wawel-poi.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('Mapped street objects',len(out))
