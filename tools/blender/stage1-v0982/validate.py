"""Read-only mesh checks and reproducible game catalog, Python 3.10+."""
from pathlib import Path
import math, struct,json, hashlib
root=Path(__file__).resolve().parent.parent
groups={
'green':'maple maple-low poplar poplar-low hedge flower-trough sedge limestone-bank',
'river':'terrace-edge bank-steps mooring quay-480 post bike-stand river-launch plaquette',
'castle':'brick-watchtower chimney dormer golden-cupola side-arch tenement-1 tenement-2 buttress flag-pl',
'combat':'beacon-cyan beacon-amber shard-0 shard-1 shard-2'}
items={name:group for group,ns in groups.items() for name in ns.split()}
assert set(items)=={p.stem for p in (root/'models').glob('*.glb')}
def collider(name):
    if name.startswith('shard-') or name in ('chimney','dormer','golden-cupola','sedge','river-launch'):return 'none'
    if name.startswith(('maple','poplar')):return 'trunk-and-crown'
    if name=='side-arch':return 'two-piers-plus-lintel'
    if name in ('mooring','post','flag-pl','plaquette'):return 'cylinder'
    return 'oriented-box'
def common(p):return dict(path=p.relative_to(root).as_posix(),bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest())
models={}
for name,group in items.items():
    p=root/'models'/(name+'.glb')
    raw=p.read_bytes()
    magic,v,size,l,kind=struct.unpack_from('<4sIII4s',raw)
    assert magic==b'glTF' and v==2 and size==len(raw) and kind==b'JSON'
    d=json.loads(raw[20:20+l]);buf=raw[28+l:]
    assert len(d['meshes'])==1 and len(d['meshes'][0]['primitives'])==1
    assert 'uri' not in d['buffers'][0]
    prim=d['meshes'][0]['primitives'][0]
    assert prim.get('mode',4)==4
    def read(i):
        a=d['accessors'][i];view=d['bufferViews'][a['bufferView']]
        fmt='<'+str({'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']])+{5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']]
        start=view.get('byteOffset',0)+a.get('byteOffset',0)
        return [struct.unpack_from(fmt,buf,start+j*view.get('byteStride',struct.calcsize(fmt))) for j in range(a['count'])]
    pts=read(prim['attributes']['POSITION'])
    for attr in ['COLOR_0','NORMAL','POSITION']:
        values=read(prim['attributes'][attr]);assert len(values)==len(pts)
        assert all(math.isfinite(x) for pt in values for x in pt)
    idx=[x[0] for x in read(prim['indices'])]
    assert len(idx)%3==0 and 0<=min(idx)<=max(idx)<len(pts)
    for i in range(0,len(idx),3):
        a,b,c=(pts[k] for k in idx[i:i+3])
        u=[x-y for x,y in zip(b,a)];w=[x-y for x,y in zip(c,a)]
        assert sum((u[j]*w[j-1]-w[j]*u[j-1])**2 for j in range(3))>1e-19,name
    lo=[round(min(x),4) for x in zip(*pts)];hi=[round(max(x),4) for x in zip(*pts)]
    models[name]=dict(**common(p),group=group,triangles=len(idx)//3,min=lo,max=hi,extent=[round(y-x,4) for x,y in zip(lo,hi)],collisionHint=collider(name))
for tree in ('maple','poplar'):
    models[tree]['lod']=tree+'-low'
    assert models[tree]['triangles']>models[tree+'-low']['triangles']
textures={}
for name,role,period in [('brick','sRGB',2.4),('tile','sRGB',2.4),('limestone','sRGB',2.4),('turf','sRGB',4),('promenade','sRGB',4.2),('river-normal','linear',5),('beam','alpha',0),('flare','alpha',0),('canopy-shadow','alpha',0),('scorch','alpha',0)]:
    p=root/'textures'/(name+'.webp');assert p.read_bytes()[8:12]==b'WEBP'
    textures[name]=dict(**common(p),role=role,periodMeters=period)
(root/'manifest.json').write_text(json.dumps(dict(units='m',up='+Y',front='+Z',models=models,textures=textures),indent=2))
for group in [models,textures]:print(len(group),sum(x['bytes'] for x in group.values()))
print([(k,v['triangles']) for k,v in models.items()])
