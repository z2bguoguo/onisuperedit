export function timelapse(main){
 main.innerHTML=`<h2>殖民地延时回放</h2><section class="panel">
 <p>选择同一星球的多张周期截图，按文件名中的数字顺序播放。图片留在本机。</p>
 <div class="row"><input id="frames" type="file" accept="image/jpeg,image/png,image/webp" multiple><button id="play">播放</button>
 <select id="fps"><option>2</option><option selected>5</option><option>10</option><option>20</option></select> 帧 / 秒</div>
 <div class="row"><input type="range" min="0" max="0" value="0" id="slide"><span id="caption"></span></div>
 <img alt="" style="display:block;max-width:100%;max-height:65vh;margin:auto"></section>`
 const $=q=>main.querySelector(q),picker=$('#frames'),slider=$('#slide'),play=$('#play'),img=$('img'),speed=$('#fps')
 let files=[],timer,url
 function stop(){clearInterval(timer);timer=null;play.textContent='播放'}
 function draw(){
  if(url)URL.revokeObjectURL(url)
  const file=files[+slider.value]
  if(!file)return
  img.src=url=URL.createObjectURL(file);$('#caption').textContent=file.name
 }
 picker.onchange=()=>{
  stop()
  files=[...picker.files].filter(f=>/^image\/(jpeg|png|webp)$/.test(f.type)).sort((a,b)=>a.name.localeCompare(b.name,'zh',{numeric:true}))
  slider.max=Math.max(0,files.length-1);slider.value=0;draw()
 }
 slider.oninput=draw;speed.onchange=stop
 play.onclick=()=>{
  if(timer||!files.length)return stop()
  play.textContent='暂停'
  timer=setInterval(()=>{slider.value=(+slider.value+1)%files.length;draw()},1000/+speed.value)
 }
 return ()=>{stop();if(url)URL.revokeObjectURL(url)}
}
