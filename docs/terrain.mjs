import {elements} from './elements.mjs'
import {phase} from './layers.mjs'
import {art} from './world-art.mjs'

// Sample in world coordinates so neighbouring chunks meet without seams.
const noise=new Float32Array(256*256)
let seed=18145
for(let i=0;i<noise.length;i++)noise[i]=((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296-.5
const mix=(a,b,t)=>a+(b-a)*t
function field(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
 const l=i&255,r=(i+1)&255,t=(j&255)<<8,b=((j+1)&255)<<8
 return mix(mix(noise[t+l],noise[t+r],u),mix(noise[b+l],noise[b+r],u),v)
}
const pigments={
 SandStone:0x855334,IgneousRock:0x593d47,Granite:0x67494a,Sand:0x967844,
 SedimentaryRock:0x655137,Dirt:0x624428,Clay:0x735137,Algae:0x4b501d,SlimeMold:0x505425,
 Katairite:0x302131,IronOre:0x702f21,Cuprite:0x884027,Obsidian:0x322c3e,Unobtanium:0x100f17,
 Ice:0x7097a7,DirtyIce:0x6f8564,GoldAmalgam:0x92662b,Coal:0x27252e,Carbon:0x24232b,
 Water:0x327d89,DirtyWater:0x777437,SaltWater:0x547a90,Brine:0x617795,
 Magma:0xef5922,CrudeOil:0x30243a,Petroleum:0xb58323
}
const gases={Oxygen:0x716653,ContaminatedOxygen:0x81744b,CarbonDioxide:0x454044,ChlorineGas:0x757d32,Hydrogen:0x894764,Steam:0x707582}
function rgb(color){return [color>>16&255,color>>8&255,color&255]}
const voidCell={kind:0,rgb:[31,26,36],id:0,height:0}
export function landscape(s,state){
 const cache=new Map(),cells=[],tw=16
 let signature
 function sample(x,y){
  if(x<0||x>=s.w||y<0||y>=s.h)return voidCell
  const i=(s.h-y-1)*s.w+x
  if(cells[i])return cells[i]
  const {id,mass}=s.cell(i),k=elements[id],type=phase(id)
  const kind=!state.enabled.has(type)?0:type==='气体'?1:type==='液体'?2:3
  const color=kind===0?0x1e1926:kind===1?gases[k]||0x685952:pigments[k]||art.phases[k]?.[2]||0x574453
  return cells[i]={kind,id,rgb:rgb(color),k,height:Math.min(1,Math.max(.06,mass/(art.phases[k]?.[1]||1000)))}
 }
 function chunk(cx,cy,scale){
  const key=cx+','+cy+','+scale
  if(cache.has(key))return cache.get(key)
  const el=document.createElement('canvas'),n=(tw+2)*scale
  el.width=el.height=n
  const ctx=el.getContext('2d'),img=ctx.createImageData(n,n),buf=img.data
  const edge=new Uint8Array(n*n),ids=new Int32Array(n*n),kinds=new Uint8Array(n*n)
  let p=0
  for(let j=0;j<n;j++)for(let i=0;i<n;i++,p++){
   const x=cx*tw-1+(i+.5)/scale,y=cy*tw-1+(j+.5)/scale
   const cloud=field(x*.47,y*.53),grain=field(x*8,y*8),vein=field(x*.87,y*.81)
   const X=x+.19*field(x*2,y*2)+.065*grain
   const Y=y+.17*field(x*2+61,y*2)+.06*grain
   const a=Math.floor(X),b=Math.floor(Y)
   let c=sample(a,b)
   if(c.kind===2&&sample(a,b-1).kind!==2&&Y-b<1-c.height){
    const up=sample(a,b-1);c=up.kind<=1?up:voidCell
   }
   let [r,g,blue]=c.rgb
   if(c.kind<2){
    // Blend adjacent gases but leave rock and liquid borders sharp.
    const dx=x-Math.floor(x)-.5,dy=y-Math.floor(y)-.5
    const ax=Math.floor(x),ay=Math.floor(y)
    const m=sample(ax+Math.sign(dx),ay),v=sample(ax,ay+Math.sign(dy))
    if(m.kind===1){r=mix(r,m.rgb[0],Math.abs(dx));g=mix(g,m.rgb[1],Math.abs(dx));blue=mix(blue,m.rgb[2],Math.abs(dx))}
    if(v.kind===1){r=mix(r,v.rgb[0],Math.abs(dy));g=mix(g,v.rgb[1],Math.abs(dy));blue=mix(blue,v.rgb[2],Math.abs(dy))}
    const mist=c.kind===1?Math.max(0,cloud*1.7+vein*.65+field(x*2,y*2)*.18-.18):0
    const lum=vein*25+cloud*24+grain*5+field(x*.15,y*.14)*42
    r+=lum-mist*42;g+=lum+mist*76;blue+=lum+mist*86
   }else if(c.kind===2){
    const caustic=cloud*40+field(x*1.6+vein,y*.68)*46+vein*38
    r+=caustic*.67;g+=caustic;blue+=caustic
   }else{
    const line=y*3.5+.36*x+cloud*1.6+vein*1.3+grain*.08
    const crag=field(x*1.3+vein,y*2.2)
    const seam=Math.abs(line-Math.round(line))<.07
    const tone=.82+cloud*.38+vein*.32+crag*.24+grain*.1+(seam?-.16:0)
    r*=tone;g*=tone;blue*=tone
   }
   const q=p*4
   buf[q]=r;buf[q+1]=g;buf[q+2]=blue;buf[q+3]=255
   ids[p]=c.id;kinds[p]=c.kind
  }
  // Two-pass chamfer distance provides a feathered rim along exposed rock.
  edge.fill(255)
  const shading=new Uint8Array(n*n)
  for(let i=0;i<n*n;i++){
   const x=i%n,y=Math.floor(i/n)
   for(const d of [-n,-1,1,n]){
    const j=i+d
    if(j<0||j>=n*n||Math.abs(j%n-x)>1)continue
    if(kinds[i]===3&&kinds[j]!==3)edge[i]=0
    if(kinds[i]===3&&ids[i]!==ids[j])shading[i]=1
    if(kinds[i]===2&&d===-n&&kinds[j]<2)shading[i]=2
   }
   edge[i]=Math.min(edge[i],x?edge[i-1]+1:255,y?edge[i-n]+1:255)
  }
  for(let i=n*n-1;i>=0;i--){
   const x=i%n
   edge[i]=Math.min(edge[i],x<n-1?edge[i+1]+1:255,i+n<n*n?edge[i+n]+1:255)
   const p=i*4
   if(kinds[i]===3){
    const glow=100*Math.max(0,1-edge[i]/(scale*.27))**2
    for(let j=0;j<3;j++)buf[p+j]=shading[i]?buf[p+j]*.28:buf[p+j]+glow*(j===2?.52:1)
   }else if(shading[i]===2){
    for(let h=0;h<scale*.35&&i+h*n<n*n&&kinds[i+h*n]===2;h++){
     for(let j=0;j<3;j++)buf[p+h*n*4+j]+=160*Math.exp(-h*10/scale)
    }
   }
  }
  ctx.putImageData(img,0,0)
  cache.set(key,el)
  if(cache.size>90)cache.delete(cache.keys().next().value)
  return el
 }
 return (ctx,l,r,t,b,z)=>{
  const key=['气体','液体','岩层'].map(k=>+state.enabled.has(k)).join('')
  if(key!==signature){cache.clear();cells.length=0;signature=key}
  if(z<2){
   // Full-world preview keeps the same material colours without allocating detail chunks.
   if(!cache.has('world')){
    const preview=document.createElement('canvas')
    preview.width=s.w;preview.height=s.h
    const d=preview.getContext('2d'),image=d.createImageData(s.w,s.h)
    for(let j=0;j<s.h;j++)for(let i=0;i<s.w;i++){
     const {rgb,kind}=sample(i,j),offset=(j*s.w+i)*4
     const tone=kind===3?.8+field(i*.45,j*.45)*.38:1
     for(let channel=0;channel<3;channel++)image.data[offset+channel]=rgb[channel]*tone
     image.data[offset+3]=255
    }
    d.putImageData(image,0,0);cache.set('world',preview)
   }
   ctx.drawImage(cache.get('world'),0,0)
   return
  }
  ctx.save();ctx.beginPath();ctx.rect(0,0,s.w,s.h);ctx.clip()
  const scale=z<5?3:z<12?7:z<24?14:24
  for(let y=Math.floor(t/tw);y<Math.ceil(b/tw);y++)for(let x=Math.floor(l/tw);x<Math.ceil(r/tw);x++){
   ctx.drawImage(chunk(x,y,scale),scale,scale,tw*scale,tw*scale,x*tw,y*tw,tw+.01,tw+.01)
  }
  ctx.restore()
 }
}
