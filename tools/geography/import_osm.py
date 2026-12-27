import xml.etree.ElementTree as ET, json, math
from pathlib import Path
root=Path(__file__).resolve().parents[2]
src=root/'assets/world/krakow/osm-source.osm'
tree=ET.parse(src).getroot()
nodes={n.attrib['id']:(float(n.attrib['lat']),float(n.attrib['lon'])) for n in tree.findall('node')}
origin=(50.05265,19.93210)
def local(lat,lon):return [round(-(lat-origin[0])*111195,2),round(-(lon-origin[1])*111195*math.cos(math.radians(origin[0])),2)]
out={'source':'OpenStreetMap contributors','license':'ODbL-1.0','origin':origin,'buildings':[],'roads':[],'waterways':[]}
for w in tree.findall('way'):
    tags={t.attrib['k']:t.attrib['v'] for t in w.findall('tag')}
    coords=[nodes[n.attrib['ref']] for n in w.findall('nd') if n.attrib['ref'] in nodes]
    if len(coords)<2:continue
    pts=[local(*c) for c in coords]
    if not any(abs(x)<280 and -550<z<180 for x,z in pts):continue
    row={'id':w.attrib['id'],'points':pts,'name':tags.get('name','')}
    if 'building' in tags and len(pts)>=4 and pts[0]==pts[-1]:
        try:height=float(tags.get('height',float(tags.get('building:levels',3))*3.2))
        except ValueError:height=9.6
        row.update(height=max(3,min(60,height)),kind=tags['building']);out['buildings'].append(row)
    elif 'highway' in tags:
        if tags['highway'] in ('footway','path','steps','cycleway','service','pedestrian','residential','tertiary','secondary','primary','unclassified'):
            row['kind']=tags['highway'];out['roads'].append(row)
    elif tags.get('waterway') in ('river','stream') or tags.get('natural')=='water':out['waterways'].append(row)
(root/'assets/world/krakow/sector.json').write_text(json.dumps(out,separators=(',',':')),encoding='utf8')
print({k:len(v) for k,v in out.items() if isinstance(v,list)})
print([(r['name'],r['points'][:2]) for r in out['roads'] if r['name'] and ('Bulwar' in r['name'] or 'Stradom' in r['name'])][:20])
