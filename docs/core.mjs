// KSerialization layout informed by RoboPhred/oni-save-parser (MIT, LICENSE-parser.txt).
const enc=new TextEncoder(), dec=new TextDecoder('utf8',{fatal:true})
export function check(ok,msg='存档结构不匹配，已停止操作'){if(!ok)throw Error(msg)}
export function join(parts){
 const out=new Uint8Array(parts.reduce((n,x)=>n+x.length,0))
 let p=0
 for(const x of parts){out.set(x,p);p+=x.length}
 return out
}
const view=b=>new DataView(b.buffer,b.byteOffset,b.length)
function int(n){const b=new Uint8Array(4);view(b).setInt32(0,n,true);return b}
function str(s){const b=enc.encode(s);return join([int(b.length),b])}
export async function transform(b,zip,format='deflate'){
 const stream=new Blob([b]).stream().pipeThrough(zip?new CompressionStream(format):new DecompressionStream(format))
 const chunks=[];let n=0
 for await(const x of stream){n+=x.length;check(n<=192*1024*1024,'展开数据超过 192 MiB');chunks.push(x)}
 return join(chunks)
}
class Reader{
 constructor(b,p=0,end=b.length){Object.assign(this,{b,p,end,d:view(b)})}
 take(n){const p=this.p;check(n>=0&&(this.p+=n)<=this.end);return p}
 i(){return this.d.getInt32(this.take(4),true)}
 byte(){return this.b[this.take(1)]}
 count(max=100000){const n=this.i();check(n>=0&&n<=max);return n}
 s(){const n=this.i();if(n===-1)return null;check(n<=1048576);return dec.decode(this.b.subarray(this.take(n),this.p))}
 type(depth=0){
  check(depth<16);const a=this.byte(),t=a&63,name=t===0||t===13?this.s():''
  const n=a&128?this.byte():t===17?1:0
  return {t,name,struct:!!(a&64),sub:Array.from({length:n},()=>this.type(depth+1))}
 }
}
const formats=['','Int8','Uint8','Uint8','Int16','Uint16','Int32','Uint32','','','Float32','Float64','','Int32']
const sizes=[0,1,1,1,2,2,4,4,8,8,4,8,0,4,8,8,12,0,0,0,0,0,0,4]
export async function openSave(file){
 check(file.length<96*1024*1024)
 const r=new Reader(file,4),len=r.count(1024*1024)
 r.i();const compressed=r.i();check(compressed===1||compressed===0)
 const info=JSON.parse(dec.decode(file.subarray(r.take(len),r.p)))
 check(info.saveMajorVersion===7,'仅支持第 7 代存档')
 const templates=new Map()
 for(let n=r.count(10000);n--;){
  const name=r.s(),fields=[]
  for(let j=r.count(2048)+r.count(2048);j--;)fields.push([r.s(),r.type()])
  templates.set(name,fields)
 }
 const head=file.slice(0,r.p),body=compressed?await transform(file.subarray(r.p),false):file.slice(r.p)
 return new Save({info,templates,compressed,head},body)
}
export class Save{
 constructor({info,templates,compressed,head},b){
  const r=new Reader(b)
  check(r.s()==='world'&&r.s()==='Klei.SaveFileRoot')
  const w=r.count(4096),h=r.count(4096)
  check(w*h>0&&w*h<=2000000)
  Object.assign(this,{info,templates,compressed,head,b,d:r.d,w,h,objects:[],groups:[]})
  r.i();const streams=[]
  for(let i=r.count(64);i--;){const len=r.count(b.length);r.i();streams.push([r.take(len),len])}
  this.layers=new Map(streams.map(s=>[r.s(),s]))
  let sim=r.p
  while((sim=b.indexOf(83,sim))>=0){
   if(b[sim+1]===73&&b[sim+2]===77&&b[sim+3]===83&&b[sim+4]===65&&b[sim+5]===86&&b[sim+6]===69)break
   ++sim
  }
  check(sim>0,'无法定位 SIMSAVE')
  const end=sim+r.d.getInt32(sim-4,true)
  r.p=sim+8
  const ver=r.i(),sw=r.i(),sh=r.i()
  check(ver===15&&sw===w+2&&sh===h+2&&end-sim===29+sw*sh*36,'只开放已验证的 SIMSAVE 15 布局')
  this.sim=sim+29
  r.p=end;check(r.d.getInt32(r.take(4),true)===0x5641534b&&r.i()===7&&r.i()===info.saveMinorVersion)
  this.start=r.p
  for(let i=r.count(20000);i--;){
   const name=r.s(),n=r.count(),len=r.count(b.length),last=r.p+len,items=[]
   for(let j=0;j<n;j++){
    const obj=this.object(r,name)
    for(const c of obj.parts)c.parents=[last-len-4]
    obj.index=this.objects.length;this.objects.push(obj);items.push(obj)
   }
   check(r.p===last,'对象组长度错误 '+name)
   this.groups.push({name,items})
  }
  this.end=r.p
 }
 object(r,name){
  const start=r.take(41),x=r.d.getFloat32(start,true),y=r.d.getFloat32(start+4,true),parts=[]
  for(let j=r.count(1024);j--;){
   const from=r.p,key=r.s(),len=r.count(r.b.length),p=r.take(len)
   parts.push({key,from,p,end:r.p})
  }
  return {name,x,y,start,end:r.p,parts,part:key=>parts.find(c=>c.key===key)}
 }
 // Walk only length-checked templates. Keep the enclosing length words for variable edits.
 fields(c){
  if(!c)return []
  const r=new Reader(this.b,c.p,c.end),out=[],parents=[...(c.parents||[]),c.p-4]
  const scalar=(path,t)=>{
   const p=r.p
   const v=t===12?r.s():formats[t]?r.d['get'+formats[t]](r.take(sizes[t]),true):undefined
   if(v===undefined){check(sizes[t]);r.take(sizes[t]);return}
   if(v!==null)out.push({path,p,end:r.p,t,v,parents:[...parents]})
  }
  let fuel=180000
  const walk=({t,name,sub,struct},path,inline=false)=>{
   check(--fuel>0&&parents.length<40)
   if(t===12||sizes[t])return scalar(path,t)
   if(t===0&&inline){
    const fields=this.templates.get(name);check(fields)
    for(const [k,type] of fields)walk(type,path+'.'+k)
    return
   }
   const pos=r.p,len=r.i()
   if(len===-1)return
   check(len>=0)
   const count=t>=17&&t<=22&&t!==18?r.i():1
   const end=r.p+len;check(end<=r.end)
   parents.push(pos)
   const mark=out.length
   try{
    if(t===0)walk({t,name},path,true)
    else if(t===18){for(const [j,s] of sub.entries())walk(s,path+'.'+j)}
    else if(count>0){
     check(count<=20000&&sub.length)
     for(let j=sub.length-1;j>=0;j--)
      for(let i=0;i<count;i++)walk(sub[j],path+'['+i+']'+(t===19?j?'.value':'.key':''),t!==19&&sub[j].struct)
    }
    check(r.p===end)
   }catch{out.length=mark;r.p=end}
   parents.pop()
  }
  try{
   if(['MinionModifiers','Klei.AI.Modifiers'].includes(c.key)){
    for(let n=r.count(256);n--;){
     const key=r.s();check(r.i()===4);scalar('状态.'+key,10)
    }
   }else walk({t:0,name:c.key},c.key,true)
   if(c.key==='Storage'){
    for(let n=r.count(5000);n--;){
     const item=this.object(r,r.s()),part=item.part('PrimaryElement')
     if(part)for(const f of this.fields({...part,parents}))out.push({...f,path:'Storage.'+item.name+'['+n+'].'+f.path})
    }
    check(r.p===c.end)
   }
   if(c.key==='Klei.AI.AttributeLevels'){
    const ids=new Map(out.filter(f=>f.path.endsWith('.attributeId')).map(f=>[f.path.split('[')[1].split(']')[0],f.v]))
    for(const f of out)f.path=f.path.replace(/^.*\[(\d+)\]/,(_,i)=>'属性.'+ids.get(i))
   }
   return out
  }catch{return []}
 }
 cell(i){
  check(Number.isInteger(i)&&i>=0&&i<this.w*this.h)
  const j=i%this.w+1+(1+Math.floor(i/this.w))*(this.w+2)
  const p=this.sim+16*j,g=this.sim+16*(this.w+2)*(this.h+2)+8*j
  return {p,g,id:this.d.getInt32(p,true),temp:this.d.getFloat32(p+4,true),mass:this.d.getFloat32(p+8,true),germs:this.d.getInt32(g+4,true)}
 }
 at(o){const x=Math.floor(o.x),y=Math.floor(o.y);check(x>=0&&x<this.w&&y>=0&&y<this.h);return y*this.w+x}
 async bytes(){
  const payload=this.compressed?await transform(this.b,true):this.b
  const result=join([this.head,payload]),test=await openSave(result)
  check(test.b.length===this.b.length&&test.b.every((v,i)=>v===this.b[i]),'导出回读失败')
  return result
 }
}
export function patch(s,edits){
 const lengths=new Map(),ops=[]
 for(const [f,val] of edits){
  const {t,p,end,parents=[]}=f
  let bytes
  if(t==='raw'){bytes=val;check(bytes instanceof Uint8Array)}else if(t===12){
   check(typeof val==='string'&&val.length<=512&&!val.includes('\0'),'文本无效或过长')
   bytes=str(val)
   const delta=bytes.length-(end-p)
   if(delta)for(const at of parents)lengths.set(at,(lengths.get(at)||0)+delta)
  }else{
   const n=Number(val)
   check(val!==''&&Number.isFinite(n)&&formats[t]&&(t!==3||[0,1].includes(n)),'数值无效')
   bytes=new Uint8Array(sizes[t]);view(bytes)['set'+formats[t]](0,n,true)
   const back=view(bytes)['get'+formats[t]](0,true)
   check(Number.isFinite(back)&&(t===10||n===back),'数值超出范围')
  }
  if(t==='raw')for(const at of parents)lengths.set(at,(lengths.get(at)||0)+bytes.length-end+p)
  ops.push({p,bytes,end:end??p+bytes.length})
 }
 for(const [p,d] of lengths)ops.push({p,end:p+4,bytes:int(s.d.getInt32(p,true)+d)})
 ops.sort((a,b)=>a.p-b.p)
 const b=new Uint8Array(s.b.length+ops.reduce((n,o)=>n+o.bytes.length-o.end+o.p,0))
 let from=0,to=0
 for(const {p,end,bytes} of ops){
  check(p>=from&&end<=s.b.length,'重复或越界写入')
  b.set(s.b.subarray(from,p),to);to+=p-from
  b.set(bytes,to);to+=bytes.length;from=end
 }
 b.set(s.b.subarray(from),to)
 return new Save(s,b)
}
export const vacuum=758759285
export function paint(s,cells,options){
 const b=s.b.slice(),d=view(b)
 for(const i of cells){
  const {p,g}=s.cell(i)
  const set=(key,lo,hi,at,kind='Float32')=>{
   if(options[key]===undefined)return
   const v=Number(options[key])
   check(Number.isFinite(v)&&v>=lo&&v<=hi&&(kind==='Float32'||Number.isInteger(v)),key+' 超出范围')
   d['set'+kind](at,v,true)
  }
  set('id',-2147483648,2147483647,p,'Int32')
  set('temp',0,9999,p+4)
  set('mass',0,1000000,p+8)
  set('germs',0,2147483647,g+4,'Int32')
  if(options.germs===0)b.fill(0,g,g+8)
  if(options.id===vacuum){b.fill(0,p+4,p+16);b.fill(0,g,g+8)}
  for(const [key,stride] of [['GridVisible',1],['GridDamage',4],['GridSpawnable',1]]){
   if(options[key]===undefined)continue
   const layer=s.layers.get(key)
   check(layer&&layer[1]===s.w*s.h*stride)
   set(key,0,stride===1?255:1,layer[0]+stride*i,stride===1?'Uint8':'Float32')
  }
 }
 return new Save(s,b)
}
function rebuild(s,change){
 const groups=new Map(s.groups.map(g=>[g.name,[]]))
 for(const o of s.objects){
  const [name,data]=change.get(o.index)||[o.name,s.b.subarray(o.start,o.end)]
  if(!name)continue
  if(!groups.has(name))groups.set(name,[])
  groups.get(name).push(data)
 }
 const parts=[]
 for(const [k,items] of groups)if(items.length){
  const size=items.reduce((n,x)=>n+x.length,0)
  parts.push(join([str(k),int(items.length),int(size),...items]))
 }
 return new Save(s,join([s.b.subarray(0,s.start),int(parts.length),...parts,s.b.subarray(s.end)]))
}
export const task=o=>o.name==='DigPlacer'||o.name.endsWith('UnderConstruction')
export function finish(s,selected=s.objects.filter(task)){
 const change=new Map(),dig=new Set(),tiles=new Map()
 for(const o of selected){
  check(task(o)&&s.objects[o.index]===o)
  const i=s.at(o)
  if(o.name==='DigPlacer'){dig.add(i);change.set(o.index,[]);continue}
  const name=o.name.slice(0,-17),c=o.part('Constructable'),m=o.part('PrimaryElement')
  check(c&&m&&m.end-m.p===24&&s.b[c.p+1]===0,'不支持替换式施工或未知建筑 '+name)
  const tag=c.p+10,last=tag+8+s.d.getInt32(tag,true)
  check(last===c.end-16&&s.d.getInt32(tag+4,true)===1&&s.d.getInt32(last-4,true)===s.d.getInt32(m.p,true),'无法确定建材 '+name)
  // Consume delivered supplies with the construction component. Let the game create
  // prefab defaults instead of copying live machine state and references.
  const keep=o.parts.filter(x=>!['Constructable','BuildingUnderConstruction','Storage','StateMachineController'].includes(x.key))
  const parts=keep.map(x=>s.b.subarray(x.from,x.end))
  const add=(key,b)=>parts.push(join([str(key),int(b.length),b]))
  add('BuildingComplete',new Uint8Array(4))
  const work=new Uint8Array(4);view(work).setFloat32(0,Math.max(1.5,s.d.getFloat32(c.end-8,true)/2),true)
  add('Deconstructable',join([new Uint8Array(1),s.b.subarray(tag,last),work,int(0)]))
  if(name==='Tile'||name==='InsulationTile')tiles.set(i,{id:s.d.getInt32(m.p,true),mass:name==='Tile'?200:400,temp:s.d.getFloat32(m.p+4,true),germs:0})
  change.set(o.index,[name,join([s.b.subarray(o.start,o.start+41),int(parts.length),...parts])])
 }
 let result=rebuild(s,change)
 if(dig.size)result=paint(result,dig,{id:vacuum})
 const byMaterial=new Map()
 for(const [i,opts] of tiles){
  const key=JSON.stringify(opts)
  if(!byMaterial.has(key))byMaterial.set(key,[])
  byMaterial.get(key).push(i)
 }
 for(const [key,cells] of byMaterial)result=paint(result,cells,JSON.parse(key))
 check(result.objects.length===s.objects.length-selected.filter(o=>o.name==='DigPlacer').length)
 return result
}
export function remove(s,items){
 check(items.every(o=>!o.part('MinionIdentity')&&!['SaveGame','Asteroid','Headquarters'].includes(o.name)),'含关键对象，禁止删除')
 return rebuild(s,new Map(items.map(o=>[o.index,[]])))
}

