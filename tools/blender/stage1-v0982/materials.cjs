// npm install sharp ; node tools/materials.cjs
const sharp=require('sharp'), path=require('node:path');
const out=path.join(__dirname,'..','textures');
const mod=(a,n)=>((a%n)+n)%n, frac=x=>x-Math.floor(x),sat=x=>Math.min(1,Math.max(0,x));
const hash=(x,y)=>{let a=Math.imul(x,19349663)^Math.imul(y,73856093);a=Math.imul(a^(a>>>13),0x45d9f3b);a=Math.imul(a^(a>>>16),0x45d9f3b);return ((a^(a>>>16))>>>0)/4294967296};
function noise(u,v,n,m=n){
 const x=u*n,y=v*m,i=Math.floor(x),j=Math.floor(y),f=frac(x),g=frac(y);
 const h=(dx,dy)=>hash(mod(i+dx,n),mod(j+dy,m))-.5;
 return (1-g)*((1-f)*h(0,0)+f*h(1,0))+g*((1-f)*h(0,1)+f*h(1,1))
}
const mix=(a,b,t)=>a.map((c,i)=>c+(b[i]-c)*sat(t)),shade=(a,k)=>a.map(c=>c+k);
async function paint(name,n,f,rgba=false) {
 const channels=rgba?4:3,b=Buffer.alloc(n*n*channels);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const u=(x+.5)/n,v=(y+.5)/n;
 const c=f(u,v,hash(x,y)-.5);
 for(let i=0;i<channels;i++)b[(y*n+x)*channels+i]=Math.round(255*sat(c[i]/255))}
 await sharp(b,{raw:{width:n,height:n,channels}}).webp({quality:88,alphaQuality:94}).toFile(path.join(out,name+'.webp'))
}
function stone(name,n,nx,ny,w,color,seam,amount,shift){
 return paint(name,n,(u,v,p)=>{
 const rough=noise(u,v,80), r=noise(u,v,32), q=noise(u,v,6);
 const y=(v+rough*w/n*.55)*ny,j=Math.floor(y), x=(u+r*w/n*.37)*nx+(j%2?shift:0),i=Math.floor(x);
 const a=hash(mod(i,nx)+5,mod(j,ny)+24)-.5;
 const left=Math.min(frac(x)*n/nx,frac(y)*n/ny),right=Math.min((1-frac(x))*n/nx,(1-frac(y))*n/ny), d=Math.min(left,right);
 const c=shade(color,amount*a+q*18+r*13+rough*18+p*21+(left<right?10:-14)*sat((w+1.6-d)/1.4));
 return mix(shade(seam,r*16+p*18),c,(d-w+.45)*1.6)
 })
}
(async()=>{
 await stone('promenade',1024,6,9,1.35,[195,179,161],[125,114,106],19,.5);
 await stone('brick',512,8,20,1.35,[169,82,57],[187,146,117],43,.5);
 await stone('limestone',512,4,7,1.25,[187,176,154],[113,101,85],26,.5);
 await paint('tile',512,(u,v,p)=>{
 const i=Math.floor(u*16),j=Math.floor(v*12);
 const x=frac(u*16), y=frac(v*12);
 return shade([175,71,42],(hash(i,j)-.5)*29+16*Math.sin(x*6.283)-42*sat((.1-y)*12)-25*sat((.08-x)*12)+p*16+noise(u,v,30)*13)
 });
 await paint('turf',512,(u,v,p)=>mix([73,99,49],[153,164,76],.48+.55*noise(u,v,5)+.46*noise(u,v,16)+.45*noise(u,v,69)+.5*noise(u,v,211,95)+p*.36));
 await paint('river-normal',256,(u,v)=>{
 const h=(x,y)=>noise(x,y,5,21)+noise(x,y,12,47)*.44+noise(x,y,32,89)*.21;
 const x=(h(u-.004,v)-h(u+.004,v))*3,y=(h(u,v-.004)-h(u,v+.004))*1.6;
 const n=127/Math.hypot(x,y,1);return [128+x*n,128+y*n,128+n]});
 await paint('canopy-shadow',256,(u,v,p)=>{
 const r=Math.hypot(2*u-1,2*v-1);return [12,22,32,135*sat(2.5*(.92-r)+noise(u,v,8)+noise(u,v,19)*1.12+noise(u,v,44)*.47)*sat((.99-r)*10)]},true);
 await paint('flare',128,(u,v)=>{const r=Math.hypot(2*u-1,2*v-1);return [255,255,255,255*sat((1-r)*1.3)*Math.exp(-r*r*5)]},true);
 await paint('beam',64,(u,v)=>[255,255,255,255*Math.exp(-Math.abs(v-.5)*12)*sat(Math.min(u,1-u)*18)],true);
 await paint('scorch',128,(u,v,p)=>{const r=Math.hypot(2*u-1,2*v-1);return [36,26,21,170*sat((.79-r+noise(u,v,12)*.28)*3+p*.12)*sat((.99-r)*10)]},true);
})();
