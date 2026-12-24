import {stockRows,stockPanel} from './stock.mjs'
import {title as displayName,icon,grouped} from './visual.mjs'
import {starGrid,transfer,shareText,decodeShare} from './tools.mjs'
import {timelapse} from './local.mjs'
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
let dispose
import {skills} from './skills.mjs'
import {material,swapGeysers,changeSet,settings,setOptions,inventory} from './core.mjs'
import {openSave,check,patch,paint,finish,task,remove,vacuum} from './core.mjs'
import {archive,unpack} from './zip.mjs'
import {elements} from './elements.mjs'
import {mapEditor} from './map.mjs'
const $=q=>document.querySelector(q),main=$('main')
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const fmt=v=>typeof v==='number'?+v.toFixed(4):v
const names={MinionIdentity:'身份',MinionResume:'技能',PrimaryElement:'主体元素',Prioritizable:'任务优先级',masterPrioritySetting:'优先级设置',Geyser:'喷泉',configuration:'参数',rateRoll:'产量系数',yearPercentRoll:'活跃占比系数',yearLengthRoll:'活跃周期系数',iterationPercentRoll:'喷发占比系数',iterationLengthRoll:'喷发周期系数',serializedTimeShift:'时间偏移',name:'名称',gender:'性别',voiceIdx:'声线编号',arrivalTime:'到达时间',techId:'科技编号',alarmActivated:'闹钟',location_x:'横坐标',location_y:'纵坐标',temperature:'温度 K',units:'数量',element:'元素',id:'类型编号',BuildingHP:'建筑耐久',hitPoints:'耐久值',BuildingComplete:'完工信息',creationTime:'建造时间',m_location:'星图位置',q:'轴坐标 Q',r:'轴坐标 R',HitPoints:'生命值',Stress:'压力',Stamina:'体力',Calories:'卡路里（千卡 × 1000）',Bladder:'膀胱',Breath:'呼吸',ImmuneLevel:'免疫',Temperature:'体温 K',Toxicity:'毒性',RadiationBalance:'辐射',Decor:'装饰',Maturity:'成熟度',Age:'年龄',Wildness:'野性',Fertility:'繁殖',Digging:'挖掘',Construction:'建造',Athletics:'运动',Learning:'学习',Strength:'力量',Cooking:'烹饪',Ranching:'畜牧',Botanist:'农业',Machinery:'机械',Medicine:'医疗',Creativity:'创作',Kindness:'关怀',Immunity:'免疫',level:'等级',experience:'经验',totalExperienceGained:'技能总经验',ElementID:'元素',_Temperature:'温度 K',Units:'数量',diseaseCount:'病菌数',priority_value:'优先级',complete:'已研究',GroupId:'日程类型',scaledRate:'喷发速率',scaledIterationLength:'喷发周期',scaledIterationPercent:'喷发占比',scaledYearLength:'活跃周期',scaledYearPercent:'活跃占比'}
const label=k=>k.split('.').map(x=>x.replace(/^blocks\[(\d+)\]$/,(_,n)=>'时段 '+(+n+1))).map(x=>names[x]||displayName(x)).join(' · ')
$('#preview').innerHTML=['ManualGenerator','ResearchCenter','LiquidPump','Electrolyzer','StorageLocker'].map(icon).join('')
let s,tab='地图',history=[],cursor=0,selected=new Set(),query='',timer,busy=false,rows=[],fieldKey='',mapState={}
function toast(msg,delay=4500){
 clearTimeout(timer);$('#toast').textContent=msg;$('#toast').hidden=false
 timer=setTimeout(()=>$('#toast').hidden=true,delay)
}
async function run(fn){
 if(busy)return
 busy=true;document.body.classList.add('busy');toast('正在处理并校验…',120000)
 await new Promise(r=>setTimeout(r,25))
 try{await fn();$('#toast').hidden=true}
 catch(e){console.error(e);toast(e.message,8000)}
 finally{busy=false;document.body.classList.remove('busy')}
}
function saveFile(bytes,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes]));a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function load(file){
 if(!file||busy||cursor&&!confirm('打开新存档将清空当前修改记录，继续吗？'))return
 run(async()=>{
  check(file.size<=128*1024*1024,'文件超过 128 MiB')
  let bytes=new Uint8Array(await file.arrayBuffer())
  if(/\.txt$/i.test(file.name))bytes=decodeShare(new TextDecoder().decode(bytes).split('#sav=')[1]||'')
  if(/\.zip$/i.test(file.name)){
   const files=unpack(bytes)
   const entry=files.length===1?files[0]:files[Number(prompt(files.map((x,i)=>(i+1)+' '+x.name).join('\n'),'1'))-1]
   check(entry,'未选择存档');bytes=await entry.read()
  }
  const next=await openSave(bytes)
  await next.bytes()
  s=next;history=[{bytes,title:'原始存档'}];cursor=0;mapState={}
  $('#welcome').hidden=true;$('#desk').hidden=$('#actions').hidden=false
  go('地图')
 })
}
$('#share').onclick=()=>run(async()=>{
 if(!confirm('链接包含完整存档及模组信息，任何获得链接的人都能查看。不会上传。继续生成？'))return
 const bytes=await s.bytes()
 check(bytes.length<32*1024*1024,'大档请使用 ZIP 分享')
 const url=location.href.split('#')[0]+'#sav='+shareText(bytes)
 if(url.length<1500000){
  try{await navigator.clipboard.writeText(url);alert('链接已复制，请避免公开发布。');return}catch{}
 }
 saveFile(new TextEncoder().encode(url),'ONI-share.txt')
 alert('已导出包含链接的文本文件。超过浏览器地址长度时，请接收方直接把该文本文件拖入编辑器。')
})
if(location.hash.startsWith('#sav=')){
 const code=location.hash.slice(5)
 window.history.replaceState(null,'',location.pathname+location.search)
 if(confirm('是否读取链接内的存档副本？仅打开可信来源。'))try{load(new File([decodeShare(code)],'shared.sav'))}catch{toast('分享链接不完整')}
}
$('#pick').onclick=$('#open').onclick=()=>$('#file').click()
$('#file').onchange=e=>{load(e.target.files[0]);e.target.value=''}
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])}
function download(zip){
 run(async()=>{
  const bytes=await s.bytes(),name=String(s.info.baseName||'ONI').replace(/[^\p{L}\p{N}_-]/gu,'_')+'-编辑版'
  saveFile(zip?archive(bytes,name):bytes,name+(zip?'.zip':'.sav'))
 })
}
$('#download').onclick=()=>download(false);$('#zip').onclick=()=>download(true)
function commit(title,fn,reset=false){
 run(async()=>{
  const next=fn(),bytes=await next.bytes()
  history.splice(cursor+1);history.push({title,bytes});cursor++
  while(history.length>2&&history.reduce((n,h)=>n+h.bytes.length,0)>128*1024*1024){history.splice(1,1);cursor--}
  if(tab==='迁移'){mapState={};tab='地图'}
  s=next;if(reset)selected.clear();render()
 })
}
function restore(n){
 if(n<0||n>=history.length||busy)return
 run(async()=>{s=await openSave(history[n].bytes);cursor=n;selected.clear();mapState={};render()})
}
$('#undo').onclick=()=>restore(cursor-1);$('#redo').onclick=()=>restore(cursor+1)
document.onkeydown=e=>{
 if(!s||!(e.ctrlKey||e.metaKey))return
 const k=e.key.toLowerCase()
 if(k==='k'){e.preventDefault();$('#search')?.focus()}
 if(['z','y'].includes(k)&&!e.target.matches('input,textarea')){e.preventDefault();restore(cursor+(k==='y'||e.shiftKey?1:-1))}
}
const categories={
 地图:null,复制人:o=>o.part('MinionIdentity'),工程:task,建筑:o=>o.part('BuildingComplete'),
 动物:o=>o.part('CreatureBrain'),植物:o=>o.part('Uprootable')||o.part('Growing'),
 喷泉:o=>o.part('Geyser'),星图:o=>o.parts.some(c=>c.key.includes('GridEntity'))||o.name.includes('SpacePOI'),
 库存明细:null,仓储:null,物资:o=>o.part('Pickupable')&&!o.part('CreatureBrain'),
 研究:'Research',日程:'ScheduleManager',待生成:'WorldGenSpawner',日报:null,延时回放:null,迁移:null,世界设置:null,全部对象:()=>true,变更:null
}
function go(t){tab=t;selected.clear();query='';fieldKey='';render()}
const globalFields=key=>s.fields(s.objects.find(o=>o.name==='SaveGame')?.part(key))
let chores=new Map()
function render(){
 document.body.classList.toggle('mapping',tab==='地图')
 dispose?.();dispose=null
 const groups=globalFields('ChoreGroupManager')
 chores=new Map(groups.filter(f=>f.path.endsWith('.key.hash')).map(f=>[f.v,groups.find(g=>g.path===f.path.replace(/hash$/,'name'))?.v||f.v]))
 const info=s.info
 $('#summary').textContent=info.baseName+'　·　第 '+info.numberOfCycles+' 周期　·　摘要 '+info.numberOfDuplicants+' 人　·　'+s.w+' × '+s.h
 $('#undo').disabled=!cursor;$('#redo').disabled=cursor>=history.length-1
 const nav=$('nav');nav.replaceChildren()
 for(const [key,filter] of Object.entries(categories)){
  const btn=document.createElement('button')
  btn.className=key===tab?'active':''
  btn.innerHTML=key+'<small>'+(['仓储','库存明细'].includes(key)?stockRows(s,key).length:typeof filter==='function'?s.objects.filter(filter).length:key==='变更'?cursor:'')+'</small>'
  btn.onclick=()=>go(key);nav.append(btn)
 }
 if(tab==='地图')return mapEditor({s,main,commit,check,paint,elements,toast,esc,state:mapState,locate:items=>{
  const key=['工程','复制人','喷泉','建筑','动物','植物','物资'].find(k=>items.every(o=>categories[k](o)))
  tab=key||'全部对象';query='';fieldKey='';selected=new Set(items.map(o=>o.index));render()
 }})
 if(tab==='变更'){
  main.innerHTML='<h2>变更记录</h2><p>点击版本恢复。历史缓存在当前页面，超过 128 MiB 会优先清除早期中间版本。</p>'
  history.forEach(({title},i)=>{
   const b=document.createElement('button');b.className='item '+(i===cursor?'active':'')
   b.textContent=(i===cursor?'● ':'')+i+'　'+title;b.onclick=()=>restore(i);main.append(b)
  });return
 }
 if(tab==='迁移')return transfer({s,main,run,commit})
 if(tab==='日报')return reports()
 if(tab==='延时回放'){dispose=timelapse(main);return}
 if(tab==='世界设置'){
  const options=settings(s),toggles=options.filter(x=>['Enabled','Disabled'].includes(x.f.v)&&x.name!=='SaveToCloud')
  main.innerHTML='<h2>世界设置</h2><section class="panel"><p>仅开放已有的开关项。世界种子、难度和云存档选项仅供查看。</p><div class="row"><button id="on">选中项启用</button><button id="off">选中项禁用</button></div>'+options.map(x=>'<label class="item"><input type="checkbox" value="'+toggles.indexOf(x)+'" '+(toggles.includes(x)?'':'disabled')+'><b>'+esc(displayName(x.name))+'</b>'+esc(displayName(x.f.v))+'</label>').join('')+'</section>'
  for(const [id,value] of [['#on','Enabled'],['#off','Disabled']])$(id).onclick=()=>{
   const rows=[...main.querySelectorAll('input:checked')].map(x=>toggles[+x.value])
   if(rows.length&&confirm('修改 '+rows.length+' 个世界设置，可能影响成就和难度。继续？'))commit('世界开关 '+value+' × '+rows.length,()=>setOptions(s,rows,value))
  }
  return
 }
 const filter=categories[tab]
 if(['库存明细','仓储'].includes(tab)){
  rows=stockRows(s,tab)
 }else if(typeof filter==='string'){
  const groups=new Map()
  for(const f of globalFields(filter)){
   const match=f.path.match(/(?:techs|schedules|spawnInfos)\[(\d+)\]\.(.+)/)
   if(!match)continue
   const index=+match[1]
   if(!groups.has(index))groups.set(index,{index,fields:[],name:'#'+(index+1)})
   const row=groups.get(index),path=match[2]
   if(['techId','name','id'].includes(path))row.name=f.v||row.name
   if(path==='complete')row.detail=f.v?'已完成':'未研究'
   if(path==='location_x')row.x=f.v
   if(path==='location_y')row.y=f.v
   row.fields.push({...f,path})
  }
  rows=[...groups.values()]
 }else rows=s.objects.filter(filter).map(o=>{
  const name=s.fields(o.part('MinionIdentity')).find(f=>f.path==='MinionIdentity.name')?.v||o.name
  const detail=tab==='复制人'?s.fields(o.part('MinionModifiers')).filter(f=>/HitPoints|Stress/.test(f.path)).map(f=>label(f.path.slice(3))+' '+Math.round(f.v)).join('　'):o.name==='DigPlacer'?'挖掘':task(o)?'建造':''
  const elem=o.part('PrimaryElement'),mat=elem&&elem.end-elem.p>=4?elements[s.d.getInt32(elem.p,true)]:null
  const block=o.name==='DigPlacer'?elements[s.cell(s.at(o)).id]:mat
  const text=['工程','建筑'].includes(tab)?[displayName(o.name),block?displayName(block):''].filter(Boolean).join(' · '):detail
  return {index:o.index,name,detail:text,x:o.x,y:o.y,o}
 })
 main.innerHTML='<h2>'+tab+'　<small>'+rows.length+' 条记录</small></h2><div class="grid"><section class="panel"><div class="row"><input id="search" placeholder="搜索名称或坐标　Ctrl K"><button id="all">全选结果</button><button id="clear">清空</button></div><div class="list"></div></section><aside class="panel"></aside></div>'
 if(tab==='星图')starGrid({s,main,commit,toast})
 $('#search').value=query;$('#search').oninput=e=>{query=e.target.value;drawList()}
 $('#all').onclick=()=>{for(const row of filtered())selected.add(row.index);drawList()}
 $('#clear').onclick=()=>{selected.clear();drawList()}
 drawList()
}
function filtered(){return rows.filter(r=>(r.name+' '+displayName(r.name)+' '+(r.detail||'')+' '+Math.floor(r.x)+','+Math.floor(r.y)).toLowerCase().includes(query.toLowerCase()))}
function drawList(){
 const list=$('.list'),scroll=list.scrollTop
 if(['建筑','工程','植物','动物','物资'].includes(tab)){
  list.onchange=null
  grouped(list,filtered(),selected,esc,inspect,r=>{
   mapState={cells:new Set([s.at(r.o)]),focus:true,solo:'全部'};go('地图')
  })
  list.scrollTop=scroll;inspect();return
 }
 list.innerHTML=filtered().map(r=>'<label class="item"><input type="checkbox" value="'+r.index+'" '+(selected.has(r.index)?'checked':'')+'>'+icon(r.name)+'<b>'+esc(displayName(r.name))+'</b><span>'+esc(r.detail||'')+'</span><span>'+(r.x!=null?Math.floor(r.x)+', '+Math.floor(r.y):'')+'</span></label>').join('')
 list.scrollTop=scroll
 list.onchange=e=>{const i=+e.target.value;selected.has(i)?selected.delete(i):selected.add(i);inspect()}
 inspect()
}
function fields(row,shared){
 if(row.fields&&!row.o)return row.fields
 const o=row.o,all=[]
 for(const c of o.parts){
  if(shared&&!shared.has(c.key))continue
  if(['Storage','WorldGenSpawner','ReportManager','Research','ScheduleManager','StateMachineController'].includes(c.key))continue
  const list=s.fields(c)
  const keys=new Map(list.filter(f=>/\.key(\.hash)?$/.test(f.path)).map(f=>[f.path.split(']')[0],f.v]))
  for(const f of list){
   if(/\.value(\.|$)/.test(f.path)&&keys.has(f.path.split(']')[0]))f.path=f.path.replace(/\[\d+\]/,'['+keys.get(f.path.split(']')[0])+']')
   if(/\.key(\.|$)|\.hash$|\.InstanceID$|\.attributeId$|NetworkIdentity|\.serializedTags|\.assignableProxy/.test(f.path))continue
   if(c.key==='ChoreConsumer')f.path=f.path.replace(/\[(-?\d+)\].value.priority/,(_,id)=>'.'+(chores.get(+id)||id)).replace('ChoreConsumer.choreGroupPriorities','工作优先级')
   if(c.key==='Accessorizer'&&f.path.endsWith('.Guid'))f.path='外观.'+f.v.split('.').pop().replace(/_\d+$/,'')
   if(c.key==='WearableAccessorizer'&&f.path.endsWith('.Guid'))f.path='服饰.'+f.path.split('value').pop()
   if(o.part('BuildingComplete')&&(/PrimaryElement.ElementID|constructionElements/.test(f.path)))continue
   all.push(f)
  }
 }
 return all
}
function inspect(){
 const aside=$('aside'),chosen=rows.filter(r=>selected.has(r.index)),n=chosen.length
 aside.innerHTML='<h3>已选 '+n+' 项</h3>'
 function action(title,fn,cls=''){
  const b=document.createElement('button');b.textContent=title;b.className=cls;b.onclick=fn;aside.append(b)
 }
 if(tab==='工程'){
  const complete=items=>{
   const digs=items.filter(o=>o.name==='DigPlacer').length
   if(items.length&&confirm('实验操作：挖掘 '+digs+' 格，建造 '+(items.length-digs)+' 项。清空挖掘格，不掉落矿物。施工物资随工地移除，缺料会补齐。设备、管线、模组可能异常，请用副本试载。'))commit('完工 '+items.length+' 项',()=>finish(s,items),true)
  }
  action('一键完成全部挖掘与建造',()=>complete(rows.map(r=>r.o)),'danger')
  if(n)action('完成选中工程',()=>complete(chosen.map(r=>r.o)))
 }
 if(tab==='库存明细')aside.insertAdjacentHTML('beforeend','<p>数量采用游戏内部单位。修改库存不会检查仓储容量或配方，请避免超载。</p>')
 if(!n){aside.insertAdjacentHTML('beforeend','<p>勾选左侧记录，可同时修改多个对象的同一参数。切换分类会清空选择。</p>');return}
 const showStock=()=>stockPanel({s,tab,chosen,aside,action,commit,toast,open:items=>{
  if(!items.length)return toast('容器为空')
  const keys=new Set(items.map(t=>t.start))
  tab='库存明细';query='';fieldKey='Units';selected=new Set(stockRows(s,tab).filter(r=>keys.has(r.item.start)).map(r=>r.index));render()
  $('.list input:checked')?.scrollIntoView({block:'nearest'})
 }})
 if(tab==='仓储')return showStock()
 if(chosen.every(r=>r.o?.part('Storage'))){
  action('编辑容器内容物',()=>{
   const indexes=new Set(chosen.map(r=>r.o.index))
   tab='仓储';selected=new Set(stockRows(s,tab).filter(r=>indexes.has(r.box.o.index)).map(r=>r.index));fieldKey='';query='';render()
   $('.list input:checked')?.scrollIntoView({block:'nearest'})
  })
 }
 const sharedParts=chosen.every(r=>r.o)?new Set(chosen[0].o.parts.map(c=>c.key).filter(k=>chosen.every(r=>r.o.part(k)))):null
 const blocks=new Map([['Worktime','工作'],['Sleep','就寝'],['Recreation','休息'],['Hygene','洗浴']])
 if(tab==='日程')for(const row of rows)for(const f of row.fields){
  if(!f.path.endsWith('.GroupId'))continue
  const name=row.fields.find(g=>g.path===f.path.replace(/GroupId$/,'name'))?.v
  if(name)blocks.set(f.v,name)
 }
 const maps=chosen.map(r=>new Map(fields(r,sharedParts).map(f=>[f.path,f])))
 const common=[...maps[0].keys()].filter(k=>maps.every(m=>m.get(k)?.t===maps[0].get(k).t))
 const top=k=>/^(状态|属性|MinionIdentity.name|MinionResume.total|complete|blocks|Geyser\.|Storage\.|PrimaryElement\.|Prioritizable|.*GridEntity\.m_location)/.test(k)?0:1
 common.sort((a,b)=>top(a)-top(b))
 if(common.length){
  aside.insertAdjacentHTML('beforeend','<input id="find" placeholder="筛选参数，如 压力"><label>共同字段<select id="key"></select></label><div id="value"></div>')
  const select=$('#key')
  function choices(){
   select.replaceChildren()
   for(const k of common)if((label(k)+k).toLowerCase().includes($('#find').value.toLowerCase()))select.add(new Option(label(k),k))
   if([...select.options].some(o=>o.value===fieldKey))select.value=fieldKey
   update()
  }
  function update(){
   fieldKey=select.value
   const box=$('#value');box.replaceChildren()
   if(!fieldKey)return
   const fs=maps.map(m=>m.get(fieldKey)),f=fs[0],same=fs.every(x=>x.v===f.v)
   if(!same){
    const preview=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('div')
    summary.textContent='查看选中项原值';list.className='list'
    for(const [i,row] of chosen.entries()){
     const line=document.createElement('div');line.className='item'
     line.textContent=displayName(row.name)+'　'+fmt(fs[i].v);list.append(line)
    }
    preview.append(summary,list);box.append(preview)
   }
   const id=fieldKey.endsWith('ElementID')||fieldKey==='element'
   const schedule=fieldKey.endsWith('.GroupId')
   const appearance=tab==='复制人'&&/^(外观|服饰)\./.test(fieldKey)
   const input=document.createElement(f.t===3||id||schedule||appearance?'select':'input')
   if(input.tagName==='SELECT'){
    const options=appearance&&tab==='复制人'?[...new Set(rows.flatMap(r=>fields(r).filter(f=>f.path===fieldKey).map(f=>f.v)))].map(v=>[v,v]):id?Object.entries(elements):schedule?blocks:[[0,'否'],[1,'是']]
    input.add(new Option('请选择',''))
    for(const [v,k] of options)input.add(new Option(displayName(k),v))
   }else{input.type=f.t===12?'text':'number';input.step='any'}
   if(same)input.value=f.v
   const title=document.createElement('label')
   title.textContent='当前值 · '+(same?(input.tagName==='SELECT'&&input.value!==''?input.selectedOptions[0].text:fmt(f.v)):'多种值，输入后统一修改')
   title.append(input);box.append(title)
   const btn=document.createElement('button');btn.className='primary';btn.textContent='应用到 '+n+' 项'
   btn.onclick=()=>{
    const value=input.value
    if(!value)return toast('请指定参数值')
    if(!top(fieldKey)||confirm('高级参数可能影响游戏逻辑。继续写入选中的字段？')){
     commit(label(fieldKey)+' → '+value+' × '+n,()=>{
      if(/^状态\.(Stress|HitPoints|Breath|Bladder|Stamina)$/.test(fieldKey)&&tab==='复制人')check(+value>=0&&+value<=100,'范围为 0–100')
      if(/\.priority_value$/.test(fieldKey))check(+value>=1&&+value<=9,'优先级为 1–9')
      if(/^工作优先级/.test(fieldKey))check(+value>=0&&+value<=5,'优先级为 0–5')
      if(/(Percent|Roll)$/.test(fieldKey))check(+value>=0&&+value<=1,'比例为 0–1')
      if(/(Temperature|Units|Calories|diseaseCount)$/.test(fieldKey))check(+value>=0,'不能为负数')
      const edits=fs.map(f=>[f,value])
      if(schedule)for(const m of maps)edits.push([m.get(fieldKey.replace(/GroupId$/,'name')),blocks.get(input.value)])
      return patch(s,edits)
     })
    }
   };box.append(btn)
  }
  select.onchange=update;$('#find').oninput=choices;choices()
 }else aside.insertAdjacentHTML('beforeend','<p>没有可一起编辑的共同字段。</p>')
 aside.insertAdjacentHTML('beforeend','<hr>')
 if(tab==='库存明细')return showStock()
 if(tab==='复制人'){
  function editCollection(kind,title,values){
   const details=document.createElement('details'),summary=document.createElement('summary'),sel=document.createElement('select')
   summary.textContent=title;details.append(summary);sel.multiple=true;sel.size=6
   for(const v of values)sel.add(new Option(displayName(v),v))
   details.append(sel)
   for(const add of [true,false]){
    const b=document.createElement('button');b.textContent=add?'添加选中项':'移除选中项'
    b.onclick=()=>{
     const keys=[...sel.selectedOptions].map(opt=>opt.value)
     if(keys.length&&confirm(title+' × '+n+'。不自动检查冲突、技能前置或士气，继续？'))commit(title+' '+keys.join(' / ')+' × '+n,()=>changeSet(s,chosen.map(r=>r.o),kind,keys,add))
    }
    details.append(b)
   }
   aside.append(details)
  }
  const roster=s.objects.filter(o=>o.part('MinionIdentity'))
  editCollection('skills','批量技能',[...new Set([...skills,...roster.flatMap(o=>s.fields(o.part('MinionResume')).filter(f=>f.path.includes('MasteryBySkillID')&&f.path.endsWith('.key')).map(f=>f.v))])])
  editCollection('traits','批量特质',[...new Set(roster.flatMap(o=>s.fields(o.part('Klei.AI.Traits')).map(f=>f.v)))])
  const preset={HitPoints:100,Stress:0,Breath:100,Bladder:0,Stamina:100,Calories:4000000}
  action('恢复六项生理状态',()=>commit('恢复生理状态 × '+n,()=>patch(s,maps.flatMap(m=>Object.entries(preset).filter(([k])=>m.has('状态.'+k)).map(([k,v])=>[m.get('状态.'+k),v])))))
  action('全部属性设为 20 级',()=>commit('属性 20 × '+n,()=>patch(s,maps.flatMap(m=>[...m.values()].filter(f=>/^属性.*\.level$/.test(f.path)).map(f=>[f,20])))))
 }
 if(tab==='建筑'){
  const sel=document.createElement('select')
  sel.add(new Option('选择目标建材',''))
  const mat=new Map()
  for(const o of s.objects.filter(o=>o.part('BuildingComplete'))){
   const fs=s.fields(o.part('Deconstructable')),hash=fs.find(f=>f.path.endsWith('[0].hash')),tag=fs.find(f=>f.path.endsWith('[0].name'))
   if(hash&&tag)mat.set(hash.v,tag.v)
  }
  for(const [id,name] of mat)sel.add(new Option(displayName(name),id))
  aside.append(sel)
  action('更换建筑材料',()=>{
   if(sel.value&&confirm('同步修改主体元素、拆除材料及普通实心砖地形。请确认材料适用于目标建筑。'))commit('更换建材 × '+n,()=>material(s,chosen.map(r=>r.o),+sel.value,mat.get(+sel.value)))
  })
 }
 if(tab==='喷泉'){
  const sel=document.createElement('select')
  for(const r of rows)sel.add(new Option(displayName(r.name)+' · '+Math.floor(r.x)+','+Math.floor(r.y),r.index))
  aside.append(sel)
  action('套用此喷泉类型与参数',()=>{
   if(confirm('复制来源喷泉配置，已分析状态和其他组件保留。继续？'))commit('替换喷泉 × '+n,()=>swapGeysers(s,chosen.map(r=>r.o),s.objects[+sel.value]),true)
  })
 }
 if(tab==='日程'){
  const details=document.createElement('details')
  details.innerHTML='<summary>批量排班</summary><p>勾选需要一起修改的时段，应用至选中的全部日程。</p>'
  for(let i=0;i<24;i++)if(common.includes('blocks['+i+'].GroupId')){
   const label=document.createElement('label'),cb=document.createElement('input')
   label.style.display='inline-block';label.style.width='25%';cb.type='checkbox';cb.value=i
   label.append(cb,String(i+1));details.append(label)
  }
  const opts=document.createElement('select')
  for(const [k,name] of blocks)opts.add(new Option(displayName(name),k))
  const b=document.createElement('button');b.textContent='应用排班'
  b.onclick=()=>{
   const slots=[...details.querySelectorAll('input:checked')].map(el=>'blocks['+el.value+'].')
   if(slots.length)commit('排班 '+slots.length+' 时段 × '+n,()=>patch(s,maps.flatMap(m=>slots.flatMap(k=>[[m.get(k+'GroupId'),opts.value],[m.get(k+'name'),blocks.get(opts.value)]]))))
  }
  details.append(opts,b);aside.append(details)
 }
 if(tab==='研究')action('完成选中科技',()=>commit('完成研究 × '+n,()=>patch(s,maps.map(m=>[m.get('complete'),1]))))
 if(chosen.every(r=>r.o&&Number.isFinite(r.x))){
  action('地图定位',()=>{
   const cells=new Set()
   for(const r of chosen)if(r.x>=0&&r.y>=0&&r.x<s.w&&r.y<s.h)cells.add(s.at(r.o))
   mapState={cells,focus:true,solo:'全部'};go('地图')
  })
 }
 if(chosen.every(r=>r.o&&!['SaveGame','Asteroid','Headquarters'].includes(r.o.name))){
  action('平移选中对象',()=>{
   const x=prompt('水平偏移格数','0'),y=prompt('垂直偏移格数','0')
   if(x&&y&&confirm('仅移动对象坐标，管线、地形和关联引用不会随动。继续？'))commit('平移 '+x+', '+y+' × '+n,()=>patch(s,chosen.flatMap(({o})=>{
    check(Number.isInteger(+x)&&Number.isInteger(+y));s.at({x:o.x+(+x),y:o.y+(+y)})
    return [[{p:o.start,t:10},o.x+(+x)],[{p:o.start+4,t:10},o.y+(+y)]]
   })))
  })
  if(chosen.every(r=>!r.o.part('MinionIdentity')))action('删除选中对象',()=>{
   if(confirm('删除 '+n+' 项可能留下失效引用、残留地形或丢失库存。继续？'))commit('删除 × '+n,()=>remove(s,chosen.map(r=>r.o)),true)
  },'danger')
 }
}
function reports(){
 const data=new Map()
 for(const f of globalFields('ReportManager')){
  const m=f.path.match(/^ReportManager.dailyReports\[(\d+)\].reportEntries\[(\d+)\].(reportType|accumulate|accPositive|accNegative)$/)
  if(!m||!Number.isFinite(f.v))continue
  const key=m[1]+'-'+m[2]
  if(!data.has(key))data.set(key,{day:+m[1]+1})
  data.get(key)[m[3]]=f.v
 }
 main.innerHTML='<h2>殖民地日报</h2><section class="panel"><select id="metric"></select><canvas width="960" height="320" style="display:block"></canvas><div class="list"></div></section>'
 const entries=[...data.values()],menu=$('#metric')
 for(const t of new Set(entries.map(e=>e.reportType)))menu.add(new Option('报告类型 #'+t,t))
 menu.onchange=()=>{
  const a=entries.filter(e=>e.reportType===+menu.value),ctx=$('main canvas').getContext('2d')
  const vals=a.map(e=>e.accumulate),lo=Math.min(0,...vals),hi=Math.max(1,...vals)
  ctx.clearRect(0,0,960,320);ctx.strokeStyle='#68e5c2';ctx.lineWidth=3;ctx.beginPath()
  vals.forEach((v,i)=>ctx.lineTo(10+940*i/Math.max(1,a.length-1),300-280*(v-lo)/(hi-lo)));ctx.stroke()
  $('.list').innerHTML=a.reverse().map(e=>'<div class="item">第 '+e.day+' 周期　净值 '+fmt(e.accumulate)+'　增加 '+fmt(e.accPositive)+'　减少 '+fmt(e.accNegative)+'</div>').join('')
 };menu.onchange()
}