// Collection edits replace an entire encoded collection and update its ancestors once.
function collection(c,start,end,bytes){
 return [{t:'raw',p:start,end,parents:[...c.parents,c.p-4]},bytes]
}
export function changeSet(s,objects,kind,keys,add){
 check(keys.length&&keys.every(k=>k&&k.length<100))
 const edits=[]
 for(const o of objects){
  const traits=kind==='traits',c=o.part(traits?'Klei.AI.Traits':'MinionResume')
  check(c,'对象不包含所选组件')
  const r=new Reader(s.b,c.p,c.end)
  if(!traits){const size=r.count(c.end-c.p);r.take(4+size)}
  const start=r.p,size=r.count(c.end-c.p),count=r.count(2048),end=r.p+size
  const flags=traits?null:s.b.subarray(r.take(count),r.p),items=new Map()
  for(let i=0;i<count;i++)items.set(r.s(),traits?1:flags[i])
  check(r.p===end&&count===items.size)
  for(const k of keys)if(add)items.set(k,1);else items.delete(k)
  const data=join([traits?new Uint8Array():Uint8Array.from(items.values()),...[...items.keys()].map(str)])
  edits.push(collection(c,start,end,join([int(data.length),int(items.size),data])))
 }
 return patch(s,edits)
}
export function material(s,objects,id,name){
 const edits=[],tileCells=[]
 for(const o of objects){
  const c=o.part('Deconstructable'),m=o.part('PrimaryElement')
  check(c&&m&&s.d.getInt32(c.p+5,true)===1,'仅支持单一材料建筑')
  const fields=s.fields(c)
  const tag=fields.find(f=>f.path.endsWith('[0].name')),hash=fields.find(f=>f.path.endsWith('[0].hash'))
  check(tag&&hash&&hash.v===s.d.getInt32(m.p,true),'材料与主体元素不一致')
  edits.push([tag,name],[hash,id],[{p:m.p,t:13},id])
  if(['Tile','InsulationTile','GlassTile','MetalTile','PlasticTile','CarpetTile'].includes(o.name))tileCells.push(s.at(o))
 }
 const next=patch(s,edits)
 return tileCells.length?paint(next,tileCells,{id}):next
}
export function swapGeysers(s,objects,source){
 const sample=source.part('Geyser'),changes=new Map()
 check(sample&&source.name.startsWith('GeyserGeneric_'))
 for(const o of objects){
  const c=o.part('Geyser');check(c&&o.name.startsWith('GeyserGeneric_')&&sample.end-sample.p===c.end-c.p)
  const b=s.b.slice(o.start,o.end)
  b.set(s.b.subarray(sample.p,sample.end),c.p-o.start)
  changes.set(o.index,[source.name,b])
 }
 return rebuild(s,changes)
}
export function worldFields(s){
 const r=new Reader(s.b,s.end)
 if(r.p+4>r.end||r.s()!=='Game+GameSaveData')return []
 return s.fields({key:'Game+GameSaveData',p:r.p,end:r.end}).map(f=>({...f,parents:f.parents.slice(1)}))
}
export function biomes(s){
 const fields=worldFields(s),idx=new Map(fields.map(f=>[f.path,f]))
 return fields.filter(f=>f.path.endsWith('.zoneType')).map(zone=>{
  const p=zone.parents.at(-1),n=s.d.getInt32(p+12,true)
  check(n>=3&&n<512&&s.d.getInt32(p+8,true)===n*8&&s.d.getInt32(p+4,true)===n*8+8,'群系多边形格式不匹配')
  const points=Array.from({length:n},(_,i)=>[s.d.getFloat32(p+16+i*8,true),s.d.getFloat32(p+20+i*8,true)])
  const index=idx.get(zone.path.replace(/zoneType$/,'biomeIdx'))
  check(index)
  return {zone,index,points}
 })
}
export function pasteTerrain(s,cells,dx,dy){
 const b=s.b.slice()
 for(const i of cells){
  const j=s.at({x:i%s.w+dx,y:Math.floor(i/s.w)+dy})
  const a=s.cell(i),target=s.cell(j)
  b.set(s.b.subarray(a.p,a.p+16),target.p)
  b.set(s.b.subarray(a.g,a.g+8),target.g)
 }
 return new Save(s,b)
}
export function settings(s){
 const data=worldFields(s),byPath=new Map(data.map(f=>[f.path,f.v]))
 return data.filter(f=>f.path.includes('.CurrentQualityLevelsBySetting[')&&f.path.endsWith('.value')).map(f=>({
  name:byPath.get(f.path.replace(/value$/,'key')),f
 })).filter(row=>row.name)
}
export function setOptions(s,items,value){
 check(['Enabled','Disabled'].includes(value)&&items.every(x=>['Enabled','Disabled'].includes(x.f.v)))
 const next=patch(s,items.map(x=>[x.f,value]))
 if(!items.some(x=>x.name==='SandboxMode'))return next
 const info={...s.info,sandboxEnabled:value==='Enabled'}
 const json=enc.encode(JSON.stringify(info))
 const head=join([s.head.subarray(0,4),int(json.length),s.head.subarray(8,16),json,s.head.subarray(16+view(s.head).getInt32(4,true))])
 return new Save({...s,head,info},next.b)
}
export function inventory(s){
 const rows=[]
 for(const o of s.objects){
  for(const c of o.parts.filter(c=>c.key==='Storage')){
   const groups=new Map()
   for(const f of s.fields(c)){
    const m=f.path.match(/^Storage\.(.+)\[(\d+)\]\.PrimaryElement\.(.+)$/)
    if(!m||!['Units','_Temperature','diseaseCount'].includes(m[3]))continue
    if(!groups.has(m[2]))groups.set(m[2],{name:m[1],x:o.x,y:o.y,owner:o.name,fields:[]})
    groups.get(m[2]).fields.push({...f,path:m[3]})
   }
   for(const entry of groups.values()){
    entry.index=rows.length
    rows.push(entry)
   }
  }
 }
 return rows
}
