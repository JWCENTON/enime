import subprocess
import xml.etree.ElementTree as ET,math,heapq,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];DATA=ROOT/'assets/world/krakow';r=ET.parse(DATA/'osm-source.osm').getroot()
nodes={n.attrib['id']:(float(n.attrib['lat']),float(n.attrib['lon'])) for n in r.findall('node')}
origin=(50.05265,19.93210)
def xy(p):return (-(p[0]-origin[0])*111195,-(p[1]-origin[1])*111195*math.cos(math.radians(origin[0])))
graph={};ways={}
for w in r.findall('way'):
    tags={t.attrib['k']:t.attrib['v'] for t in w.findall('tag')};kind=tags.get('highway')
    if kind not in ('footway','path','pedestrian','cycleway','living_street','residential','service','steps','tertiary','secondary'):continue
    refs=[n.attrib['ref'] for n in w.findall('nd') if n.attrib['ref'] in nodes]
    for a,b in zip(refs,refs[1:]):
        if a==b:continue
        d=math.dist(xy(nodes[a]),xy(nodes[b]));cost=d*(1 if kind in ('footway','path','pedestrian','cycleway') else 1.4 if kind=='steps' else 2.5)
        graph.setdefault(a,[]).append((b,cost));graph.setdefault(b,[]).append((a,cost))
        ways[(a,b)]=ways[(b,a)]=tags.get('name',kind)
def nearest(lat,lon):
    p=xy((lat,lon));return min(graph,key=lambda n:math.dist(xy(nodes[n]),p))
def path(a,b):
    heap=[(0,a)];dist={a:0};parent={}
    while heap:
        d,v=heapq.heappop(heap)
        if v==b:break
        if d!=dist[v]:continue
        for n,c in graph[v]:
            nd=d+c
            if nd<dist.get(n,float('inf')):dist[n]=nd;parent[n]=v;heapq.heappush(heap,(nd,n))
    if b not in dist:raise ValueError('No connected OSM path')
    out=[b]
    while out[-1]!=a:out.append(parent[out[-1]])
    return out[::-1]
anchors=[('Dżok',50.0512801,19.9348964),('Smok Wawelski',50.0530165,19.9335881),('Podzamcze',50.0545,19.9351)]
refs=[nearest(lat,lon) for _,lat,lon in anchors];route=path(refs[0],refs[1])+path(refs[1],refs[2])[1:]
clean=[]
for node in route:
    if clean and clean[-1]==node:continue
    if len(clean)>1 and clean[-2]==node:clean.pop()
    else:clean.append(node)
route=clean
points=[xy(nodes[n]) for n in route];length=sum(math.dist(a,b) for a,b in zip(points,points[1:]))
out={'source':'OSM connected pedestrian graph','anchors':[{'name':name,'requested':[lat,lon],'node':n,'actual':nodes[n]} for (name,lat,lon),n in zip(anchors,refs)],'points':points,'length':length,'ways':list(dict.fromkeys(ways[(a,b)] for a,b in zip(route,route[1:])))}
candidate=DATA/'wawel-route.candidate.json'
candidate.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('Route metres',round(length,1),'ways',out['ways'],'anchors',out['anchors'])

subprocess.run(['node','tools/geography/validate-routes.mjs','--strict','--wawel',str(candidate)],cwd=ROOT,check=True)
candidate.replace(DATA/'wawel-route.json')

lengths=json.loads((DATA/'route-lengths.json').read_text())
lengths[0]=length
(DATA/'route-lengths.json').write_text(json.dumps(lengths,separators=(',',':')),encoding='utf8')
