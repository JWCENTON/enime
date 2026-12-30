from glb import *
from math import *
from pathlib import Path
out=Path(__file__).parent
ink='19202C';mid='323745';black='0F141D';steel='757B87';silver='D1C8BC';white='F6EFE3';skin='B97150'
def rgba(h):return [round(255*(int(h[j:j+2],16)/255)**2.2) for j in (0,2,4)]+[255]
def joint(name,parent,x,y,z):
 ix[name]=len(nodes);origin[name]=np.array([x,y,z])
 node=dict(name=name,translation=(origin[name]-origin.get(parent,np.zeros(3))).tolist())
 if parent:nodes[ix[parent]].setdefault('children',[]).append(ix[name])
 nodes.append(node)
def part(j,col,pts,faces):
 offset=len(V)
 for p in pts:V.append(p);C.append(rgba(col));J.append([ix[j],0,0,0]);W.append([1.,0,0,0])
 for f in faces:
  for k in range(1,len(f)-1):I.append([offset+f[0],offset+f[k],offset+f[k+1]])
def box(j,c,x,y,z,w,h,d):
 part(j,c,[(x+i*w/2,y+k*h/2,z+l*d/2) for i in [-1,1] for k in [-1,1] for l in [-1,1]],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
def tube(j,c,a,b,r,t=None,n=7):
 a,b=np.array(a),np.array(b);d=b-a;d=d/np.linalg.norm(d)
 u=np.cross(d,[1,0,0] if abs(d[0])<.9 else [0,1,0]);u=u/np.linalg.norm(u);v=np.cross(d,u)
 part(j,c,[p+rad*(u*cos(i*tau/n)+v*sin(i*tau/n)) for p,rad in [(a,r),(b,t or r)] for i in range(n)], [list(range(n))[::-1],list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
def form(j,c,x,z,rows,n=12):
 pts=[];f=[]
 for k,row in enumerate(rows):
  y,w,d,*off=row
  for i in range(n):
   a=tau*i/n;pts.append((x+w*cos(a),y,z+d*sin(a)+(off[0] if off else 0)))
   if k:
    p=(k-1)*n+i;q=(k-1)*n+(i+1)%n;f.append((p,p+n,q+n,q))
 f+=[list(range(n)),list(range(len(pts)-n,len(pts)))[::-1]]
 part(j,c,pts,f)
def oval(j,c,x,y,z,w,h,d,n=10):
 form(j,c,x,z,[(y+h*sin(a),w*cos(a),d*cos(a)) for a in [-1.4,-.78,0,.78,1.4]],n)
def sculpt(nova):
 global ax,tint
 ax=.202 if nova else .226;tint='BF69FC' if nova else '14DFEC'
 joint('root',None,0,.872,0);joint('spine','root',0,1,0);joint('head','spine',0,1.484,0)
 if nova:joint('tail','head',0,1.647,-.097)
 for s,l in [(-1,'R'),(1,'L')]:
  joint('thigh'+l,'root',s*.095,.872,0);joint('shin'+l,'thigh'+l,s*.095,.449,0);joint('ankle'+l,'shin'+l,s*.095,.026,0)
  joint('upper'+l,'spine',s*ax,1.39,0);joint('lower'+l,'upper'+l,s*ax,1.107,0);joint('hand'+l,'lower'+l,s*ax,.855,0)
 joint('Grip_R','handR',-ax,.795,0)
 oval('root',ink,0,.896,0,.183,.126,.12)
 form('spine',mid,0,0,[(.903,.165,.118),(1.01,.148 if nova else .165,.105),(1.15,.146 if nova else .18,.097),(1.315,.192 if nova else .217,.132,.013),(1.4,ax,.105),(1.45,.113,.087)],16)
 form('spine',ink,0,0,[(1.44,.102,.086),(1.503,.1,.082)])
 form('root',black,0,0,[(.943,.183,.132),(1.008,.18,.126)])
 box('root',steel,0,.978,.133,.093,.05,.016)
 for s,l in [(-1,'R'),(1,'L')]:
  x=s*.095;t='thigh'+l;k='shin'+l;f='ankle'+l
  form(t,mid,x,0,[(.412,.067,.077),(.54,.075,.09,.014),(.728,.092,.111),(.85,.098,.112),(.907,.085,.098)])
  for y,w in [(.641,.086),(.766,.098)]:form(t,black,x,0,[(y,w,.112),(y+.026,w,.115)])
  box(t,ink,x+s*.096,.707,0,.043,.144,.105)
  box(t,steel,x+s*.12,.733,0,.01,.032,.05)
  oval(k,ink,x,.447,0,.07,.075,.082)
  form(k,ink,x,0,[(.074,.047,.061),(.19,.053,.063),(.333,.068,.084,-.014),(.45,.061,.071)])
  oval(k,steel,x,.431,.067,.053,.067,.028)
  tube(k,tint,(x+s*.064,.367,.005),(x+s*.056,.175,.003),.006)
  form(k,black,x,0,[(.066,.062,.079),(.208,.066,.079),(.23,.071,.085)])
  for y,c in [(.207,tint),(.14,steel)]:form(k,c,x,0,[(y,.071,.085),(y+.009,.071,.085)])
  form(f,black,x,.046,[(0,.066,.129),(.033,.07,.133),(.068,.067,.128),(.09,.059,.079,-.04),(.13,.058,.068,-.04)])
  form(f,mid,x,.046,[(.02,.072,.135),(.034,.072,.135)])
  box('root',ink,s*.14,.981,-.093,.067,.082,.061)
  box('root',steel,s*.14,.994,-.126,.045,.009,.006)
  for sign in [-1,1]:
   tube('spine',black,(s*.156,1.425,sign*.08),(s*.098,1.17,sign*.096),.024)
   tube('spine',tint,(s*.098,1.17,sign*.096),(s*.111,1.007,sign*.087),.008)
   box('spine',steel,s*.13,1.323,sign*.111,.05,.033,.021)
   box('spine',black,s*.13,1.325,sign*.122,.032,.016,.009)
  x=ax*s;u='upper'+l;v='lower'+l;h='hand'+l
  form(u,ink,x,0,[(1.066,.049,.05),(1.202,.059,.067),(1.34,.073,.081),(1.405,.062,.068)])
  oval(u,mid,x,1.386,0,.077,.077,.087)
  form(u,silver,x,0,[(1.349,.088,.096),(1.388,.085,.094),(1.439,.069,.076),(1.461,.032,.03)])
  form(u,steel,x,0,[(1.344,.089,.097),(1.354,.089,.097)])
  if s<0:
   for y,c in [(1.273,'C6193A'),(1.295,white)]:box(u,c,x-.07,y,0,.009,.022,.071)
  oval(v,ink,x,1.102,0,.056,.055,.057)
  form(v,mid,x,0,[(.839,.038,.043),(.982,.054,.064),(1.06,.051,.056),(1.106,.043,.045)])
  form(v,silver,x,0,[(.88,.047,.053),(1.011,.062,.07),(1.044,.056,.059)])
  tube(v,tint,(x+s*.05,.902,0),(x+s*.063,1.012,0),.008)
  oval(h,black,x,.797,0,.041,.067,.045)
  for i in range(4):box(h,mid,x+s*.022,.768+.018*i,.021,.039,.014,.053)
  oval(h,mid,x-s*.033,.814,.024,.021,.043,.021,7)
 for a,b in [((-.06,1.357,-.105),(.004,1.385,-.11)),((.004,1.385,-.11),(.066,1.372,-.102)),((-.02,1.366,-.119),(.028,1.309,-.128)),((0,1.371,-.121),(.048,1.343,-.121))]:tube('spine',white,a,b,.008)
 box('spine',tint,0,1.465,.087,.034,.027,.014)
 form('head',skin,0,0,[(1.454,.061,.06),(1.515,.063,.056),(1.529,.058,.071,.032),(1.577,.088,.095,.013),(1.659,.09,.091),(1.683,.067,.077)],16)
 hair='963E21' if nova else '46281E';strand='D96935' if nova else '72432D'
 oval('head',hair,0,1.635,-.024,.105,.094,.1,14)
 for s in [-1,1]:
  oval('head',skin,s*.09,1.577,.005,.014,.025,.02,7)
  tube('head',hair,(s*.091,1.644,.027),(s*.086,1.583,.047),.021,.009)
  tube('head',black,(s*.023,1.598,.102),(s*.062,1.6,.083),.005)
  oval('head',ink,s*.041,1.586,.097,.012,.005,.005,7)
 oval('head',skin,0,1.566,.105,.012,.018,.014,7)
 for i in range(14):
  a=i*tau/14
  tube('head',strand if i%3==0 else hair,(.073*cos(a),1.68,-.016+.069*sin(a)),(.101*cos(a+.3),1.603+.035*sin(a),-.02+.106*sin(a)),.03,.006)
 if nova:
  oval('head',black,0,1.659,-.106,.045,.042,.049)
  for j in range(7):
   x=(j-3)*.015
   pts=[(x*.5,1.67,-.115),(x,1.685,-.167),(x*1.25,1.57,-.207),(x*.95,1.439,-.224),(x+.031,1.302+.009*j,-.215)]
   for k in range(4):tube('tail',strand if j%3==0 else hair,pts[k],pts[k+1],.027,.023 if k<3 else .004)
 else:
  for j in range(9):tube('head',hair if j%2 else strand,(-.088+.021*j,1.681,.043),(-.067+.018*j,1.714,.079),.031,.007)
def append(values,kind,typ=5126):
 a=np.array(values,dtype={5126:'<f4',5121:'u1',5123:'<u2'}[typ]);buf.extend(b'\0'*(-len(buf)%4))
 views.append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes));buf.extend(a.tobytes())
 desc=dict(bufferView=len(views)-1,componentType=typ,count=len(a),type=kind)
 if kind in ('VEC3','SCALAR'):desc.update(min=a.reshape(len(a),-1).min(0).tolist(),max=a.reshape(len(a),-1).max(0).tolist())
 acc.append(desc);return len(acc)-1
def pose(phase,clip):
 walking=clip.startswith('Walk');idle=clip=='Idle'
 theta=phase*tau;wave=sin(theta)
 hip=.792+.024*(-cos(theta*2)) if walking else .859
 loc={'root':[0,hip,0],'spine':[0,.128+(.799-hip)*.53 if walking else .128,0]};ang={}
 for side,l in [(-1,'R'),(1,'L')]:
  u=(phase+(.5 if side>0 else 0))%1
  t=max(0,(u-.52)/.48)
  z=(.4056-1.56*u) if u<=.52 else -.4056*cos(pi*t)
  lift=.084*sin(pi*t)**2
  if not walking:z=lift=0
  y=hip-.026-lift
  knee=acos(min(1,hypot(y,z)/.846))
  ang['thigh'+l]=-atan2(z,y)-knee
  ang['shin'+l]=2*knee
  ang['ankle'+l]=-ang['thigh'+l]-2*knee+.16*sin(tau*t)*sin(pi*t)**2
  if l=='R' and not idle:
   recoil=.098*sin(pi*phase)**4 if clip=='Shoot' else 0
   ang['upperR']=-1.38-recoil;ang['lowerR']=-.37;ang['handR']=1.75-pi/2-.026
  else:
   ang['upper'+l]=.115+(.4*wave if walking else .019*wave)
   ang['lower'+l]=-.48 if walking else -.29
   ang['hand'+l]=-.06
 ang['spine']=-.11*sin(pi*phase)**2 if clip=='Hit' else .026
 ang['head']=-.026
 if 'tail' in ix:ang['tail']=.08*wave
 return loc,ang
def clip(name,seconds,frames):
 sam=[];channels=[]
 time=append(np.linspace(0,seconds,frames+1),'SCALAR')
 series={}
 for i in range(frames+1):
  loc,ang=pose(i/frames,name)
  for j,xyz in loc.items():series.setdefault((j,'translation'),[]).append(xyz)
  for j,a in ang.items():series.setdefault((j,'rotation'),[]).append([sin(a/2),0,0,cos(a/2)])
 for (j,p),values in series.items():
  if name=='Shoot' and j not in ['upperR','lowerR','handR']:continue
  if name=='Hit' and j!='spine':continue
  channels.append(dict(sampler=len(sam),target=dict(node=ix[j],path=p)))
  sam.append(dict(input=time,output=append(values,'VEC4' if p=='rotation' else 'VEC3'),interpolation='LINEAR'))
 return dict(name=name,samplers=sam,channels=channels)
for hero in ['kai','nova']:
 V,C,J,W,I=[],[],[],[],[];ix={};nodes=[];origin={};acc=[];views=[];buf=bytearray()
 sculpt(hero=='nova')
 pts=np.array(V);tri=np.array(I);normals=np.zeros_like(pts)
 faces=np.cross(pts[tri[:,1]]-pts[tri[:,0]],pts[tri[:,2]]-pts[tri[:,0]])
 for k in range(3):np.add.at(normals,tri[:,k],faces)
 normals/=np.linalg.norm(normals,axis=1)[:,None]
 assert np.isfinite(normals).all()
 attrs=dict(POSITION=append(pts,'VEC3'),NORMAL=append(normals,'VEC3'),COLOR_0=append(C,'VEC4',5121),JOINTS_0=append(J,'VEC4',5121),WEIGHTS_0=append(W,'VEC4'))
 acc[attrs['COLOR_0']]['normalized']=True
 mats=[]
 for p in origin.values():
  a=np.eye(4);a[3,:3]=-p;mats.append(a.flatten())
 rig=dict(inverseBindMatrices=append(mats,'MAT4'),joints=list(range(len(ix))),skeleton=0)
 mesh=dict(primitives=[dict(attributes=attrs,indices=append(tri.flatten(),'SCALAR',5123),material=0)])
 nodes.append(dict(name=hero+'-field',mesh=0,skin=0))
 anim=[clip('WalkFire',1.56/2.2,50),clip('Idle',2,20),clip('Shoot',.16,8),clip('Hit',.26,10)]
 doc=dict(asset=dict(version='2.0',generator='ENIME Heroes'),materials=[dict(name='field',pbrMetallicRoughness=dict(metallicFactor=.15,roughnessFactor=.65))],scene=0,scenes=[dict(nodes=[0,len(nodes)-1])],skins=[rig],animations=anim,nodes=nodes,meshes=[mesh],accessors=acc,bufferViews=views)
 save(doc,buf,out/(hero+'-walk.glb'))
 print(hero,len(I))
