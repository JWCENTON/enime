import xml.etree.ElementTree as ET, math, json, subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
DATA=ROOT/'assets/world/krakow'
nodes={}; roads={}; buildings={}
for src in DATA.glob('*source.osm'):
    tree=ET.parse(src).getroot()
    nodes.update({n.attrib['id']:(float(n.attrib['lat']),float(n.attrib['lon'])) for n in tree.findall('node')})
    for w in tree.findall('way'):
        tags={t.attrib['k']:t.attrib['v'] for t in w.findall('tag')};refs=[n.attrib['ref'] for n in w.findall('nd')]
        if len(refs)<2:continue
        row=(refs,tags)
        if 'building' in tags:buildings[w.attrib['id']]=row
        elif 'highway' in tags and tags['highway'] not in ('steps','corridor','construction','proposed'):roads[w.attrib['id']]=row
anchors=[
 ('Bulwar Czerwieński',50.0525,19.9315,['Bulwar Czerwieński']),
 ('Smocza Jama',50.0534,19.9335,['Bulwar Czerwieński','Powiśle']),
 ('Podzamcze',50.0545,19.9351,['Podzamcze']),
 ('Planty przy Wawelu',50.0556,19.9364,['świętej Gertrudy','Straszewskiego','Planty']),
 ('Grodzka',50.0565,19.9372,['Grodzka']),
 ('Plac Wszystkich Świętych',50.0582,19.9373,['plac Wszystkich Świętych','Grodzka']),
 ('Grodzka przy Rynku',50.0597,19.9374,['Grodzka']),
 ('Rynek Główny',50.0616,19.9372,['Rynek Główny','Sienna','Szewska']),
 ('Floriańska',50.0633,19.9391,['Floriańska']),
 ('Barbakan',50.0653,19.9410,['Basztowa','Floriańska']),
 ('Plac Matejki',50.0665,19.9416,['plac Jana Matejki','Warszawska']),
 ('Warszawska',50.0687,19.9428,['Warszawska']),
 ('Aleja 29 Listopada',50.0750,19.9450,['aleja 29 Listopada','Aleja 29 Listopada']),
 ('Prądnik Czerwony',50.0860,19.9500,['aleja 29 Listopada','Nuszkiewicza','Lublańska']),
 ('Wylot na Węgrzce',50.1090,19.9570,['aleja 29 Listopada','Warszawska','Krakowska'])
]
out=[]
for idx,(name,lat,lon,names) in enumerate(anchors):
    def xy(ref):
        a,b=nodes[ref];return [(b-lon)*111195*math.cos(math.radians(lat)), -(a-lat)*111195]
    def distance(ref):
        x,z=xy(ref);return math.hypot(x,z)
    eligible=[(refs,tags) for refs,tags in roads.values() if all(r in nodes for r in refs) and min(distance(r) for r in refs)<350]
    named=[r for r in eligible if r[1].get('name','').lower() in [n.lower() for n in names]]
    chosen=min(named or eligible,key=lambda r:min(distance(n) for n in r[0]))
    refs=list(chosen[0])
    if xy(refs[-1])[1]>xy(refs[0])[1]:refs.reverse()
    def length(r):return sum(math.dist(xy(a),xy(b)) for a,b in zip(r,r[1:]))
    used={tuple(chosen[0])}
    while length(refs)<185:
        candidates=[]
        for r,t in eligible:
            if tuple(r) in used:continue
            if refs[-1]==r[0]:candidates.append((r,t,False))
            elif refs[-1]==r[-1]:candidates.append((r,t,True))
        if not candidates:break
        r,t,rev=min(candidates,key=lambda v:0 if v[1].get('name')==chosen[1].get('name') else 1)
        used.add(tuple(r));refs.extend((list(reversed(r)) if rev else r)[1:])
    points=[xy(r) for r in refs]
    if len(points)<2:raise ValueError(name)
    nearby=[]
    for bid,(r,t) in buildings.items():
        if len(r)<4 or r[0]!=r[-1] or not all(n in nodes for n in r):continue
        p=[xy(n) for n in r]
        if not any(math.hypot(x,z)<150 for x,z in p):continue
        try:h=float(t.get('height',float(t.get('building:levels',3))*3.2))
        except ValueError:h=9.6
        nearby.append({'id':bid,'name':t.get('name',''),'points':p,'height':max(3,min(60,h))})
    out.append({'level':idx+1,'name':name,'road':chosen[1].get('name','unnamed OSM way'),'namedMatch':bool(named),'origin':[lat,lon],'route':points,'buildings':nearby,'length':length(refs)})
    print(idx+1,name,chosen[1].get('name'),round(length(refs)),len(nearby),bool(named))
candidate=DATA/'chapter-sectors.candidate.json'
candidate.write_text(json.dumps(out,separators=(',',':'),ensure_ascii=False),encoding='utf8')
subprocess.run(['node', 'tools/geography/validate-routes.mjs', '--strict', '--chapter', str(candidate)], cwd=ROOT, check=True)
candidate.replace(DATA/'chapter-sectors.json')

lengths=json.loads((DATA/'route-lengths.json').read_text())
lengths[1:]=[row['length'] for row in out[1:]]
(DATA/'route-lengths.json').write_text(json.dumps(lengths,separators=(',',':')),encoding='utf8')
