import bpy, struct, json, math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];DATA=ROOT/'assets/world/krakow'
# Read uncompressed, single-band Float32 GeoTIFF distributed by the GUGiK WCS.
def read_tiff(path):
    raw=path.read_bytes();endian='<' if raw[:2]==b'II' else '>'
    if struct.unpack_from(endian+'H',raw,2)[0]!=42:raise ValueError('Not TIFF')
    off=struct.unpack_from(endian+'I',raw,4)[0];count=struct.unpack_from(endian+'H',raw,off)[0];tags={}
    types={1:'B',2:'c',3:'H',4:'I',11:'f',12:'d'}
    for i in range(count):
        pos=off+2+i*12;tag,kind,n=struct.unpack_from(endian+'HHI',raw,pos)
        if kind not in types:continue
        fmt=endian+types[kind]*n;length=struct.calcsize(fmt);offset=pos+8 if length<=4 else struct.unpack_from(endian+'I',raw,pos+8)[0];tags[tag]=struct.unpack_from(fmt,raw,offset)
    return raw,endian,tags
raw,endian,t=read_tiff(DATA/'wawel-nmt.tif')
w,h=t[256][0],t[257][0]
assert t[259][0]==1 and t[258][0]==32
pixels=[]
for offset,length in zip(t[273],t[279]):pixels.extend(struct.unpack_from(endian+'f'*(length//4),raw,offset))
assert len(pixels)>=w*h
scale=t[33550];tie=t[33922];print('NMT',w,h,'pixel scale',scale,'tiepoint',tie,'range',min(pixels),max(pixels))
# Local map axes: x=-north, z=-east. Approximate grid convergence corrected.
def epsg2180(lat,lon):
    a=6378137;f=1/298.257222101;e=f*(2-f);p=math.radians(lat);l=math.radians(lon-19);k=.9993
    N=a/math.sqrt(1-e*math.sin(p)**2);T=math.tan(p)**2;C=e/(1-e)*math.cos(p)**2;A=math.cos(p)*l
    M=a*((1-e/4-3*e**2/64-5*e**3/256)*p-(3*e/8+3*e**2/32+45*e**3/1024)*math.sin(2*p)+(15*e**2/256+45*e**3/1024)*math.sin(4*p)-35*e**3/3072*math.sin(6*p))
    return k*N*(A+(1-T+C)*A**3/6)+500000,k*(M+N*math.tan(p)*(A**2/2+(5-T+9*C+4*C*C)*A**4/24))-5300000
origin=epsg2180(50.05265,19.93210);center=epsg2180(50.0530141,19.9348031);print('origin EPSG2180',origin,'reference',center)
valid=[p for p in pixels if math.isfinite(p) and 100<p<400];baseline=min(valid)
step=2;sw=(w+step-1)//step;sh=(h+step-1)//step
values=[round((pixels[y*w+x] if 100<pixels[y*w+x]<400 else baseline)-baseline,2) for y in range(0,h,step) for x in range(0,w,step)]
out={'width':sw,'height':sh,'stepX':scale[0]*step,'stepY':scale[1]*step,'west':tie[3]+scale[0]*.5,'north':tie[4]-scale[1]*.5,'origin':origin,'baseline':baseline,'values':values,'source':'GUGiK NMT PL-KRON86-NH TIFF EPSG:2180'}
(DATA/'wawel-terrain.json').write_text(json.dumps(out,separators=(',',':')))
# Convert uncompressed RGB TIFF strips into a browser-compatible PNG without external libraries.
import zlib
rgb,order,meta=read_tiff(DATA/'wawel-ortho.tif')
ow,oh=meta[256][0],meta[257][0]
assert meta[259][0]==1 and meta[277][0]==3
data=b''.join(rgb[offset:offset+length] for offset,length in zip(meta[273],meta[279]))
scan=b''.join(b'\x00'+data[y*ow*3:(y+1)*ow*3] for y in range(oh))
def chunk(name,data):return struct.pack('>I',len(data))+name+data+struct.pack('>I',zlib.crc32(name+data)&0xffffffff)
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',ow,oh,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(scan,6))+chunk(b'IEND',b'')
(DATA/'wawel-ortho.png').write_bytes(png)
print('Ortho PNG',ow,oh,'GeoTIFF tiepoint',meta[33922],'scale',meta[33550])

water=[]
for y in range(sh):
    for x in range(sw):
        e=out['west']+x*out['stepX'];n=out['north']-y*out['stepY'];px=max(0,min(ow-1,int((e-566550)/.5)));py=max(0,min(oh-1,int((243550-n)/.5)));r,g,b=data[(py*ow+px)*3:(py*ow+px)*3+3]
        water.append(int(values[y*sw+x]<2.5 and 45<(r+g+b)/3<115 and max(r,g,b)-min(r,g,b)<19))
out['water']=water
(DATA/'wawel-terrain.json').write_text(json.dumps(out,separators=(',',':')))
print('Water mask cells',sum(water))
