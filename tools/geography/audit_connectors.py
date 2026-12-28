import json, math, heapq, xml.etree.ElementTree as ET
from pathlib import Path
root=Path('assets/world/krakow'); nodes={}; ways={}
for source in root.glob('*source.osm'):
    tree=ET.parse(source).getroot()
    nodes.update({n.attrib['id']:(float(n.attrib['lat']),float(n.attrib['lon'])) for n in tree.findall('node')})
    for w in tree.findall('way'):
        t={v.attrib['k']:v.attrib['v'] for v in w.findall('tag')}; r=[n.attrib['ref'] for n in w.findall('nd')]
        if t.get('highway') in {'footway','path','pedestrian','cycleway','living_street','residential','service','tertiary','secondary','primary','unclassified'} and not any(t.get(k) in {'no','private'} for k in ('access','foot')) and t.get('indoor')!='yes' and t.get('covered')!='yes' and t.get('tunnel','no')=='no':ways[w.attrib['id']]=(r,t)
def metric(a,b):return math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*math.cos(math.radians(a[0])))
graph={}
for refs,t in ways.values():
    for a,b in zip(refs,refs[1:]):
        if a not in nodes or b not in nodes:continue
        cost=metric(nodes[a],nodes[b]);graph.setdefault(a,[]).append((b,cost));graph.setdefault(b,[]).append((a,cost))
def nearest(p):return min(graph,key=lambda n:metric(p,nodes[n]))
def search(a,b):
    q=[(0,a)];dist={a:0};parent={}
    while q:
        cost,n=heapq.heappop(q)
        if n==b:
            path=[b]
            while path[-1]!=a:path.append(parent[path[-1]])
            return cost,path[::-1]
        if cost!=dist[n]:continue
        for v,d in graph[n]:
            s=cost+d
            if s<dist.get(v,math.inf):dist[v]=s;parent[v]=n;heapq.heappush(q,(s,v))
    return None,[]
chap=json.loads((root/'chapter-sectors.json').read_text());first=json.loads((root/'wawel-route.json').read_text());orig=json.loads((root/'sector.json').read_text())['origin']
def decode(point,origin,wawel=False):
    x,z=point
    return (origin[0]-(x if wawel else z)/111195,origin[1]+(-z if wawel else x)/(111195*math.cos(math.radians(origin[0]))))
end=decode(first['points'][-1],orig,True)
result=[]
for row in chap[1:]:
    start=decode(row['route'][0],row['origin']);a,b=nearest(end),nearest(start);cost,path=search(a,b)
    result.append({'from':row['level']-1,'to':row['level'],'directMeters':metric(end,start),'networkMeters':cost,'snapStartMeters':metric(end,nodes[a]),'snapEndMeters':metric(start,nodes[b]),'path':[nodes[n] for n in path]})
    end=decode(row['route'][-1],row['origin'])
Path('artifacts/v0.9.6/route-connectors.json').write_text(json.dumps(result,indent=2));print([(r['from'],r['to'],round(r['directMeters']),r['networkMeters'] and round(r['networkMeters']),round(r['snapStartMeters'],2),round(r['snapEndMeters'],2)) for r in result])
