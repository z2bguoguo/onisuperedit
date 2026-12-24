import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {openSave,patch,paint,finish,task,vacuum} from '../docs/core.mjs'
import {archive,unpack} from '../docs/zip.mjs'
import {fixture} from './fixture.mjs'
const bytes=process.argv[2]?new Uint8Array(readFileSync(process.argv[2])):await fixture()
const s=await openSave(bytes)
const crew=s=>s.objects.filter(o=>o.part('MinionIdentity'))
const field=(s,o,c,path)=>s.fields(o.part(c)).find(f=>f.path===path)
const stress=(s,o)=>field(s,o,'MinionModifiers','状态.Stress')
const first=crew(s).slice(0,2)
assert.equal(first.length,2)
const edits=first.map(o=>[stress(s,o),12.5])
const after=patch(s,edits),expected=s.b.slice()
for(const [f,value] of edits)new DataView(expected.buffer).setFloat32(f.p,value,true)
assert.deepEqual(after.b,expected)
const names=first.map(o=>[field(s,o,'MinionIdentity','MinionIdentity.name'),'测试较长名称'])
const renamed=await openSave(await patch(s,names).bytes())
for(const o of crew(renamed).slice(0,2))assert.equal(field(renamed,o,'MinionIdentity','MinionIdentity.name').v,'测试较长名称')
const map=paint(s,[0,s.w*s.h-1],{mass:55})
assert.equal(map.cell(0).mass,55)
assert.deepEqual(map.cell(1),s.cell(1))
assert.equal(map.cell(s.w*s.h-1).mass,55)
assert.throws(()=>paint(s,[0],{mass:-1}))
assert.throws(()=>patch(s,[[edits[0][0],NaN]]))
await assert.rejects(openSave(bytes.slice(0,bytes.length-14)))
const dig=s.objects.filter(o=>o.name==='DigPlacer'),build=s.objects.filter(o=>o.name.endsWith('UnderConstruction'))
const done=await openSave(await finish(s).bytes())
assert.equal(done.objects.filter(task).length,0)
assert.equal(done.objects.length,s.objects.length-dig.length)
const id=(s,o)=>o.part('KPrefabID')&&s.d.getInt32(o.part('KPrefabID').p,true)
for(const o of build){
 const result=done.objects.find(x=>x.name===o.name.slice(0,-17)&&x.x===o.x&&x.y===o.y&&id(s,o)===id(done,x))
 assert.ok(result?.part('BuildingComplete'))
 assert.ok(done.fields(result.part('Deconstructable')).some(f=>f.path.endsWith('.hash')))
}
for(const o of dig)if(!build.some(t=>t.name==='TileUnderConstruction'&&s.at(t)===s.at(o)))assert.equal(done.cell(s.at(o)).id,vacuum)
const zip=archive(bytes,'测试')
assert.deepEqual(await unpack(zip)[0].read(),bytes)
assert.deepEqual((await openSave(await s.bytes())).b,s.b)
console.log({crew:crew(s).length,dig:dig.length,build:build.length,objects:s.objects.length,remaining:done.objects.length})
if(process.argv[2]){
 const {changeSet,material,biomes,swapGeysers,pasteTerrain}=await import('../docs/core.mjs')
 const zones=biomes(s);assert.ok(zones.length)
 assert.equal(biomes(patch(s,[[zones[0].zone,8]]))[0].zone.v,8)
 const skilled=changeSet(s,first,'skills',['Mining1','Mining2'],true)
 for(const o of crew(skilled).slice(0,2))assert.ok(skilled.fields(o.part('MinionResume')).some(f=>f.v==='Mining2'))
 const traits=changeSet(s,first,'traits',['ExampleTrait'],true)
 assert.deepEqual(changeSet(traits,crew(traits).slice(0,2),'traits',['ExampleTrait'],false).b,s.b)
 const tiles=s.objects.filter(o=>o.name==='Tile').slice(0,2)
 const altered=material(s,tiles,-1736594426,'Cuprite')
 assert.equal(altered.cell(s.at(tiles[0])).id,-1736594426)
 const gs=s.objects.filter(o=>o.part('Geyser'))
 const swapped=swapGeysers(s,gs.slice(0,2),gs.at(-1))
 assert.equal(swapped.objects.filter(o=>o.part('Geyser')).length,gs.length)
 const copy=pasteTerrain(s,[100,101],0,1)
 assert.equal(copy.cell(100+s.w).id,s.cell(100).id)
 console.log({zones:zones.length,geysers:gs.length})
}
if(process.argv[2]){
 const {settings,setOptions}=await import('../docs/core.mjs')
 const opts=settings(s).filter(x=>x.name==='SandboxMode')
 assert.equal(opts.length,1)
 const changed=await openSave(await setOptions(s,opts,'Enabled').bytes())
 assert.equal(changed.info.sandboxEnabled,true)
 assert.equal(settings(changed).find(x=>x.name==='SandboxMode').f.v,'Enabled')
 const game=s.objects.find(o=>o.name==='SaveGame')
 const schedule=s.fields(game.part('ScheduleManager')).filter(f=>f.path.endsWith('blocks[0].GroupId'))
 const changedSchedule=patch(s,schedule.map(f=>[f,'Recreation']))
 assert.equal(changedSchedule.fields(changedSchedule.objects[game.index].part('ScheduleManager')).filter(f=>f.path.endsWith('blocks[0].GroupId')&&f.v==='Recreation').length,schedule.length)
 const research=s.fields(game.part('Research')).filter(f=>f.path.endsWith('.complete'))
 assert.ok(research.length>0)
 console.log({schedules:schedule.length,techs:research.length,settings:settings(s).length})
}
if(process.argv[2]){
 const {inventory}=await import('../docs/core.mjs')
 const items=inventory(s)
 const units=r=>r.fields.find(f=>f.path==='Units')
 const next=inventory(patch(s,items.slice(0,2).map(r=>[units(r),1.5])))
 assert.equal(units(next[0]).v,1.5)
 assert.equal(units(next[1]).v,1.5)
 assert.equal(units(next[2]).v,units(items[2]).v)
 console.log({inventory:items.length})
}
if(process.argv[2]){
 const {worlds,stars,spawn,migrate,spawnType}=await import('../docs/core.mjs')
 const {shareText,decodeShare}=await import('../docs/tools.mjs')
 const {title}=await import('../docs/visual.mjs')
 assert.equal(title('Tile'),'砖块')
 assert.equal(title('DigPlacer'),'挖掘')
 assert.deepEqual(decodeShare(shareText(bytes)),bytes)
 const w=worlds(s),sky=stars(s)
 assert.equal(w.length,8)
 const source=s.objects.find(o=>spawnType(o)==='星图')
 assert.throws(()=>spawn(s,[{source,q:0,r:0}]))
 const requests=['SandStone','LightBug','PrickleFlower','Tile','GeyserGeneric_steam'].map((name,i)=>({i:i+300,source:s.objects.find(o=>o.name===name)}))
 requests.push({source,q:10,r:0})
 const result=await openSave(await spawn(s,requests).bytes())
 assert.equal(result.objects.length,s.objects.length+6)
 assert.equal(stars(result).length,sky.length+1)
 const ids=result.objects.filter(o=>o.part('KPrefabID')).map(o=>id(result,o))
 assert.equal(new Set(ids).size,ids.length)
 const migrated=migrate(s,s,w[2],w[3])
 assert.ok(migrated.cells>0)
 await migrated.save.bytes()
 console.log({worlds:w.length,stars:sky.length,generated:6,transferred:migrated.cells})
}
if(process.argv[2]){
 const {maskFor,classify,phase}=await import('../docs/layers.mjs')
 const at=new Map()
 for(const o of s.objects){
  if(o.x<0||o.y<0||o.x>=s.w||o.y>=s.h)continue
  const i=s.at(o);if(!at.has(i))at.set(i,[])
  at.get(i).push(o)
 }
 let n=0
 for(const o of s.objects.filter(o=>o.part('KAnimGraphTileVisualizer'))){
  const field=s.fields(o.part('KAnimGraphTileVisualizer')).find(f=>f.path.endsWith('_connections'))
  if(!field)continue
  assert.equal(maskFor(s,o,s.at(o),at),field.v&15);n++
 }
 assert.ok(n>500)
 assert.equal(phase(1836671383),'液体')
 assert.equal(phase(-1528777920),'气体')
 for(const [k,v] of Object.entries({Wire:'电力',LiquidConduit:'水管',LogicWire:'自动化',Tile:'砖块',GasConduit:'气管'}))assert.equal(classify(s.objects.find(o=>o.name===k)),v)
 console.log({connectionMasks:n})
}

