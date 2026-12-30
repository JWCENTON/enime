import fs from 'node:fs';
const source='assets/world/krakow/osm-source.osm';
const xml=fs.readFileSync(source,'utf8');
const relation=xml.match(/<relation id="6080041"[^>]*>[\s\S]*?<\/relation>/)?.[0];
if(!relation)throw Error('Missing OSM river area relation');
const nodes=new Map([...xml.matchAll(/<node id="(\d+)"[^>]*lat="([^"]+)" lon="([^"]+)"/g)].map(m=>[m[1],[Number(m[2]),Number(m[3])]]));
const points=id=>{
 const way=xml.match(new RegExp('<way id="'+id+'"[^>]*>[\\s\\S]*?<\\/way>'))?.[0];
 if(!way)return undefined;
 const p=[...way.matchAll(/<nd ref="(\d+)"/g)].map(m=>nodes.get(m[1]));
 if(p.some(v=>!v)||p.length<3||p[0]!==p.at(-1))throw Error('Incomplete river ring '+id);
 return p.map(([lat,lon])=>[-(lat-50.05265)*111195,-(lon-19.93210)*111195*Math.cos(50.05265*Math.PI/180)]);
};
const members=[...relation.matchAll(/<member type="way" ref="(\d+)" role="([^"]+)"/g)].map(m=>({id:m[1],role:m[2],points:points(m[1])}));
const outer=members.filter(m=>m.role==='outer'&&m.points).map(m=>m.points);
if(outer.length!==1)throw Error('Expected one complete outer polygon');
const holes=members.filter(m=>m.role==='inner'&&m.points).map(m=>m.points);
const result={source:'© OpenStreetMap contributors, ODbL 1.0; relation 6080041',outer:outer[0],holes,unavailableMembers:members.filter(m=>!m.points).map(m=>m.id)};
fs.writeFileSync('assets/world/krakow/wawel-river-area.json',JSON.stringify(result));console.log(outer[0].length, result.unavailableMembers);
