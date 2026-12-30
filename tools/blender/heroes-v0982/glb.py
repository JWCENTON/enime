import numpy as np, struct,json
def read(path):
 b=open(path,'rb').read();length=struct.unpack_from('<I',b,12)[0]
 return json.loads(b[20:20+length]),bytearray(b[28+length:])
def get(doc,buf,i):
 a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']]
 return np.frombuffer(buf,{5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']],count=a['count']*{'MAT4':16,'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']],offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
def save(doc,buf,path):
 buf.extend(b'\0'*(-len(buf)%4));doc['buffers']=[{'byteLength':len(buf)}]
 raw=json.dumps(doc,separators=(',',':')).encode();raw+=b' '*(-len(raw)%4)
 with open(path,'wb') as f:f.write(struct.pack('<4sIII4s',b'glTF',2,len(raw)+28+len(buf),len(raw),b'JSON')+raw+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
