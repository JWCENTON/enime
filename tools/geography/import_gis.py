"""Optional GIS import for externally delivered GeoTIFF/LAZ data.
Requires rasterio for rasters and laspy[lazrs] for compressed point clouds.
Produces local projected points; the game consumes generated assets offline.
"""
import argparse,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);p.add_argument('--stride',type=int,default=5);a=p.parse_args()
if a.stride<1:raise ValueError('Stride must be positive')
if a.source.suffix.lower() in ('.tif','.tiff'):
    import rasterio
    with rasterio.open(a.source) as d:
        values=d.read(1,masked=True);points=[]
        for y in range(0,d.height,a.stride):
            for x in range(0,d.width,a.stride):
                if not values.mask[y,x] if hasattr(values.mask,'__len__') else not values.mask:
                    east,north=d.xy(y,x);points.append([east,north,float(values[y,x])])
        output={'crs':str(d.crs),'kind':'raster','source':a.source.name,'points':points}
elif a.source.suffix.lower() in ('.laz','.las'):
    import laspy
    with laspy.open(a.source) as data:
        points=[]
        for batch in data.chunk_iterator(100000):
            for n in range(0,len(batch),a.stride):points.append([float(batch.x[n]),float(batch.y[n]),float(batch.z[n])])
        output={'crs':str(data.header.parse_crs()),'kind':'point-cloud','source':a.source.name,'points':points}
else:raise ValueError('Expected GeoTIFF, LAS or LAZ')
a.output.write_text(json.dumps(output,separators=(',',':')))
