'use strict';
const data={"rooms":[{"key":"suite","name":"Salon","x":64.4,"y":39.23,"yaw":-173,"pitch":-8,"angle":87,"photo":1,"to":[[1,-162,-24],[2,-175,-51],[5,-106,-17]]},{"key":"salon","name":"Widok na aneks","x":58.12,"y":68.79,"yaw":31,"pitch":-7,"angle":91,"photo":0,"to":[[0,12,-20],[10,144,-20]]},{"key":"kuchnia","name":"Kuchnia","x":63.23,"y":45.85,"yaw":-11,"pitch":-9,"angle":100,"photo":2,"to":[[0,9,-47],[5,-89,-20],[4,117,-28]]},{"key":"jadalnia","name":"Półwysep","x":84.05,"y":52.33,"yaw":-41,"pitch":-6,"angle":102,"photo":3,"to":[[4,-94,-41]]},{"key":"wypoczynek","name":"Przy oknie","x":76.83,"y":52.88,"yaw":-116,"pitch":-7,"angle":95,"photo":4,"to":[[2,-63,-22],[3,86,-42]]},{"key":"wejscie","name":"Przejście","x":45.6,"y":45.51,"yaw":87,"pitch":-7,"angle":94,"photo":5,"to":[[0,73,-36],[2,91,-22],[6,-92,-27],[9,-29,-17]]},{"key":"hol","name":"Przedpokój","x":34.9,"y":45.95,"yaw":-21,"pitch":-4,"angle":102,"photo":5,"to":[[5,88,-22],[7,-90,-24],[8,-47,-16],[9,40,-14]]},{"key":"szafa","name":"Przy wejściu","x":26.05,"y":45.96,"yaw":24,"pitch":-4,"angle":100,"photo":5,"to":[[6,90,-20],[8,6,-17]]},{"key":"sypialnia","name":"Sypialnia","x":27.68,"y":23.5,"yaw":-93,"pitch":-7,"angle":87,"photo":6,"to":[[6,179,-13],[7,-165,-29]]},{"key":"lazienka","name":"Łazienka","x":40.13,"y":33.7,"yaw":-52,"pitch":-5,"angle":107,"photo":7,"to":[[5,167,-17],[6,-174,-30]]},{"key":"loggia","name":"Loggia","x":57.98,"y":80.83,"yaw":33,"pitch":-10,"angle":98,"photo":8,"to":[[1,34,-23]]}],"styles":[{"name":"Grafit 09","tag":"Zachód · 5K","num":"09","colors":["#433930","#242320","#bba896","#6a605c","#a17b61"],"desc":"C.31 o zachodzie słońca. 11 panoram 5120 × 2560 px i 9 zdjęć z makietą. Widok za oknami jest poglądowy.","shots":["panoramy/suite.webp","panoramy/salon.webp","panoramy/kuchnia.webp","panoramy/jadalnia.webp","panoramy/wypoczynek.webp","panoramy/wejscie.webp","panoramy/hol.webp","panoramy/szafa.webp","panoramy/sypialnia.webp","panoramy/lazienka.webp","panoramy/loggia.webp"],"thumbs":["miniatury/suite.jpg","miniatury/salon.jpg","miniatury/kuchnia.jpg","miniatury/jadalnia.jpg","miniatury/wypoczynek.jpg","miniatury/wejscie.jpg","miniatury/hol.jpg","miniatury/szafa.jpg","miniatury/sypialnia.jpg","miniatury/lazienka.jpg","miniatury/loggia.jpg"]}],"photos":[["Przy sofie","zdjecia/salon.webp"],["Salon","zdjecia/strefa-dzienna.webp"],["Kuchnia","zdjecia/kuchnia.webp"],["Przy półwyspie","zdjecia/przy-oknie.webp"],["Półwysep","zdjecia/polwysep.webp"],["Przedpokój","zdjecia/hol.webp"],["Sypialnia","zdjecia/sypialnia.webp"],["Łazienka","zdjecia/lazienka.webp"],["Makieta","zdjecia/makieta.webp"]],"map":"plan.png"};

