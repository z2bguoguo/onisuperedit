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
 const crew=[1,2,3].map(x=>obj(x,[part('MinionIdentity',str('Demo'+x)),part('MinionModifiers',join([i(1),str('Stress'),i(4),f(x*10)]))]))
 const body=join([str('world'),str('Klei.SaveFileRoot'),i(32),i(24),i(0),i(0),block(sim),txt('KSAV'),i(7),i(39),i(3),group('Tile',[10,11,12].map(x=>obj(x,[part('BuildingComplete',f(12))]))),group('Minion',crew),group('DigPlacer',[obj(8,[])])])
 return join([i(123),i(txt(info).length),i(1),i(1),txt(info),i(1),str('MinionIdentity'),i(1),i(0),str('name'),new Uint8Array([12]),await transform(body,true)])
}
