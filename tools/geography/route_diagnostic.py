import json,math,base64
from pathlib import Path
root=Path(__file__).resolve().parents[2];data=root/'assets/world/krakow';route=json.loads((data/'wawel-route.json').read_text());terrain=json.loads((data/'wawel-terrain.json').read_text())
angle=math.radians((19.93210-19)*math.sin(math.radians(50.05265)));c=math.cos(angle);s=math.sin(angle)
def pixel(x,z):
 e=terrain['origin'][0]-c*z+s*x;n=terrain['origin'][1]-s*z-c*x;return ((e-566550)*2,(243550-n)*2)
points=' '.join(f'{x:.2f},{y:.2f}' for x,y in (pixel(*p) for p in route['points']))
img=base64.b64encode((data/'wawel-ortho.png').read_bytes()).decode()
svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1100" viewBox="0 0 1400 1100"><image href="data:image/png;base64,{img}" width="1400" height="1100"/><polyline points="{points}" fill="none" stroke="#092934" stroke-width="12" stroke-linejoin="round"/><polyline points="{points}" fill="none" stroke="#47edff" stroke-width="6" stroke-linejoin="round"/>'
for a in route['anchors']:
 lat,lon=a['actual'];x=-(lat-50.05265)*111195;z=-(lon-19.93210)*111195*math.cos(math.radians(50.05265));px,py=pixel(x,z)
 svg+=f'<circle cx="{px}" cy="{py}" r="12" fill="#ffda59" stroke="#13323e" stroke-width="4"/><text x="{px+18}" y="{py-12}" font-family="Arial" font-size="24" fill="white" stroke="#13323e" stroke-width="4" paint-order="stroke">{a["name"]}</text>'
svg+='<rect x="15" y="15" width="300" height="54" rx="8" fill="#102b3c"/><text x="30" y="38" fill="white" font-size="17" font-family="Arial">ENIME · trasa piesza OSM</text><text x="30" y="58" fill="#81e9f4" font-size="12" font-family="Arial">GUGiK ORTO / © OpenStreetMap contributors</text></svg>'
(root/'artifacts/v0.9.2/screenshots/route-diagnostic.svg').write_text(svg,encoding='utf8')
