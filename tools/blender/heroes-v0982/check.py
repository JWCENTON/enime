from glb import *
from pathlib import Path
for hero in ['kai','nova']:
 d,b=read(Path(__file__).parent/(hero+'-walk.glb'))
 clip=d['animations'][0];nodes=d['nodes'];tracks={}
 for ch in clip['channels']:
  target=ch['target'];sam=clip['samplers'][ch['sampler']]
  arr=get(d,b,sam['output']);assert np.allclose(arr[0],arr[-1],atol=1e-6)
  tracks[nodes[target['node']]['name'],target['path']]=arr
 root=tracks['root','translation']
 angle=lambda j: 2*np.arcsin(tracks[j,'rotation'][:,0])
 y=[];z=[]
 for l in ['L','R']:
  a=angle('thigh'+l);c=a+angle('shin'+l);q=c+angle('ankle'+l)
  sole=root[:,1]-.423*(np.cos(a)+np.cos(c))-.026*np.cos(q)-np.maximum(.175*np.sin(q),-.083*np.sin(q))
  y.append(sole);z.append(-.423*(np.sin(a)+np.sin(c)))
 assert np.abs(np.min(y,axis=0)).max()<.001
 assert np.max(np.abs(np.diff(z[1][:27])+1.56/50))<.001
 print(hero,'max sole error mm',np.abs(np.min(y,axis=0)).max()*1000)
