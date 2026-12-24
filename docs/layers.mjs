import {art} from './world-art.mjs'
import {elements} from './elements.mjs'
export const categories=['岩层','液体','气体','砖块','建筑','电力','水管','气管','自动化','运输','植物','动物','复制人','喷泉','工程']
export const networks=['电力','气管','水管','自动化','运输']
export const prefab=o=>o.name.replace(/UnderConstruction$/,'')
export const portLayer=t=>t>=11&&t<=14?'自动化':networks[t>>1]
export function classify(o){
 const k=prefab(o)
 if(k==='DigPlacer')return '工程'
 if(o.part('MinionIdentity'))return '复制人'
 if(o.part('Geyser'))return '喷泉'
 if(o.part('CreatureBrain'))return '动物'
 if(o.part('Uprootable')||o.part('Growing'))return '植物'
 if(!o.part('BuildingComplete')&&!o.part('Constructable'))return null
 if(/^Logic(Wire|Ribbon)|^LogicGate/.test(k))return '自动化'
 if(/^(HighWattage|Wire|ConductiveWire|WireRefined)/.test(k))return '电力'
 if(/LiquidConduit|LiquidPipe|LiquidValve/.test(k))return '水管'
 if(/GasConduit|GasPipe|GasValve/.test(k))return '气管'
 if(/SolidConduit|Conveyor/.test(k))return '运输'
 if(/Tile|GasPermeableMembrane/.test(k))return '砖块'
 return '建筑'
}
export function phase(id){
 const k=elements[id]
 const state=art.phases[k]?.[0]
 if(state!=null)return ['真空','气体','液体','岩层'][state&3]
 if(id===758759285)return '真空'
 if(/Gas$|^(Hydrogen|Oxygen|ContaminatedOxygen|Steam|CarbonDioxide|Methane|Syngas)$/.test(k))return '气体'
 if(/Water$|Liquid|Molten|Oil$|^(Magma|Brine|Petroleum|Ethanol)$/.test(k))return '液体'
 return '岩层'
}
export function maskFor(s,o,i,at){
 const c=o.part('KAnimGraphTileVisualizer')
 if(c){
  const f=s.fields(c).find(f=>f.path.endsWith('._connections'))
  if(f)return f.v&15
 }
 const adjacent=j=>at.get(j)?.some(n=>prefab(n)===prefab(o)&&!!n.part('Constructable')===!!o.part('Constructable'))
 return (i%s.w>0&&adjacent(i-1)?1:0)|(i%s.w<s.w-1&&adjacent(i+1)?2:0)|(adjacent(i+s.w)?4:0)|(adjacent(i-s.w)?8:0)
}
export function layerPanel(main,state,change){
 const enabled=state.enabled??=new Set(categories.filter(k=>state.solo==='全部'||!networks.includes(k)))
 const panel=document.createElement('div')
 panel.id='layers'
 const buttons=new Map()
 function sync(){
  for(const [k,b] of buttons)b.setAttribute('aria-pressed',String(enabled.has(k)))
  for(const b of panel.querySelectorAll('[data-solo]'))b.classList.toggle('active',state.solo===b.dataset.solo)
  panel.querySelector('summary').textContent='图层 '+enabled.size+' / '+categories.length
  panel.querySelector('output').textContent=networks.includes(state.solo)?'白色输入 · 绿色输出 · 灰色为背景建筑':''
 }
 function preset(k){
  state.solo=k;enabled.clear()
  for(const key of categories)if(k==='全部'||(k==='常规'&&!networks.includes(key))||k===key)enabled.add(key)
  sync();change()
 }
 for(const k of ['常规',...networks,'工程','全部']){
  const b=document.createElement('button');b.textContent=k;b.dataset.solo=k
  b.onclick=()=>preset(state.solo===k?'常规':k);panel.append(b)
 }
 const menu=document.createElement('details')
 menu.append(document.createElement('summary'))
 for(const key of categories){
  const b=document.createElement('button');b.textContent=key
  b.onclick=()=>{state.solo='自定义';enabled.has(key)?enabled.delete(key):enabled.add(key);sync();change()}
  buttons.set(key,b);menu.append(b)
 }
 panel.append(menu,document.createElement('output'))
 state.solo??='常规'
 sync();main.querySelector('#viewport').before(panel)
 return o=>{
  if(o.part('Constructable')||o.name==='DigPlacer')return enabled.has('工程')
  return enabled.has(classify(o))||!!art.ports[prefab(o)]?.some(p=>portLayer(p.type)===state.solo)
 }
}
