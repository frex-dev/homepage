'use strict';
(() => {
const $=id=>document.getElementById(id);
const clone=o=>JSON.parse(JSON.stringify(o));
const BASE=800;
const STORAGE='fantomx-avatar-studio-v1';
const DEFAULT={head:'head3',face:'faceType1',hair:'',hairBack:'',hat:'hat10',hatBack:'hatBack4',burn:'',eye:'eye6',brow:'brow4',mouth:'mouth1',mustache:'',beard:'',glasses:'',skin:'#c9ad90',hairColor:'#3c312c',body:'body4',bodyType:'bodyType1',shirt:'shirt1',vest:'vest2',belt:'',arm:'arm1',armType:'armType1',sleeve:'sleeve1',glove:true,leg:'leg1',legType:'legType1',pant:'pant9',shoe:true,pose:'standing',weapon:'',angle:0,flip:false,zoom:100,bg:'transparent',headY:0,armAngle:0,legSpread:0,weaponX:0,weaponY:0};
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
 if(!Object.hasOwn(raw,'hatBack'))s.hatBack=hatLinks[s.hat]||'';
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
const hatLinks={hat5:'hatBack1',hat8:'hatBack2',hat9:'hatBack3',hat10:'hatBack4',hat14:'hatBack5'};
const backs={hatBack1:[40,29],hatBack2:[239,135],hatBack3:[241,140],hatBack4:[78,132],hatBack5:[105,101]};
function renderAvatar(ctx,s){
 const p=DRAW[s.pose]||DRAW.standing, rad=Math.PI/180;
 ctx.save();ctx.translate(400,400);ctx.scale((s.flip?-1:1)*s.zoom/100,s.zoom/100);ctx.rotate((s.pose==='roll'?-55:p.lean)*rad);
 const bx=s.weapon?-48:0,by=46+p.body-(s.pose==='pickup'||s.pose==='crouch'?42:0);
 ctx.translate(bx,by);
 // SoldierView pivots, converted from game points to 4x atlas pixels.
 function leg(x,y,angle){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle*rad);
   if(s.leg)draw(ctx,s.leg,0,0,{ax:.5,ay:.1});
   else{
    ctx.translate(0,69);
    draw(ctx,s.legType,-12,-16,{tint:s.skin});
    draw(ctx,s.pant,-12,-16);
    draw(ctx,'foot',4,48,{tint:s.shoe?'#55565a':s.skin});if(s.shoe)draw(ctx,'shoe',4,48);
   }
   ctx.restore();
 }
 function arm(x,y,a){
   ctx.save();ctx.translate(x,y);ctx.rotate(a*rad);
   if(s.arm)draw(ctx,s.arm,0,0,{ax:.1,ay:.4});
   else{
    ctx.translate(93,9);
    draw(ctx,s.armType,-52,0,{tint:s.skin});
    draw(ctx,s.sleeve,-52,0);
    draw(ctx,s.glove?'glove':'hand',32,-4,{tint:s.glove?'#515659':s.skin});
   }
   ctx.restore();
 }
 const spread=p.spread+s.legSpread;
 const resting=s.pose==='standing',aim=['aim','ready','flight'].includes(s.pose)?s.angle:0;
 const a=(resting?103:p.frontArm)+aim+s.armAngle;
 leg(56+spread/2,40,resting?0:p.backLeg);
 arm(20,-60,(resting?60:p.backArm)+aim+s.armAngle);
 leg(-16-spread/2,48,resting?0:p.frontLeg);
 if(s.body)draw(ctx,s.body,0,0);
 else{
   const torso=k=>draw(ctx,k,-96,-112,{ax:0,ay:0,tint:k===s.bodyType?s.skin:null});
   torso(s.bodyType);torso(s.shirt);draw(ctx,s.belt,4,52);torso(s.vest);
 }
 const hx=0,hy=-108+s.headY+p.h-p.body;
 ctx.save();ctx.translate(hx,hy);ctx.scale(.955,.955);
 if(s.head)draw(ctx,s.head,0,0,{ax:.5,ay:.8});
 else{
   ctx.translate(0,-96);
   const part=(key,x,y,tint,flip=false)=>draw(ctx,key,4*x,4*y,{ax:0,ay:0,flip,tint});
   const back=backs[s.hatBack];
   if(back)draw(ctx,s.hatBack,-180+back[0],-128+back[1],{ax:0,ay:0});
   part(s.hairBack,-30,-26,s.hairColor);
   part(s.face,-28,-24,s.skin);
   part(s.eye,25,3,null,true);part(s.eye,-7,3);
   part(s.brow,27,0,s.hairColor,true);part(s.brow,-9,0,s.hairColor);
   part(s.burn,-25,-1,s.hairColor);
   part(s.beard,-24,4,s.hairColor);part(s.mouth,-10,14);
   part(s.mustache,-7,10,s.hairColor);
   draw(ctx,s.hair,4,-4,{tint:s.hairColor});
   part(s.glasses,-27,-8);part(s.hat,-45,-32);
 }
 ctx.restore();
 if(s.weapon){
   const angle=s.angle+(resting?48:s.pose==='pickup'?20:0);
   const scale=Math.min(.78,292/frames[s.weapon].source[0]);
   const grip=/^(mp5|uzi|tec9|desertEagle|gDesertEagle|magnum|machete)$/.test(s.weapon)?.2:.35;
   draw(ctx,s.weapon,-68+130*Math.cos(a*rad)+s.weaponX,-60+130*Math.sin(a*rad)-12+s.weaponY,{ax:grip,ay:.64,angle,scale});
 }
 arm(-68,-60,a);ctx.restore();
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
  tileSection('Headwear','hat',list('hat'),{none:true,patch:v=>({head:'',hat:v,hatBack:hatLinks[v]||''})});
  tileSection('Hat attachments','hatBack',list('hatBack'),{none:true,patch:custom('hatBack')});
  tileSection('Eyewear','glasses',list('glasses'),{none:true,patch:custom('glasses')});
  tileSection('Sideburns','burn',list('burn'),{none:true,tint:state.hairColor,patch:custom('burn')});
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
 const size=Number($('resolution').value);$('download').disabled=true;notify('Rendering PNG…');
 try{let c=size?makeCanvas(size,size):nativePNG();if(size)drawTo(c,size,state.bg);c.toBlob(blob=>{if(blob){downloadBlob(blob,'fantomx-avatar-'+(size||'source')+'.png');notify('PNG exported · '+c.width+' × '+c.height)}else notify('PNG export failed',true);$('download').disabled=false},'image/png')}catch(e){notify('PNG export failed',true);$('download').disabled=false}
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
  state=sanitize(saved||DEFAULT);ready=true;installStudio();bind();$('loader').hidden=true;setTab(tab);sync(false);notify('Source PNG · transparent, cropped at 100% zoom');
 }catch(e){$('loader').textContent='Could not load sprite assets. Serve this folder through a web server.';notify('Asset load failed: '+e.message,true);console.error(e)}
}
function nativePNG(){
 const c=makeCanvas(1280,1280),g=c.getContext('2d');
 g.translate(240,240);renderAvatar(g,{...state,zoom:100});
 const pixels=g.getImageData(0,0,1280,1280).data;
 let left=1280,top=1280,right=-1,bottom=-1;
 for(let y=0;y<1280;y++)for(let x=0;x<1280;x++){
   if(!pixels[(y*1280+x)*4+3])continue;
   if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y;
 }
 if(right<0)throw Error('No visible parts');
 const out=makeCanvas(right-left+1,bottom-top+1);
 out.getContext('2d').drawImage(c,-left,-top);
 return out;
}
function installStudio(){
 const st=el('style');
 for(const [v,k] of Object.entries({plate:'b03_mid',square:'b03_square',small:'b03_sml',wide:'b03_big',box:'b03_box'})){
   const image=getSprite(k);if(image)document.documentElement.style.setProperty('--'+v,'url('+image.toDataURL()+')');
 }
 st.textContent=`
 :root{--bg:#121e35;--panel:#223864;--panel2:#2a4578;--line:#6687bf;--ink:white;--muted:#cdddfc;--accent:#ffdf76;--radius:12px}
 body{background:radial-gradient(ellipse at 28% 32%,#42639b,#1b3155 56%,#0e1e39);font-family:Arial,Helvetica,sans-serif}
 .top,.editor-top,.footer{background:#142a50}.top{border-bottom:2px solid #6889c6}
 .mark{background:#446bb6;color:white}.mark span{color:var(--accent)}
 .stage,.editor{border:2px solid #8cabed;box-shadow:0 6px 20px #07142955}
 .stage.checker{background:radial-gradient(ellipse at 50% 45%,#98b7ed,#607fc0 65%,#425e98)}
 .stage.checker:before{content:'';position:absolute;inset:0;background:linear-gradient(115deg,#fff2,transparent 32%);pointer-events:none}
 .stage-bottom>span,.zoom,.seg{background:#122852db;color:white}
 .preview-heading p,.live,.editor h2,.local,.section-text{display:none}
 .preview-heading h1,.section h3{font-weight:900;letter-spacing:.025em;text-transform:uppercase;color:#fff;text-shadow:0 2px 1px #12264e}
 .editor-top{padding:12px}.tabbar{gap:5px}
 .top-actions button,.pose-grid button,.preset-actions button,.tabbar button,.primary,.iconbtn,.seg button{background:var(--plate) center/100% 100% no-repeat!important;border:0!important;box-shadow:none!important;border-radius:0;color:white!important;text-shadow:0 2px 2px #1a376b;font-weight:900}
 .top-actions button,.iconbtn,.seg button{background-image:var(--box)!important}
 #random,#reset,.pose-grid button{background-image:var(--small)!important}
 .primary{background-image:var(--wide)!important;text-transform:uppercase}
 .tabbar button{padding:12px 6px;font-size:clamp(11px,1.1vw,15px)}
 .tabbar button.active,.pose-grid button.active,.seg button.active,.iconbtn.active{color:#ffeb91!important;filter:brightness(1.14);box-shadow:inset 0 -3px #ffdb63!important}
 .options{background:linear-gradient(#294777,#243f70);scrollbar-color:#9abbff #18325f}
 .section-head{margin-bottom:8px}.selection-text{color:#ffe589}.section{margin-bottom:20px}
 .tile,.tile:hover,.tile.active,.tile.active:hover{background:var(--square) center/100% 100% no-repeat;color:#fff;border:0;padding:5px;border-radius:7px;text-shadow:0 1px 2px #122a57}
 .tile.active,.tile.active:hover{outline:3px solid #ffe075;outline-offset:-2px;box-shadow:inset 0 0 12px #ffe79377}
 .tile.active:after{color:#ffe57e;font-size:15px}.tile:hover,.primary:hover,.quiet:hover{filter:brightness(1.13)}
 .tile-grid{grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px}
 .row-control,.exportbar select,.footer{color:#edf3ff}.exportbar select{background:#1e3966}
 .section-head h3{font-size:14px}.footer{padding:9px 14px}
 @media(max-width:680px){.workspace{padding:7px;gap:8px}.top{height:46px}.preview{gap:5px}.stage{height:32dvh;min-height:168px}.editor{height:calc(68dvh - 166px);min-height:260px;max-height:none}.editor-top{padding:6px}.tile-grid{grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:6px}.tabbar button{padding:10px 3px}.exportbar{align-items:center}.exportbar label{font-size:0;gap:0;min-width:0}.exportbar select{font-size:12px;max-width:43vw;height:37px}.primary{height:37px;font-size:12px}.preset-actions button{padding:6px}.footer{padding:5px 9px}}
 @media(orientation:landscape) and (max-height:540px) and (min-width:600px){.workspace{display:grid;grid-template-columns:39% 1fr;padding:6px 10px;gap:10px}.top{height:42px}.editor{height:calc(100dvh - 55px);min-height:195px}.editor-top{padding:5px}.tabbar button{padding:9px 3px}.preview-heading{display:none}.stage{height:calc(100dvh - 135px);min-height:130px;max-height:none;aspect-ratio:auto}.preset-actions{display:flex}.preset-actions button{flex:1;font-size:10px;padding:5px}.tile-grid{grid-template-columns:repeat(auto-fill,minmax(58px,1fr))}.exportbar select,.primary{height:32px;font-size:11px;padding:0 5px}.exportbar label{font-size:0;gap:0}.exportbar select{max-width:18vw}.zoom{max-width:72%}.zoom input{min-width:0}.preview{gap:5px}.footer{padding:4px 8px}}
 `;
 document.head.append(st);
 const res=$('resolution');res.prepend(new Option('Source · transparent','0'));res.value='0';
 res.onchange=()=>notify(res.value==='0'?'Source PNG crops empty space and ignores zoom and background.':'Square PNG uses the preview zoom and background.');
 $('download').title='Source PNG preserves the artwork at 100% zoom on a transparent background';
}

init();
})();
