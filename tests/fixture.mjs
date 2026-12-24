// Tiny synthetic container for testing the editor only. Not a playable game.
import {join,transform} from '../docs/core.mjs'
const txt=x=>new TextEncoder().encode(x)
const i=x=>new Uint8Array(new Int32Array([x]).buffer)
const f=x=>new Uint8Array(new Float32Array([x]).buffer)
const block=x=>join([i(x.length),x]),str=x=>block(txt(x))
const part=(k,x)=>join([str(k),block(x)])
const obj=(x,parts)=>join([f(x+.5),f(4),new Uint8Array(33),i(parts.length),...parts])
const group=(name,items)=>join([str(name),i(items.length),block(join(items))])
export async function fixture(){
 const info=JSON.stringify({numberOfCycles:1,numberOfDuplicants:3,baseName:'Demo',saveMajorVersion:7,saveMinorVersion:39})
 const sim=join([txt('SIMSAVE\0'),i(15),i(34),i(26),new Uint8Array(9+34*26*36)])
 const view=new DataView(sim.buffer)
 for(let y=0;y<24;y++)for(let x=0;x<32;x++){
  const p=29+16*((y+1)*34+x+1)
  const rock=y<2||x<3||x>28||y>18+Math.sin(x)*2
  const water=!rock&&x>17&&y<6
  view.setInt32(p,rock?493438017:water?1836671383:-1528777920,true)
  view.setFloat32(p+4,295,true);view.setFloat32(p+8,rock?900:water?950:1.8,true)
 }
 const crew=[1,2,3].map(x=>obj(x,[part('MinionIdentity',str('Demo'+x)),part('MinionModifiers',join([i(1),str('Stress'),i(4),f(x*10)]))]))
 const template=(name,fields)=>join([str(name),i(fields.length),i(0),...fields.flatMap(([key,type])=>[str(key),new Uint8Array([type])])])
 const storage=template('Storage',[['a',3],['b',3],['capacity',10],['mode',6]])
 const primary=template('PrimaryElement',[['ElementID',6],['_Temperature',10],['a',6],['b',6],['diseaseCount',6],['Units',10]])
 const bins=[5,6].map(x=>obj(x,[part('Storage',join([new Uint8Array(10),i(1),str('Dirt'),obj(x,[
  part('KPrefabID',join([i(x),i(0),i(0)])),part('Pickupable',i(0)),part('PrimaryElement',join([i(0),f(295),i(0),i(0),i(0),f(x)]))
 ])]))]))
 const body=join([str('world'),str('Klei.SaveFileRoot'),i(32),i(24),i(0),i(0),block(sim),txt('KSAV'),i(7),i(39),i(4),group('StorageLocker',bins),group('Tile',[10,11,12].map(x=>obj(x,[part('BuildingComplete',f(12))]))),group('Minion',crew),group('DigPlacer',[obj(8,[])])])
 return join([i(123),i(txt(info).length),i(1),i(1),txt(info),i(3),storage,primary,str('MinionIdentity'),i(1),i(0),str('name'),new Uint8Array([12]),await transform(body,true)])
}