const {title}=await import('../docs/visual.mjs')
for(const [key,name] of Object.entries({Dirt:'泥土',SandStone:'砂岩',Water:'水',DigPlacer:'挖掘',BasicForagePlant:'泥根'}))assert.equal(title(key),name)
if(process.argv[2]){
 const {containers,changeStock,stockModels}=await import('../docs/core.mjs')
 const all=containers(s),boxes=all.filter(b=>b.o.name==='StorageLocker'),model=stockModels(s,all).get('Dirt')
 assert.equal(all.filter(b=>b.error).length,0)
 assert.ok(boxes.length>1)
 for(const box of all)for(const item of box.items)assert.match(title(item.name),/\p{Script=Han}/u)
 for(const op of ['add','replace','remove','clear']){
  const changed=changeStock(s,boxes,op,model,555,boxes.map(b=>b.items[0]))
  const next=await openSave(await changed.bytes()),after=containers(next)
  assert.equal(all.length,after.length)
  for(const b of all){
   const a=after[b.index]
   if(!boxes.includes(b)){
    assert.deepEqual(s.b.slice(b.c.p,b.c.end),next.b.slice(a.c.p,a.c.end));continue
   }
   assert.ok(!a.error)
   assert.equal(a.items.length,op==='clear'?0:b.items.length+({add:1,remove:-1,replace:0})[op])
   if(op==='add'||op==='replace'){
    const item=a.items.at(op==='add'?-1:0)
    assert.equal(item.name,'Dirt')
    assert.equal(item.fields.find(f=>f.path==='Units').v,555)
   }
  }
 }
 console.log({containers:all.length,stacks:all.flatMap(b=>b.items).length,lockers:boxes.length})
}
