import {title,icon} from './visual.mjs'
import {spawn,spawnType,stars,worlds,migrate,openSave,check} from './core.mjs'
function options(el,list){
 list.forEach(({title,w,h},i)=>el.add(new Option(title+' · '+w+' × '+h,i)))
}
export function mapTools({s,main,cells,commit,toast,focus}){
 const $=q=>main.querySelector(q)
 const worldsMenu=document.createElement('select'),list=worlds(s)
 worldsMenu.add(new Option('定位星球',''));options(worldsMenu,list)
 worldsMenu.onchange=()=>{if(worldsMenu.value)focus(list[+worldsMenu.value])}
 $('#mode').after(worldsMenu)
 const box=document.createElement('details')
 box.innerHTML='<summary>在选区生成对象</summary><p>每格生成一个选定对象。建筑以锚点为准，需自行留足空间。</p><select id="kind"></select><div id="palette"></div><select id="model"></select><label id="amount">每格数量<input type="number" min="0.001" value="100" step="any"></label><button id="place">批量生成</button>'
 $('#append').parentElement.after(box)
 const models=new Map()
 for(const o of s.objects){
  const type=spawnType(o)
  if(!type||type==='星图')continue
  if(!models.has(type))models.set(type,new Map())
  if(!models.get(type).has(o.name))models.get(type).set(o.name,o)
 }
 const kind=$('#kind'),model=$('#model')
 for(const type of models.keys())kind.add(new Option(type,type))
 kind.onchange=()=>{
  const palette=$('#palette')
  palette.replaceChildren()
  model.replaceChildren();$('#amount').hidden=kind.value!=='物资'
  for(const [name,o] of [...(models.get(kind.value)||[])].sort(([a],[b])=>a.localeCompare(b))){
   model.add(new Option(title(name),o.index))
   const b=document.createElement('button')
   b.innerHTML=icon(name);b.append(document.createTextNode(title(name)));b.title=title(name)
   b.onclick=()=>{model.value=o.index;model.onchange()};palette.append(b)
  }
  model.onchange=()=>[...palette.children].forEach((b,i)=>b.classList.toggle('active',i===model.selectedIndex))
  model.onchange()
 }
 kind.onchange()
 $('#place').onclick=()=>{
  if(!cells.size||!model.value)return toast('请选择地图格和对象类型')
  const source=s.objects[+model.value],units=kind.value==='物资'?+$('#amount input').value:null
  if(confirm('生成 '+cells.size+' 个 '+title(source.name)+'。仅生成基础组件，不检查完整碰撞范围、支撑和管线连接，建议使用副本。'))commit('生成 '+source.name+' × '+cells.size,()=>spawn(s,[...cells].map(i=>({source,i,units}))),true)
 }
}
export function starGrid({s,main,commit,toast}){
 const points=stars(s),rings=s.fields(s.objects.find(o=>o.name==='SaveGame')?.part('ClusterManager')).find(f=>f.path.endsWith('m_numRings'))?.v
 if(!Number.isInteger(rings)||rings<1||rings>50)return
 const pane=document.createElement('details')
 pane.className='panel';pane.open=true
 pane.innerHTML='<summary>六角星图 · 批量添加目的地</summary><div class="row"><select></select><button>添加到所选空位</button><span></span></div><canvas width="1000" height="860" style="width:100%;max-width:720px;display:block;margin:auto"></canvas>'
 main.querySelector('h2').after(pane)
 const canvas=pane.querySelector('canvas'),ctx=canvas.getContext('2d'),menu=pane.querySelector('select'),note=pane.querySelector('span')
 const taken=new Map(points.map(p=>[p.q.v+','+p.r.v,p.o])),slots=[],selected=new Set()
 for(const {o} of points)if(spawnType(o)==='星图')menu.add(new Option(title(o.name),o.index))
 const d=480/rings
 for(let q=1-rings;q<rings;q++)for(let r=1-rings;r<rings;r++){
  if(Math.abs(q+r)>=rings)continue
  const x=500+d*(q+r/2),y=430-r*d*.866
  slots.push({x,y,q,r,o:taken.get(q+','+r)})
 }
 function draw(){
  ctx.clearRect(0,0,1000,860)
  for(const slot of slots){
   const {x,y,o}=slot
   ctx.fillStyle=selected.has(slot)?'#69e7c2':o?o.name==='Asteroid'?'#f6b567':'#85acf7':'#263b54'
   ctx.beginPath()
   for(let j=0;j<6;j++)ctx.lineTo(x+d*.52*Math.sin(j*Math.PI/3),y+d*.52*Math.cos(j*Math.PI/3))
   ctx.closePath();ctx.fill()
  }
  note.textContent='已选 '+selected.size+' 格 · 橙色星球 / 蓝色目的地'
 }
 function hit(e){
  const b=canvas.getBoundingClientRect()
  return slots.find(p=>Math.hypot(p.x-(e.clientX-b.left)*1000/b.width,p.y-(e.clientY-b.top)*860/b.height)<d/2)
 }
 canvas.onpointermove=e=>{const p=hit(e);if(p)note.textContent='已选 '+selected.size+' 格 · '+p.q+', '+p.r+' · '+(p.o?title(p.o.name):'空位')}
 canvas.onclick=e=>{const p=hit(e);if(!p||p.o)return;selected.has(p)?selected.delete(p):selected.add(p);draw()}
 pane.querySelector('button').onclick=()=>{
  if(!selected.size||!menu.value)return toast('请选择目的地和空位')
  const source=s.objects[+menu.value]
  if(confirm('添加 '+selected.size+' 个星图目的地，使用游戏默认资源状态。继续？'))commit('新增目的地 × '+selected.size,()=>spawn(s,[...selected].map(({q,r})=>({q,r,source}))),true)
 }
 draw()
}
export function transfer({main,s,run,commit}){
 main.innerHTML=`<h2>跨存档迁移</h2><section class="panel"><p>可在本体与太空版之间移植地形。先在目标版本生成同版本号的存档，再选择目标星球。两地左下角对齐，超出部分裁切，保留目标已有建筑锚点和未知元素位置。</p>
 <div class="row">来源星球<select id="src"></select>目标存档<input type="file" accept=".sav"></div>
 <div class="row">目标星球<select id="dst"></select></div><p id="summary2"></p>
 <label><input type="checkbox"> 同时按源位置生成目标存档已有的建筑、动植物、物资类型（实验）</label>
 <p>目标的复制人、科技、星图和 DLC 设置保留。源对象的库存、数量和运行状态不迁移。目标地形可能覆盖建筑其他占地，请使用新档。</p>
 <button disabled class="primary">生成迁移副本</button></section>`
 const $=q=>main.querySelector(q),src=worlds(s)
 let target,dst
 options($('#src'),src)
 $('input').onchange=e=>{
  const file=e.target.files[0];$('button').disabled=true
  if(!file)return
  run(async()=>{
   check(file.size<96*1024*1024)
   target=await openSave(new Uint8Array(await file.arrayBuffer()))
   dst=worlds(target);$('#dst').replaceChildren();options($('#dst'),dst)
   $('#summary2').textContent=target.info.baseName+' · '+(target.info.dlcIds||[]).join(' / ')
   $('button').disabled=false
  })
 }
 $('button').onclick=()=>{
  const a=src[+$('#src').value],b=dst[+$('#dst').value],include=$('input[type=checkbox]').checked
  if(confirm('替换目标左下角 '+Math.min(a.w,b.w)+' × '+Math.min(a.h,b.h)+' 区域。当前编辑器将切换到迁移副本，可撤销。'))commit('移植 '+a.title+' → '+b.title,()=>migrate(s,target,a,b,include).save,true)
 }
}
export function shareText(bytes){
 let binary=''
 for(let p=0;p<bytes.length;p+=32768)binary+=String.fromCharCode(...bytes.subarray(p,p+32768))
 return btoa(binary)
}
export function decodeShare(text){
 check(text.length<96*1024*1024,'分享数据过长')
 return Uint8Array.from(atob(text),c=>c.charCodeAt(0))
}
