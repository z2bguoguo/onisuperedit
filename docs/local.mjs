import {unpack} from './zip.mjs'
export function timelapse(main){
 main.innerHTML=`<h2>殖民地延时回放</h2><section class="panel">
 <p>选择同一星球的多张周期截图或截图 ZIP，按文件名中的数字顺序播放。图片留在本机。</p>
 <div class="row"><input id="frames" type="file" accept="image/jpeg,image/png,image/webp,.zip" multiple><button id="play">播放</button>
 <select id="fps"><option>2</option><option selected>5</option><option>10</option><option>20</option></select> 帧 / 秒</div>
 <div class="row"><input type="range" min="0" max="0" value="0" id="slide"><span id="caption"></span></div>
 <img alt="" style="display:block;max-width:100%;max-height:65vh;margin:auto"></section>`
 const $=q=>main.querySelector(q),picker=$('#frames'),slider=$('#slide'),play=$('#play'),img=$('img'),speed=$('#fps')
 let files=[],timer,url,epoch=0,loading=false
 function stop(){clearInterval(timer);timer=null;play.textContent='播放'}
 async function draw(){
  const file=files[+slider.value],version=++epoch
  if(!file)return
  loading=true
  try{
   const data=file.read?new Blob([await file.read()]):file
   if(version!==epoch)return
   if(url)URL.revokeObjectURL(url)
   img.src=url=URL.createObjectURL(data);$('#caption').textContent=file.name
  }catch(e){stop();$('#caption').textContent=e.message}
  finally{if(version===epoch)loading=false}
 }
 picker.onchange=async()=>{
  stop();files=[];epoch++
  try{
   for(const f of picker.files){
    if(/\.zip$/i.test(f.name)){
     if(f.size>512*1024*1024)throw Error('截图 ZIP 请控制在 512 MiB 内')
     files.push(...unpack(new Uint8Array(await f.arrayBuffer()),/\.(png|jpe?g|webp)$/i))
    }else if(/^image\/(jpeg|png|webp)$/.test(f.type))files.push(f)
   }
   files.sort((a,b)=>a.name.localeCompare(b.name,'zh',{numeric:true}))
   slider.max=Math.max(0,files.length-1);slider.value=0;draw()
  }catch(e){$('#caption').textContent=e.message}
 }
 slider.oninput=draw;speed.onchange=stop
 play.onclick=()=>{
  if(timer||!files.length)return stop()
  play.textContent='暂停'
  timer=setInterval(()=>{if(loading)return;slider.value=(+slider.value+1)%files.length;draw()},1000/+speed.value)
 }
 return ()=>{epoch++;stop();if(url)URL.revokeObjectURL(url)}
}
