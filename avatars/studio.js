'use strict';
(() => {
const $=id=>document.getElementById(id);
const clone=o=>JSON.parse(JSON.stringify(o));
const BASE=800;
const STORAGE='fantomx-avatar-studio-v1';
const DEFAULT={head:'head3',face:'faceType1',hair:'',hairBack:'',hat:'hat10',hatBack:'',eye:'eye6',brow:'brow4',mouth:'mouth1',mustache:'',beard:'',glasses:'',skin:'#c9ad90',hairColor:'#3c312c',body:'body4',bodyType:'bodyType1',shirt:'shirt1',vest:'vest2',belt:'',arm:'arm1',armType:'armType1',sleeve:'sleeve1',glove:true,leg:'leg1',legType:'legType1',pant:'pant9',shoe:true,pose:'standing',weapon:'',angle:0,flip:false,zoom:100,bg:'transparent',headY:0,armAngle:0,legSpread:0,weaponX:0,weaponY:0};
const skins=['#f4d5bc','#e1baa0','#c9ad90','#ad8265','#8d624b','#654936','#3e2e25','#93b569','#c9cdd1'];
const hairs=['#151b1f','#3c312c','#765036','#b99051','#f2d593','#c0bbb4','#e9eeee','#b34b48','#476b8b','#845cba'];
const poses={standing:'Standing',ready:'Weapon ready',aim:'Aiming',pickup:'Weapon pickup',crouch:'Crouching',flight:'Flying',roll:'Roll'};
const weaponNames={aa12:'AA-12',ak47:'AK-47',desertEagle:'Desert Eagle',gDesertEagle:'Gold Desert Eagle',emp:'EMP',flamethrower:'Flamethrower',hunting:'Hunting rifle',m16:'M16',m1881:'M1881',m61:'M61',machete:'Machete',magnum:'Magnum',mp5:'MP5',rg6:'RG6',sawgun:'Saw gun',shotgun:'Shotgun',smaw:'SMAW',sniper:'Sniper',tavor:'Tavor',tec9:'TEC-9',uzi:'Uzi',xm8:'XM8',shield:'Shield',deflector:'Deflector'};
const tabs=['presets','face','outfit','pose'];
let tab='presets',state=clone(DEFAULT),frames={},atlases={},ready=false,undoStack=[],redoStack=[];
const cache=new Map();
function list(prefix){return Object.keys(frames).filter(k=>new RegExp('^'+prefix+'[0-9]+$').test(k)).sort((a,b)=>+a.match(/\d+$/)[0] - +b.match(/\d+$/)[0]);}
function bounded(v,min,max,fallback){return Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):fallback}
function sanitize(raw){
 const s=clone(DEFAULT);if(!raw||typeof raw!=='object')return s;
 for(const k of Object.keys(s)){
  if(['skin','hairColor'].includes(k)){if(/^#[0-9a-f]{6}$/i.test(raw[k]))s[k]=raw[k];}
  else if(k==='pose'){if(Object.hasOwn(poses,raw[k]))s[k]=raw[k];}
  else if(k==='bg'){if(['transparent','dark','light'].includes(raw[k]))s[k]=raw[k];}
  else if(typeof s[k]==='boolean'){if(typeof raw[k]==='boolean')s[k]=raw[k];}
  else if(typeof s[k]==='number'){let ranges={zoom:[70,145],angle:[-70,70],headY:[-40,40],armAngle:[-35,35],legSpread:[-25,60],weaponX:[-90,90],weaponY:[-90,90]};let r=ranges[k]||[-100,100];s[k]=bounded(raw[k],r[0],r[1],s[k]);}
  else if(typeof raw[k]==='string'&&(raw[k]===''||Object.hasOwn(frames,raw[k])))s[k]=raw[k];
 }
 return s;
}
function notify(msg,err=false){$('status').textContent=msg;$('status').classList.toggle('error',err)}
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(state))}catch{}}
function snapshot(){undoStack.push(clone(state));if(undoStack.length>70)undoStack.shift();redoStack=[]}
function change(patch,{rebuild=false,message}={}){
 if(!ready)return;
 if(Object.keys(patch).every(k=>state[k]===patch[k]))return;
 snapshot();Object.assign(state,patch);sync(rebuild);if(message)notify(message);else notify('Changes saved on this device');
}
function sync(rebuild=false){
 persist();render();$('undo').disabled=undoStack.length===0;$('redo').disabled=redoStack.length===0;
 $('zoom').value=state.zoom;$('zoomValue').textContent=state.zoom+'%';
 $('poseLabel').textContent=poses[state.pose];
 $('flip').classList.toggle('active',state.flip);$('flip').setAttribute('aria-pressed',String(state.flip));
 $('stage').className='stage '+(state.bg==='transparent'?'checker':state.bg);
 document.querySelectorAll('[data-bg]').forEach(b=>{b.classList.toggle('active',b.dataset.bg===state.bg);b.setAttribute('aria-pressed',String(b.dataset.bg===state.bg))});
 if(rebuild)buildOptions(true);else refreshSelections();
}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function getSprite(name,tint){
 if(!name||!frames[name])return null;
 const key=name+(tint?'|'+tint:'');if(cache.has(key))return cache.get(key);
 const f=frames[name],a=atlases[f.atlas], [x,y,w,h]=f.rect,[ow,oh]=f.source,[sw,sh]=f.size,[ox,oy]=f.offset;
 const c=makeCanvas(Math.ceil(ow),Math.ceil(oh));let ctx=c.getContext('2d');
 const px=(ow-sw)/2+ox,py=(oh-sh)/2-oy;
 if(f.rotated){ctx.save();ctx.translate(px,py+sh);ctx.rotate(-Math.PI/2);ctx.drawImage(a,x,y,h,w,0,0,sh,sw);ctx.restore();}
 else ctx.drawImage(a,x,y,w,h,px,py,sw,sh);
 if(tint){
   // Multiply tint into RGB while preserving black outlines and the atlas alpha.
   const im=ctx.getImageData(0,0,c.width,c.height),d=im.data,tr=parseInt(tint.slice(1,3),16),tg=parseInt(tint.slice(3,5),16),tb=parseInt(tint.slice(5,7),16);
   for(let i=0;i<d.length;i+=4){if(d[i+3]){d[i]=d[i]*tr/255;d[i+1]=d[i+1]*tg/255;d[i+2]=d[i+2]*tb/255}}
   ctx.putImageData(im,0,0);
 }
 cache.set(key,c);if(cache.size>420)cache.delete(cache.keys().next().value);return c;
}
function draw(ctx,name,x,y,{scale=1,angle=0,ax=.5,ay=.5,flip=false,tint=null}={}){
 const c=getSprite(name,tint);if(!c)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);ctx.scale(flip?-scale:scale,scale);ctx.drawImage(c,-c.width*ax,-c.height*ay);ctx.restore();
}
const DRAW={
 standing:{h:0,body:0,lean:0,backArm:72,frontArm:102,backLeg:4,frontLeg:-3,spread:0},
 ready:{h:0,body:0,lean:0,backArm:20,frontArm:27,backLeg:5,frontLeg:-6,spread:8},
 aim:{h:0,body:0,lean:0,backArm:-6,frontArm:5,backLeg:6,frontLeg:-8,spread:10},
 pickup:{h:65,body:56,lean:16,backArm:76,frontArm:55,backLeg:-34,frontLeg:23,spread:16},
 crouch:{h:70,body:65,lean:0,backArm:15,frontArm:25,backLeg:-36,frontLeg:27,spread:15},
 flight:{h:-14,body:-8,lean:-12,backArm:-15,frontArm:7,backLeg:-38,frontLeg:32,spread:17},
 roll:{h:0,body:0,lean:12,backArm:40,frontArm:105,backLeg:-40,frontLeg:32,spread:0}
};
function renderAvatar(ctx,s){
 const p=DRAW[s.pose]||DRAW.standing;
 ctx.save();ctx.translate(400,415);ctx.scale((s.flip?-1:1)*s.zoom/100,s.zoom/100);ctx.rotate((s.pose==='roll'?-55:p.lean)*Math.PI/180);ctx.translate(-400,-415);
 const bx=400,by=410+p.body,hx=407,hy=231+p.h+s.headY;
 const spread=p.spread+s.legSpread;
 // Segments are drawn back-to-front; all pose pivots are adjustable independently.
 function leg(x,y,angle,far){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);if(far)ctx.scale(.94,.96);
  if(s.leg)draw(ctx,s.leg,0,0,{ax:.43,ay:.12,scale:.90});
  else{
   draw(ctx,s.legType,0,0,{ax:.5,ay:.04,scale:.92,tint:s.skin});
   draw(ctx,s.pant,4,0,{ax:.5,ay:.05,scale:.90});
   draw(ctx,s.shoe?'shoe':'foot',13,107,{ax:.5,ay:.45,scale:.88,tint:s.shoe?null:s.skin});
  }
  ctx.restore();
 }
 function arm(x,y,angle,far){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);if(far)ctx.scale(.92,.92);
  if(s.arm)draw(ctx,s.arm,0,0,{ax:.14,ay:.5,scale:.82});
  else{
    draw(ctx,s.armType,0,0,{ax:.16,ay:.5,scale:.88,tint:s.skin});
    draw(ctx,s.sleeve,0,0,{ax:.16,ay:.5,scale:.88});
    draw(ctx,s.glove?'glove':'hand',104,0,{ax:.43,ay:.5,scale:.76,tint:s.glove?'#515659':s.skin});
  }
  ctx.restore();
 }
 const armBase= (s.pose==='aim'||s.pose==='ready'||s.pose==='flight') ? s.angle : 0;
 leg(bx+42+spread/2,by+70,p.backLeg,true);
 arm(bx+69,by-37,p.backArm+armBase+s.armAngle,true);
 leg(bx-39-spread/2,by+73,p.frontLeg,false);
 if(s.body)draw(ctx,s.body,bx,by,{scale:.94});
 else{
   draw(ctx,s.bodyType,bx,by,{scale:.94,tint:s.skin});
   draw(ctx,s.shirt,bx,by,{scale:.94});
   draw(ctx,s.vest,bx,by,{scale:.94});
   draw(ctx,s.belt,bx,by+68,{scale:.94});
 }
 const a=p.frontArm+armBase+s.armAngle;
 // Weapon is positioned at the hand, with its own offsets for different sprite profiles.
 if(s.weapon){
   let weaponAngle=s.angle;
   if(s.pose==='standing')weaponAngle=48+s.angle;
   if(s.pose==='pickup')weaponAngle=20+s.angle;
   if(s.pose==='crouch')weaponAngle=s.angle;
   const rad=a*Math.PI/180, handX=bx-72+Math.cos(rad)*114,handY=by-44+Math.sin(rad)*114;
   const f=frames[s.weapon],width=f?.source[0]||300;
   const scale=Math.min(.67,290/width);
   const pivot=['machete','shield','deflector'].includes(s.weapon)?.18:['mp5','uzi','tec9','desertEagle','gDesertEagle','magnum'].includes(s.weapon)?.28:.37;
   draw(ctx,s.weapon,handX+s.weaponX,handY-14+s.weaponY,{ax:pivot,ay:.62,scale,angle:weaponAngle});
 }
 arm(bx-72,by-44,a,false);
 // Face overlays use the untrimmed atlas coordinate system.
 if(s.head)draw(ctx,s.head,hx,hy,{scale:1});
 else {
  draw(ctx,s.hatBack,hx,hy+29,{scale:1});
  draw(ctx,s.hairBack,hx,hy,{scale:1,tint:s.hairColor});
  draw(ctx,s.face,hx,hy,{scale:1,tint:s.skin});
  draw(ctx,s.eye,hx-31,hy+3,{scale:.87,flip:true});draw(ctx,s.eye,hx+38,hy+3,{scale:.87});
  draw(ctx,s.brow,hx-31,hy-28,{scale:.87,flip:true,tint:s.hairColor});draw(ctx,s.brow,hx+38,hy-28,{scale:.87,tint:s.hairColor});
  draw(ctx,s.beard,hx+5,hy+53,{scale:.88,tint:s.hairColor});
  draw(ctx,s.mouth,hx+5,hy+53,{scale:.88});
  draw(ctx,s.mustache,hx+9,hy+34,{scale:.81,tint:s.hairColor});
  draw(ctx,s.hair,hx,hy,{tint:s.hairColor});
  draw(ctx,s.glasses,hx+7,hy-10,{scale:.90});
  draw(ctx,s.hat,hx,hy-29);
 }
 ctx.restore();
}
function drawTo(canvas,size,bg){
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
 if(bg!=='transparent'){ctx.fillStyle=bg==='dark'?'#172730':'#dfe7df';ctx.fillRect(0,0,canvas.width,canvas.height)}
 ctx.save();ctx.scale(size/BASE,size/BASE);ctx.imageSmoothingQuality='high';renderAvatar(ctx,state);ctx.restore();
}
function render(){if(ready)drawTo($('preview'),$('preview').width,'transparent')}
function thumbnail(canvas,name,tint){
 const sprite=getSprite(name,tint);if(!sprite)return;
 const ctx=canvas.getContext('2d');let w=canvas.width,h=canvas.height;
 let scale=Math.min((w-8)/sprite.width,(h-8)/sprite.height);
 ctx.clearRect(0,0,w,h);ctx.imageSmoothingQuality='high';ctx.drawImage(sprite,(w-sprite.width*scale)/2,(h-sprite.height*scale)/2,sprite.width*scale,sprite.height*scale);
}
function el(tag,cls,text){let n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function section(title,key,description){
 let sec=el('section','section');let hd=el('div','section-head');hd.append(el('h3','',title));
 if(key){let status=el('span','selection-text');status.dataset.selection=key;hd.append(status)}
 sec.append(hd);if(description)sec.append(el('p','section-text',description));$('options').append(sec);return sec;
}
function labelOf(k,prefix){if(!k)return 'None';if(weaponNames[k])return weaponNames[k];let m=k.match(/\d+$/);return m?'Style '+m[0]:k;}
function tileSection(title,key,items,{none=false,noneLabel='None',tint,patch,description}={}){
 const sec=section(title,key,description),grid=el('div','tile-grid');sec.append(grid);
 for(const name of (none?['',...items]:items)){
   const b=el('button','tile');b.type='button';b.dataset.key=key;b.dataset.value=name;b.title=name?labelOf(name):noneLabel;
   if(name){let canvas=makeCanvas(116,104);thumbnail(canvas,name,tint);b.append(canvas,el('span','',labelOf(name)));}
   else b.append(el('span','none','∕'),el('span','',noneLabel));
   b.addEventListener('click',()=>{let v=patch?patch(name):{[key]:name};change(v,{rebuild:false})});
   grid.append(b);
 }
}
function colorSection(title,key,colors){
 let sec=section(title,key),group=el('div','color-group');sec.append(group);
 for(let c of colors){let b=el('button','swatch');b.style.setProperty('--swatch',c);b.dataset.key=key;b.dataset.value=c;b.title=c;b.setAttribute('aria-label',title+' '+c);b.onclick=()=>change({[key]:c,head:''},{rebuild:true});group.append(b)}
 let color=el('input','color-input');color.type='color';color.value=state[key];color.setAttribute('aria-label','Custom '+title);color.addEventListener('change',e=>change({[key]:e.target.value,head:''},{rebuild:true}));group.append(color);
}
function setTab(t){if(!tabs.includes(t)||!ready)return;tab=t;document.querySelectorAll('[data-tab]').forEach(b=>{let a=b.dataset.tab===t;b.classList.toggle('active',a);b.setAttribute('aria-selected',String(a))});buildOptions(false)}
function rangeControl(sec,title,key,min,max,unit=''){
 let row=el('label','row-control');row.append(el('span','',title));
 let input=el('input');input.type='range';input.min=min;input.max=max;input.value=state[key];let out=el('output','',state[key]+unit);row.append(input,out);
 let before=null;input.addEventListener('pointerdown',()=>before=clone(state));input.addEventListener('focus',()=>{if(!before)before=clone(state)});
 input.addEventListener('input',()=>{state[key]=Number(input.value);out.textContent=state[key]+unit;render()});
 input.addEventListener('change',()=>{if(before&&before[key]!==state[key]){undoStack.push(before);redoStack=[];before=null}sync(false)});sec.append(row);
}
function toggleControl(sec,label,key,patch){
 let row=el('label','row-control');row.append(el('span','',label));let u=el('input');u.type='checkbox';u.checked=state[key];u.onchange=()=>change({[key]:u.checked,...patch},{rebuild:false});row.append(u);sec.append(row)
}
function buildOptions(preserve){
 const panel=$('options'),scroll=preserve?panel.scrollTop:0;panel.replaceChildren();
 if(tab==='presets'){
  tileSection('Complete heads','head',list('head'),{none:true,noneLabel:'Custom',description:'Use a complete head or customize individual features in Face.'});
  tileSection('Complete outfits','body',list('body'),{none:true,noneLabel:'Custom'});
  tileSection('Arms','arm',list('arm'),{none:true,noneLabel:'Custom'});
  tileSection('Legs','leg',list('leg'),{none:true,noneLabel:'Custom'});
 }else if(tab==='face'){
  colorSection('Skin tone','skin',skins);colorSection('Hair & facial hair color','hairColor',hairs);
  const custom=k=>v=>({[k]:v,head:''});
  // Color changes auto-switch to the custom face; complete heads are baked.
  tileSection('Face shape','face',list('faceType'),{tint:state.skin,patch:custom('face')});
  tileSection('Eyes','eye',list('eye'),{patch:custom('eye')});
  tileSection('Eyebrows','brow',list('brow'),{none:true,tint:state.hairColor,patch:custom('brow')});
  tileSection('Mouth','mouth',list('mouth'),{patch:custom('mouth')});
  tileSection('Hair','hair',list('hair'),{none:true,tint:state.hairColor,patch:custom('hair')});
  tileSection('Back hair','hairBack',list('hairBack'),{none:true,tint:state.hairColor,patch:custom('hairBack')});
  tileSection('Headwear','hat',list('hat'),{none:true,patch:custom('hat')});
  tileSection('Hat attachments','hatBack',list('hatBack'),{none:true,patch:custom('hatBack')});
  tileSection('Eyewear','glasses',list('glasses'),{none:true,patch:custom('glasses')});
  tileSection('Beard','beard',list('beard'),{none:true,tint:state.hairColor,patch:custom('beard')});
  tileSection('Mustache','mustache',list('mustache'),{none:true,tint:state.hairColor,patch:custom('mustache')});
 }else if(tab==='outfit'){
  tileSection('Body shape','bodyType',list('bodyType'),{patch:v=>({bodyType:v,body:''}),tint:state.skin});
  tileSection('Shirt','shirt',list('shirt'),{none:true,patch:v=>({shirt:v,body:''})});
  tileSection('Vest','vest',list('vest'),{none:true,patch:v=>({vest:v,body:''})});
  tileSection('Belt','belt',list('belt'),{none:true,patch:v=>({belt:v,body:''})});
  tileSection('Arm shape','armType',list('armType'),{patch:v=>({armType:v,arm:''}),tint:state.skin});
  tileSection('Sleeves','sleeve',list('sleeve'),{none:true,patch:v=>({sleeve:v,arm:''})});
  let sec=section('Hands');toggleControl(sec,'Gloves','glove',{arm:''});
  tileSection('Leg shape','legType',list('legType'),{patch:v=>({legType:v,leg:''}),tint:state.skin});
  tileSection('Pants','pant',list('pant'),{none:true,patch:v=>({pant:v,leg:''})});
  sec=section('Feet');toggleControl(sec,'Boots','shoe',{leg:''});
 }else{
  let sec=section('Pose','pose'),grid=el('div','pose-grid');sec.append(grid);
  for(let [k,v] of Object.entries(poses)){let b=el('button','',v);b.dataset.key='pose';b.dataset.value=k;b.onclick=()=>change({pose:k});grid.append(b)}
  tileSection('Equipment','weapon',Object.keys(weaponNames).filter(k=>frames[k]),{none:true,patch:v=>({weapon:v,...(v&&state.pose==='standing'?{pose:'ready'}:{})})});
  let angle=section('Adjust pose',null,'Fine tune the image before exporting. These controls affect the illustration only.');
  rangeControl(angle,'Aim angle','angle',-70,70,'°');rangeControl(angle,'Arm rotation','armAngle',-35,35,'°');rangeControl(angle,'Leg spread','legSpread',-25,60);rangeControl(angle,'Head height','headY',-40,40);rangeControl(angle,'Weapon offset X','weaponX',-90,90);rangeControl(angle,'Weapon offset Y','weaponY',-90,90);
 }
 refreshSelections();panel.scrollTop=scroll;
}
function refreshSelections(){
 document.querySelectorAll('[data-key]').forEach(b=>{const active=String(state[b.dataset.key])===b.dataset.value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 document.querySelectorAll('[data-selection]').forEach(l=>{const k=l.dataset.selection;l.textContent=k==='pose'?poses[state.pose]:k==='skin'||k==='hairColor'?state[k]:labelOf(state[k])});
}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function randomize(){change({head:pick(list('head')),body:pick(list('body')),arm:pick(list('arm')),leg:pick(list('leg')),skin:pick(skins),hairColor:pick(hairs),weapon:'',pose:'standing',headY:0,armAngle:0,legSpread:0,weaponX:0,weaponY:0,angle:0},{rebuild:true,message:'Random avatar generated'})}
function downloadBlob(blob,name){let u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function exportPNG(){
 if(!ready)return;
 const size=Number($('resolution').value);$('download').disabled=true;notify('Rendering '+size+'px PNG…');
 try{let c=makeCanvas(size,size);drawTo(c,size,state.bg);c.toBlob(blob=>{if(blob){downloadBlob(blob,'fantomx-avatar-'+size+'.png');notify('PNG exported · '+size+' × '+size)}else notify('PNG export failed',true);$('download').disabled=false},'image/png')}catch(e){notify('PNG export failed',true);$('download').disabled=false}
}
function historyMove(from,to){
 if(!from.length)return;to.push(clone(state));state=from.pop();sync(true);notify('Avatar updated');
}
function bind(){
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
 document.querySelectorAll('[data-bg]').forEach(b=>b.onclick=()=>change({bg:b.dataset.bg}));
 $('flip').onclick=()=>change({flip:!state.flip});$('random').onclick=randomize;$('reset').onclick=()=>change(clone(DEFAULT),{rebuild:true,message:'Avatar reset'});
 $('undo').onclick=()=>historyMove(undoStack,redoStack);$('redo').onclick=()=>historyMove(redoStack,undoStack);
 let z=$('zoom'),before;
 z.addEventListener('pointerdown',()=>before=clone(state));z.addEventListener('focus',()=>{if(!before)before=clone(state)});z.addEventListener('input',()=>{state.zoom=Number(z.value);$('zoomValue').textContent=state.zoom+'%';render()});z.addEventListener('change',()=>{if(before&&before.zoom!==state.zoom){undoStack.push(before);redoStack=[];before=null}sync(false)});
 $('download').onclick=exportPNG;
 $('save').onclick=()=>downloadBlob(new Blob([JSON.stringify({format:'fantomx-avatar',version:1,state},null,2)],{type:'application/json'}),'fantomx-avatar.json');
 $('load').onclick=()=>$('file').click();
 $('file').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{if(f.size>200000)throw Error('Preset too large');let d=JSON.parse(await f.text());if(!d||d.format!=='fantomx-avatar'||typeof d.state!=='object')throw Error('Invalid preset');change(sanitize(d.state),{rebuild:true,message:'Preset imported'})}catch(err){notify('Unable to import preset: '+err.message,true)}e.target.value=''};
 document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){e.preventDefault();if(e.shiftKey)historyMove(redoStack,undoStack);else historyMove(undoStack,redoStack)}});
}
async function imageLoad(url){let im=new Image();im.src=url;await im.decode();return im}
async function init(){
 try{
  const [f,p,m]=await Promise.all([fetch('./assets/frames.json').then(r=>{if(!r.ok)throw Error('Frame data unavailable');return r.json()}),imageLoad('./assets/partsTexture.png'),imageLoad('./assets/menuTexture.png')]);
  frames=f;atlases={partsTexture:p,menuTexture:m};let saved;try{saved=JSON.parse(localStorage.getItem(STORAGE)||'null')}catch{}
  state=sanitize(saved||DEFAULT);ready=true;bind();$('loader').hidden=true;setTab(tab);sync(false);notify('Ready · '+Object.keys(frames).length+' atlas frames loaded');
 }catch(e){$('loader').textContent='Could not load sprite assets. Serve this folder through a web server.';notify('Asset load failed: '+e.message,true);console.error(e)}
}
init();
})();