'use strict';
const $=s=>document.getElementById(s), stage=$('stage'),modal=$('modal'), names=data.rooms, styles=data.styles, single=styles.length===1;
const paths={prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',open:'M6 18 18 6M6 6h12v12',up:'m6 15 6-6 6 6',home:'M4 10a8 8 0 1 1 1 7M4 4v6h6',all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',screen:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',close:'m6 6 12 12M6 18 18 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',pan:'M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
for(let k of ['prev','next','info','screen','home','close','all','plus','minus'])$(k).insertAdjacentHTML('afterbegin',icon(k));
$('rooms').insertAdjacentHTML('beforeend',icon('down'));
const clamp=(a,b,c)=>Math.min(c,Math.max(a,b)),rad=Math.PI/180,fmt=i=>String(i+1).padStart(2,'0');
let active=single?0:-1,room=Math.max(0,names.findIndex(r=>r.key===location.hash.slice(1))),yaw=0,pitch=0,zoom=1,request=0,markers=[],revision=0;
function error(msg){$('failure').textContent=msg;$('failure').hidden=false}
function reset(){yaw=names[room].yaw;pitch=names[room].pitch;zoom=1;schedule()}
const images=new Map();
async function load(url){
 if(images.has(url))return images.get(url);
 let img=new Image();img.src=url;
 await img.decode();
 if(images.size>=2)images.delete(images.keys().next().value);
 images.set(url,img);return img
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
  let t=perspective(w,h);
  s.renderer.draw(t,w/h);
  if(active>=0)positionMarkers(w,h,t)
 }
}
function positionMarkers(w,h,t){
 const cp=Math.cos(pitch*rad),sp=Math.sin(pitch*rad),set=[];
 for(let {el,az,elv} of markers){
  const u=(az-yaw)*rad,e=elv*rad;
  const X=Math.cos(e)*Math.sin(u),Y=Math.sin(e),Z=Math.cos(e)*Math.cos(u);
  const F=cp*Z+sp*Y,x=w/2+X*h/(2*t*F),y=h/2-(cp*Y-sp*Z)*h/(2*t*F);
  el.hidden=F<.05||x<26||x>w-26||y<30||y>h-31||(x>w-90&&y>h-130)||set.some(v=>Math.hypot(v[0]-x,v[1]-y)<46);
  el.classList.remove('edge','left');
  if(!el.hidden){el.style.left=x+'px';el.style.top=y+'px';set.push([x,y])}
 }
 // MY-TOWN: gdy w kadrze nie ma strzałki, najbliższe przejście czeka przy krawędzi
 if(!set.length&&markers.length){
  const kat=m=>((m.az-yaw)%360+540)%360-180,m=markers.reduce((a,b)=>Math.abs(kat(b))<Math.abs(kat(a))?b:a),left=kat(m)<0;
  m.el.hidden=false;m.el.classList.add('edge');m.el.classList.toggle('left',left);
  m.el.style.left=left?'16px':'calc(100% - 16px)';m.el.style.top='50%';
 }
}
function updateJumps(){
 const root=$('jumps');root.replaceChildren();markers=[];
 if(active===-1)return;
 for(let [dest,az,elv] of names[room].to){
  const el=document.createElement('button');el.className='jump';el.innerHTML=icon('up')+'<span>'+names[dest].name+'</span>';
  el.setAttribute('aria-label','Przejdź do widoku „'+names[dest].name+'”');
  el.dataset.dest=dest;el.onclick=()=>go(dest);root.appendChild(el);markers.push({el,az,elv})
 }
}
function go(next,keep=false){
 room=(next+names.length)%names.length;
 $('counter').textContent=fmt(room)+' / '+names.length;
 $('label').textContent=names[room].name;
 if(!keep)reset();
 if(location.hash!=='#'+names[room].key)location.replace('#'+names[room].key);
 const seq=++revision;
 updateJumps();
 for(const [i,s] of cards.entries()){
  if(s.el.hidden)continue;
  if(s.current===room){s.ready=true;s.el.removeAttribute('aria-busy');continue}
  s.ready=false;s.el.setAttribute('aria-busy','true');
  load(styles[i].shots[room]).then(img=>{
   if(seq!==revision)return;
   s.renderer.set(img);s.ready=true;s.current=room;s.el.removeAttribute('aria-busy');$('failure').hidden=true;schedule()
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
 $('credit').textContent=single?styles[0].name+' · '+styles[0].tag:'Wizualizacja koncepcyjna  ·  C.31';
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
 dialog('<div class="eyebrow">My Town &nbsp; / &nbsp; Apartament C.31 &nbsp; · &nbsp; 38,71 m²</div><h2>'+(single?'Koncepcja wnętrza':styles.length===2?'Grafit w dwóch odsłonach':'Sześć koncepcji wnętrza')+'</h2>'+
 styles.map(s=>'<section class="note"><h3>'+s.name+'<span class="chips">'+s.colors.map(c=>'<span style="background:'+c+'"></span>').join('')+'</span></h3><p>'+s.desc+'</p></section>').join('')+
 '<p class="small">Przeciągnij obraz, aby się rozejrzeć. Użyj kółka myszy lub dwóch palców, aby zmienić powiększenie. Ikona oka ukrywa i pokazuje strzałki przejścia. Kliknij nazwę widoku u góry, aby przejść do innego pomieszczenia.'+(single?'':' Klawisze '+Number(styles[0].num)+'–'+Number(styles[styles.length-1].num)+' wybierają wersję, a Esc przywraca porównanie.')+'</p>')
};
$('rooms').onclick=()=>{
 const index=active>=0?active:(pair[0]??0);
 const rooms=names.map((p,i)=>'<button data-idx="'+i+'" class="'+(i===room?'on':'')+'"><img alt="" src="'+styles[index].thumbs[i]+'"><span><small>'+fmt(i)+'</small>'+p.name+'</span></button>').join('');
 const dots=names.map((p,i)=>'<button class="pin '+(i===room?'on':'')+'" aria-label="'+fmt(i)+' · '+p.name+'" data-idx="'+i+'" title="'+p.name+'" style="left:'+p.x+'%;top:'+p.y+'%">'+fmt(i)+'</button>').join('');
 dialog('<div class="eyebrow">C.31 &nbsp; / &nbsp; 360°</div><h2>Wybierz widok</h2><nav id="viewTabs"><button aria-pressed="true" id="listTab">Widoki</button><button aria-pressed="false" id="mapTab">Rzut mieszkania</button></nav><div id="roomgrid">'+rooms+'</div><div id="maparea" hidden><div id="map"><img alt="Rzut C.31" src="'+data.map+'">'+dots+'</div><p class="small" id="pintitle">Wybierz numer na rzucie, aby przejść do widoku.</p></div>');
 for(let b of modal.querySelectorAll('[data-idx]')){
  b.onclick=()=>{modal.close();go(+b.dataset.idx)};
  b.onpointerenter=b.onfocus=()=>{$('pintitle').textContent=fmt(+b.dataset.idx)+'  /  '+names[+b.dataset.idx].name}
 }
 const plan=open=>{ $('roomgrid').hidden=open;$('maparea').hidden=!open;$('listTab').setAttribute('aria-pressed',String(!open));$('mapTab').setAttribute('aria-pressed',String(open)) };
 $('listTab').onclick=()=>plan(false);
 $('mapTab').onclick=()=>plan(true)
};
function backToGrid(){
 if(active<0 || (pair.length&&!pair.includes(active)))pair=[];
 mode(-1);
}
$('pair').onclick=()=>{
 let chosen=[...pair];
 dialog('<div class="eyebrow">C.31 &nbsp; / &nbsp; Porównanie</div><h2>Wybierz dwa style</h2><p>Oba widoki będą obracać się razem.</p><div id="pairlist">'+styles.map((s,i)=>'<button data-pair="'+i+'"><img alt="" src="'+s.thumbs[room]+'">'+s.name+'</button>').join('')+'</div><button id="applypair">Porównaj</button><button id="pairreset">Pokaż wszystkie</button>');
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
if(single&&data.photos.length){
 let idx=0;
 const show=i=>{
  idx=(i+data.photos.length)%data.photos.length;
  const [title,src]=data.photos[idx];
  $('still').src=src;$('still').alt=title;
  $('photoTitle').textContent=fmt(idx)+' / '+fmt(data.photos.length)+'  ·  '+title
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
}

