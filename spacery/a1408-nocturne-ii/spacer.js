'use strict';
const data={"gallery":false,"rooms":[{"key":"pokoj","name":"Pokój","x":65,"y":57.1,"yaw":-105,"pitch":-6,"angle":95,"photo":0,"to":[[1,-12,-25]]},{"key":"lazienka","name":"Łazienka","x":41,"y":25.8,"yaw":-21,"pitch":-14,"angle":99,"photo":5,"to":[[0,80,-36]]}],"styles":[{"name":"Nocturne II","tag":"A 1408 · 360°","num":"01","colors":["#463328","#AE8360","#D7C8B7"],"desc":"Wizualizacja koncepcyjna pokoju hotelowego na 14. piętrze. Wybierz pokój lub łazienkę na rzucie albo przejdź między nimi strzałką na panoramie.","shots":["media/panorama-pokoj.webp","media/panorama-lazienka.webp"],"thumbs":["media/pokoj-mini.webp","media/lazienka-mini.webp"]}],"photos":[["Pokój","media/pokoj.webp"],["Fotele","media/fotele.webp"],["Zabudowa","media/zabudowa.webp"],["Zagłówek","media/zaglowek.webp"],["Minibar","media/minibar.webp"],["Łazienka","media/lazienka.webp"],["Prysznic","media/prysznic.webp"],["Umywalka","media/umywalka.webp"]],"map":"plan.webp"};
'use strict';
const $=s=>document.getElementById(s), stage=$('stage'),modal=$('modal'), names=data.rooms, styles=data.styles, single=styles.length===1;
const paths={prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',open:'M6 18 18 6M6 6h12v12',up:'m6 15 6-6 6 6',home:'M4 10a8 8 0 1 1 1 7M4 4v6h6',all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',screen:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',close:'m6 6 12 12M6 18 18 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',pan:'M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
for(let k of ['prev','next','info','screen','home','close','all','plus','minus'])$(k).insertAdjacentHTML('afterbegin',icon(k));
$('rooms').insertAdjacentHTML('beforeend',icon('down'));
const clamp=(a,b,c)=>Math.min(c,Math.max(a,b)),rad=Math.PI/180,fmt=i=>String(i+1).padStart(2,'0');
const startKey=location.hash.slice(1);
const startPhoto='abcehdgf'.indexOf(startKey);
const startRoom=startKey==='q'||startPhoto>=5?'lazienka':startKey;
let active=single?0:-1,room=Math.max(0,names.findIndex(r=>r.key===startRoom)),yaw=0,pitch=0,zoom=1,request=0,markers=[],revision=0;
function error(msg){$('failure').textContent=msg;$('failure').hidden=false}
function reset(){yaw=names[room].yaw;pitch=names[room].pitch;zoom=1;schedule()}
const images=new Map();
function load(url){
 if(!images.has(url)){
  const img=new Image();img.src=url;
  images.set(url,img.decode().then(()=>img).catch(err=>{images.delete(url);throw err}))
 }
 return images.get(url)
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let motion=null;
function prepareMove(s,heading){
 if(s.current<0||reduced.matches||!s.cv.width)return null;
 const layer=document.createElement('canvas');
 layer.width=s.cv.width;layer.height=s.cv.height;
 const ctx=layer.getContext('2d',{alpha:false});
 ctx.drawImage(s.cv,0,0);
 // If the visitor changes direction mid-move, keep the visible blend.
 if(motion){
  const m=motion,scale=m.scale,w=layer.width,h=layer.height;
  ctx.globalAlpha=m.alpha;
  ctx.drawImage(m.layer,(1-scale)*w*m.origin,(1-scale)*h*.5,w*scale,h*scale);
  finishMove()
 }
 const bearing=names[s.current].to[0][1];
 const origin=.5+.38*Math.sin((bearing-heading)*rad);
 layer.setAttribute('aria-hidden','true');
 layer.style.cssText='pointer-events:none;transform-origin:'+origin*100+'% 50%;will-change:opacity,transform';
 s.el.append(layer);
 return {layer,origin,start:0,alpha:1,scale:1}
}
function finishMove(){
 if(!motion)return;
 motion.layer.remove();motion=null;
 $('jumps').style.opacity='';
}
function advanceMove(){
 if(!motion)return 1;
 if(!motion.start)motion.start=performance.now();
 const t=clamp((performance.now()-motion.start)/720,0,1);
 if(t>=1||reduced.matches){finishMove();return 1}
 const smooth=v=>v*v*(3-2*v);
 const m=motion;
 m.scale=1+.13*smooth(t);
 m.alpha=1-smooth(clamp((t-.10)/.75,0,1));
 m.layer.style.transform='scale('+m.scale+')';
 m.layer.style.opacity=m.alpha;
 $('jumps').style.opacity=smooth(clamp((t-.5)*2,0,1));
 schedule();
 return 1+.095*(1-smooth(t))
}
function perspective(w,h){
 const a=w/h,tan=Math.tan(names[room].angle*rad/2);
 return Math.min(1.46,Math.max(.5,tan/a))*zoom
}
// Wspólny układ sferyczny obu trybów. W środku obrazu panoramy jest północ rzutu.
const vs='attribute vec2 p; varying vec2 uv;void main(){uv=p;gl_Position=vec4(p,0.,1.);}';
const fs=`precision highp float;
varying vec2 uv;
uniform vec4 view;
uniform sampler2D photo;
uniform vec2 px;
void main(){
 vec2 p=uv*view.zw;
 float ty=cos(view.y),sy=sin(view.y);
 vec3 d=normalize(vec3(p.x,ty*p.y+sy,ty-sy*p.y));
 vec2 t=vec2(0.5+(atan(d.x,d.z)+view.x)*0.15915494309,0.5-asin(clamp(d.y,-1.,1.))*0.31830988618);
 t.x=fract(t.x);
 vec3 c=texture2D(photo,t).rgb;
 vec3 n=0.25*(texture2D(photo,vec2(fract(t.x+px.x),t.y)).rgb+texture2D(photo,vec2(fract(t.x-px.x),t.y)).rgb+
 texture2D(photo,t+vec2(0.,px.y)).rgb+texture2D(photo,t-vec2(0.,px.y)).rgb);
 gl_FragColor=vec4(clamp(c+clamp(.43*(c-n),-.036,.036),0.,1.),1.);
}`;
function viewer(canvas){
 const opts={alpha:false,antialias:false,preserveDrawingBuffer:true,depth:false,stencil:false};
 const gl=canvas.getContext('webgl',opts);
 if(!gl)return cpu(canvas);
 const program=gl.createProgram();
 function shader(type,str){
  let s=gl.createShader(type);gl.shaderSource(s,str);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,vs);shader(gl.FRAGMENT_SHADER,fs);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 for(let key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 for(let key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
 let view=gl.getUniformLocation(program,'view'),px=gl.getUniformLocation(program,'px');
 canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 return {set(img){
  const maxTex=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if(img.width>maxTex){
    const small=document.createElement('canvas');
    small.width=maxTex;small.height=maxTex/2;
    const ctx=small.getContext('2d');ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,0,0,small.width,small.height);img=small;
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.uniform2f(px,1.15/img.width,1.15/img.height)
 }, draw(t,a){gl.viewport(0,0,canvas.width,canvas.height);gl.uniform4f(view,yaw*rad,pitch*rad,t*a,t);gl.drawArrays(gl.TRIANGLES,0,3)}}
}
function cpu(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),source=document.createElement('canvas'),s=source.getContext('2d',{willReadFrequently:true});
 let pixels,W,H;
 return {slow:true,set(img){
 W=source.width=img.width;H=source.height=img.height;s.drawImage(img,0,0);
 pixels=new Uint32Array(s.getImageData(0,0,W,H).data.buffer);
 },draw(t,a){
 let w=canvas.width,h=canvas.height,frame=ctx.createImageData(w,h),out=new Uint32Array(frame.data.buffer),sy=Math.sin(pitch*rad),cy=Math.cos(pitch*rad);
 for(let y=0;y<h;y++){
 const v=(1-2*(y+.5)/h)*t,Y=cy*v+sy,Z=cy-sy*v;
 for(let x=0;x<w;x++){
 let X=(2*(x+.5)/w-1)*t*a;
 let u=Math.floor((.5+(Math.atan2(X,Z)+yaw*rad)/(2*Math.PI))*W);
 let r=clamp(Math.floor((.5-Math.atan2(Y,Math.sqrt(X*X+Z*Z))/Math.PI)*H),0,H-1);
 out[y*w+x]=pixels[r*W+(u%W+W)%W]
 }}ctx.putImageData(frame,0,0)
 }}
}
function schedule(){if(!request)request=requestAnimationFrame(draw)}
function draw(){
 request=0;
 for(let s of cards){
  if(s.el.hidden||!s.ready)continue;
  const w=s.el.clientWidth,h=s.el.clientHeight;if(!w||!h)continue;
  const ratio=s.renderer.slow?Math.min(1,720/w):Math.min(2,window.devicePixelRatio||1,2400/w);
  let W=Math.round(w*ratio),H=Math.round(h*ratio);
  if(s.cv.width!==W||s.cv.height!==H){s.cv.width=W;s.cv.height=H}
  let t=perspective(w,h)*advanceMove();
  s.renderer.draw(t,w/h);
  if(active>=0)positionMarkers(w,h,t)
 }
}
function positionMarkers(w,h,t){
 const cp=Math.cos(pitch*rad),sp=Math.sin(pitch*rad);
 for(let {el,az,elv} of markers){
  const u=(az-yaw)*rad,e=elv*rad;
  const X=Math.cos(e)*Math.sin(u),Y=Math.sin(e),Z=Math.cos(e)*Math.cos(u);
  const F=cp*Z+sp*Y,x=w/2+X*h/(2*t*F),y=h/2-(cp*Y-sp*Z)*h/(2*t*F);
  const edge=F<.05||x<55||x>w-55||y<75||y>h-35||(x>w-96&&y>h-160);
  const left=X<0, narrow=h<330;
  el.hidden=false;el.classList.toggle('edge',edge);
  el.classList.toggle('left',left);
  el.style.left=(edge?(left?67:w-67):x)+'px';
  el.style.top=(edge?(narrow?44:h*.5):y)+'px';
 }
}
function updateJumps(){
 const root=$('jumps');root.replaceChildren();markers=[];
 if(active===-1)return;
 for(let [dest,az,elv] of names[room].to){
  const el=document.createElement('button');el.className='jump';el.hidden=true;el.innerHTML=icon('up')+'<span>'+names[dest].name+'</span>';
  el.setAttribute('aria-label','Przejdź do widoku „'+names[dest].name+'”');
  el.dataset.dest=dest;el.onclick=()=>go(dest);root.appendChild(el);markers.push({el,az,elv})
 }
}
function go(next,keep=false){
 const heading=yaw;
 room=(next+names.length)%names.length;
 $('counter').textContent=fmt(room)+' / '+fmt(names.length-1);
 $('label').textContent=names[room].name;
 if(!keep)reset();
 if(location.hash!=='#'+names[room].key)location.replace('#'+names[room].key);
 const seq=++revision;
 updateJumps();
 for(const [i,s] of cards.entries()){
  if(s.el.hidden)continue;
  if(s.current===room){$('failure').hidden=true;s.ready=true;s.el.removeAttribute('aria-busy');continue}
  s.ready=false;s.el.setAttribute('aria-busy','true');
  if(s.current>=0)s.el.classList.add('loaded');
  load(styles[i].shots[room]).then(img=>{
   if(seq!==revision)return;
   const move=prepareMove(s,heading);
   s.renderer.set(img);motion=move;
   s.ready=true;s.current=room;s.el.removeAttribute('aria-busy');$('failure').hidden=true;
   if(move){$('jumps').style.opacity=0}
   schedule();
   if(images.size===1&&!navigator.connection?.saveData){
    const other=styles[i].shots[1-room];
    setTimeout(()=>load(other).catch(()=>{}),350)
   }
  }).catch(()=>seq===revision&&error('Nie udało się otworzyć panoramy. Otwórz pobrany plik w przeglądarce.'))
 }
 schedule()
}
let pair=[],arrows=false;
$('arrows').onclick=()=>{
 arrows=!arrows;
 $('arrows').setAttribute('aria-pressed',String(arrows));
 $('arrows').title=(arrows?'Ukryj':'Pokaż')+' strzałki';
 $('arrows').setAttribute('aria-label',$('arrows').title);
 $('jumps').hidden=!arrows||active<0;
 schedule()
};
function mode(i){
 active=i;
 let full=i>=0;
 document.body.classList.toggle('full',full);
 for(let [j,c] of cards.entries()){
  c.el.hidden=full?i!==j:pair.length===2&&!pair.includes(j);
  c.cv.setAttribute('aria-label',styles[j].name+' · widok 360°');
  c.tab.setAttribute('aria-pressed',String(j===i))
 }
 document.body.classList.toggle('pair',pair.length===2);
 $('pair').hidden=full||styles.length<3;
 $('pair').textContent=pair.length?'Zmień parę':'Porównaj dwa style';
 $('all').hidden=single||(!full&&pair.length===0);
 $('all').querySelector('span').textContent=full?'Porównaj':'Wszystkie';
 $('switch').hidden=!full||single;
 $('jumps').hidden=!full||!arrows;$('zoom').hidden=!full;
 $('hint').innerHTML=icon('pan')+(full?'Przeciągnij, aby się rozejrzeć':'Przeciągnij, aby obrócić widoki');
 $('credit').textContent=single?styles[0].name+' · '+styles[0].tag:'Wizualizacja koncepcyjna  ·  A 1408';
 go(room,true)
}
function magnify(d){zoom=clamp(zoom*d,.42,1.34);schedule()}
function gestures(cv,i){
 let fingers=new Map(),initial=null,dragged=false,dist=0;
 const space=()=>{let [a,b]=Array.from(fingers.values());return Math.hypot(a.x-b.x,a.y-b.y)};
 cv.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  cv.setPointerCapture(e.pointerId);
  let point={x:e.clientX,y:e.clientY};fingers.set(e.pointerId,point);
  if(fingers.size===1){initial=point;dragged=false}else{dist=space();dragged=true}
  document.body.classList.add('dragging')
 });
 cv.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId))return;
  const old=fingers.get(e.pointerId),x=e.clientX,y=e.clientY;
  fingers.set(e.pointerId,{x,y});
  if(fingers.size>1){let now=space();if(dist>1&&now>1)magnify(dist/now);dist=now;return}
  if(Math.hypot(x-initial.x,y-initial.y)>5)dragged=true;
  const h=cv.clientHeight,step=2*Math.atan(perspective(cv.clientWidth,h))/h/rad;
  yaw=(yaw-(x-old.x)*step)%360;pitch=clamp(pitch+(y-old.y)*step,-89,89);schedule()
 });
 function end(e){
  if(!fingers.delete(e.pointerId))return;
  if(!fingers.size){
   document.body.classList.remove('dragging');
   if(e.type==='pointerup'&&!dragged&&active===-1)mode(i)
  }
 }
 for(let e of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(e,end);
 cv.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(clamp(e.deltaY,-100,100)*.0018))},{passive:false});
}
function card(style,i){
 const el=document.createElement('article');
 el.className='scene';
 el.innerHTML='<canvas></canvas><div class="caption"><div><div class="names"><h2>'+style.name+'</h2></div><p class="subtitle">'+style.tag+'</p></div><button class="open" aria-label="Otwórz spacer '+style.name+'"><span>Spacer 360°</span>'+icon('open')+'</button></div>';
 stage.insertBefore(el,$('jumps'));
 const cv=el.querySelector('canvas'),tab=document.createElement('button');
 tab.innerHTML='<span class="dot" style="background:'+style.colors[0]+'"></span>'+style.name;
 tab.onclick=el.querySelector('button').onclick=()=>mode(i);
 $('switch').appendChild(tab);
 gestures(cv,i);
 return {el,cv,tab,renderer:viewer(cv),ready:false,current:-1}
}
document.body.classList.add('n'+styles.length);
const cards=styles.map(card);
if(single)document.body.classList.add('individual');
function dialog(html){
 $('content').innerHTML=html;modal.showModal();modal.scrollTop=0
}
$('info').onclick=()=>{
 dialog('<div class="eyebrow">My Town &nbsp; / &nbsp; Pokój hotelowy A 1408 &nbsp; · &nbsp; ok. 27 m²</div><h2>'+(single?'Koncepcja wnętrza':styles.length===2?'Nocturne II':'Sześć koncepcji wnętrza')+'</h2>'+
 styles.map(s=>'<section class="note"><h3>'+s.name+'<span class="chips">'+s.colors.map(c=>'<span style="background:'+c+'"></span>').join('')+'</span></h3><p>'+s.desc+'</p></section>').join('')+
 '<p class="small">Przeciągnij obraz, aby się rozejrzeć. Użyj kółka myszy lub dwóch palców, aby zmienić powiększenie. Ikona oka ukrywa i pokazuje strzałki przejścia. Kliknij nazwę widoku u góry, aby przejść do innego pomieszczenia.'+(single?'':' Klawisze '+Number(styles[0].num)+'–'+Number(styles[styles.length-1].num)+' wybierają wersję, a Esc przywraca porównanie.')+'</p>')
};
$('rooms').onclick=()=>{
 const index=active>=0?active:(pair[0]??0);
 const rooms=names.map((p,i)=>'<button data-idx="'+i+'" class="'+(i===room?'on':'')+'"><img alt="" src="'+styles[index].thumbs[i]+'"><span><small>'+fmt(i)+'</small>'+p.name+'</span></button>').join('');
 const dots=names.map((p,i)=>'<button class="pin '+(i===room?'on':'')+'" aria-label="'+fmt(i)+' · '+p.name+'" data-idx="'+i+'" title="'+p.name+'" style="left:'+p.x+'%;top:'+p.y+'%">'+fmt(i)+'</button>').join('');
 dialog('<div class="eyebrow">A 1408 &nbsp; / &nbsp; 360°</div><h2>Wybierz widok</h2><nav id="viewTabs"><button aria-pressed="true" id="listTab">Widoki</button><button aria-pressed="false" id="mapTab">Rzut pokoju</button></nav><div id="roomgrid">'+rooms+'</div><div id="maparea" hidden><div id="map"><img alt="Rzut A 1408" src="'+data.map+'">'+dots+'</div><p class="small" id="pintitle">Wybierz numer na rzucie, aby przejść do widoku.</p></div>');
 for(let b of modal.querySelectorAll('[data-idx]')){
  b.onclick=()=>{modal.close();go(+b.dataset.idx)};
  b.onpointerenter=b.onfocus=()=>{$('pintitle').textContent=fmt(+b.dataset.idx)+'  /  '+names[+b.dataset.idx].name}
 }
 const plan=open=>{ $('roomgrid').hidden=open;$('maparea').hidden=!open;$('listTab').setAttribute('aria-pressed',String(!open));$('mapTab').setAttribute('aria-pressed',String(open)) };
 $('listTab').onclick=()=>plan(false);
 $('mapTab').onclick=()=>plan(true)
};
$('planNow').onclick=()=>{$('rooms').click();$('mapTab').click()};
function backToGrid(){
 if(active<0 || (pair.length&&!pair.includes(active)))pair=[];
 mode(-1);
}
$('pair').onclick=()=>{
 let chosen=[...pair];
 dialog('<div class="eyebrow">A 1408 &nbsp; / &nbsp; Porównanie</div><h2>Wybierz dwa style</h2><p>Oba widoki będą obracać się razem.</p><div id="pairlist">'+styles.map((s,i)=>'<button data-pair="'+i+'"><img alt="" src="'+s.thumbs[room]+'">'+s.name+'</button>').join('')+'</div><button id="applypair">Porównaj</button><button id="pairreset">Pokaż wszystkie</button>');
 const buttons=Array.from($('pairlist').children);
 function refresh(){
  $('applypair').disabled=chosen.length!==2;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(chosen.includes(i))));
 }
 buttons.forEach((b,i)=>b.onclick=()=>{chosen=chosen.includes(i)?chosen.filter(k=>k!==i):chosen.concat(i).slice(-2);refresh()});
 refresh();
 $('pairreset').onclick=()=>{pair=[];modal.close();mode(-1)};
 $('applypair').onclick=()=>{pair=chosen.sort();modal.close();mode(-1)};
};
$('all').onclick=backToGrid;$('prev').onclick=()=>go(room-1);$('next').onclick=()=>go(room+1);
$('home').onclick=reset;$('close').onclick=()=>modal.close();
$('plus').onclick=()=>magnify(.81);$('minus').onclick=()=>magnify(1/.81);
$('screen').hidden=!document.fullscreenEnabled;
$('screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}});
window.addEventListener('keydown',e=>{
 if(modal.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(!single&&/^[1-7]$/.test(e.key)){const i=styles.findIndex(s=>Number(s.num)===Number(e.key));if(i>=0)return mode(i)}
 switch(e.key){
  case 'Escape':if(!single)backToGrid();break;
  case 'ArrowLeft':yaw-=4;break;case 'ArrowRight':yaw+=4;break;
  case 'ArrowUp':pitch=Math.min(89,pitch+4);break;case 'ArrowDown':pitch=Math.max(-89,pitch-4);break;
  case 'Home':reset();break;
  case 'PageUp':go(room-1);break;case 'PageDown':go(room+1);break;
  case '+':magnify(.9);break;case '-':magnify(1/.9);break;
  default:return
 }e.preventDefault();schedule()
});
new ResizeObserver(schedule).observe(stage);
reset();mode(active);$('arrows').click();
if(data.gallery&&single&&data.photos.length){
 let idx=0,photoSeq=0;
 const show=i=>{
  idx=(i+data.photos.length)%data.photos.length;
  const [title,src]=data.photos[idx];
  const current=++photoSeq,prev=$('still'),shot=new Image();
  shot.src=src;shot.alt=title;shot.id='still';
  shot.ontouchstart=prev.ontouchstart;shot.ontouchend=prev.ontouchend;
  shot.decode().then(()=>{
   if(current!==photoSeq||!prev.isConnected)return;
   prev.replaceWith(shot);
   if(prev.src&&!reduced.matches){
    prev.removeAttribute('id');prev.alt='';
    prev.style.cssText='position:absolute;inset:0 auto auto 0;pointer-events:none';
    shot.after(prev);
    const fade=prev.animate([{opacity:1},{opacity:0}],{duration:340,easing:'ease-in-out'});
    fade.onfinish=()=>prev.remove()
   }
   $('photoTitle').textContent=fmt(idx)+' / '+fmt(data.photos.length-1)+'  ·  '+title
  }).catch(()=>{if(current===photoSeq)$('photoTitle').textContent='Błąd wczytywania zdjęcia'})
 };
 $('photos').hidden=false;
 $('photos').onclick=()=>{
  modal.classList.add('photos');
  dialog('<img id="still" alt=""><nav><button id="leftShot" class="round" aria-label="Poprzednie zdjęcie">'+icon('prev')+'</button><span id="photoTitle" aria-live="polite"></span><button id="rightShot" class="round" aria-label="Następne zdjęcie">'+icon('next')+'</button></nav>');
  $('leftShot').onclick=()=>show(idx-1);$('rightShot').onclick=()=>show(idx+1);
  let startX=0;
  $('still').ontouchstart=e=>{startX=e.touches[0].clientX};
  $('still').ontouchend=e=>{const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>50)show(idx-Math.sign(dx))};
  show(names[room].photo)
 };
 modal.addEventListener('keydown',e=>{if(modal.classList.contains('photos')&&['ArrowLeft','ArrowRight'].includes(e.key)){show(idx+(e.key==='ArrowLeft'?-1:1));e.preventDefault()}});
 modal.addEventListener('close',()=>modal.classList.remove('photos'))
 if(startKey==='galeria'||(startKey.length===1&&startPhoto>=0)){
  $('photos').click();
  if(startPhoto>=0)show(startPhoto)
 }
}
if(startKey==='rzut')$('planNow').click();
