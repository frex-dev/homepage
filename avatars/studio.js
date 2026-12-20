'use strict';
(() => {
const $=id=>document.getElementById(id);
const clone=o=>JSON.parse(JSON.stringify(o));
const BASE=800;
const STORAGE='fantomx-avatar-studio-v1';
const DEFAULT={model:'',boots:'#646464',gloves:'#323232',head:'',face:'faceType1',hair:'',hairBack:'',hat:'hat10',hatBack:'hatBack4',burn:'',eye:'eye6',brow:'brow4',mouth:'mouth1',mustache:'',beard:'',glasses:'',skin:'#d7c8b4',hairColor:'#333333',body:'',bodyType:'bodyType1',shirt:'shirt1',vest:'vest2',belt:'',arm:'',armType:'armType1',sleeve:'sleeve1',glove:true,leg:'',legType:'legType1',pant:'pant9',shoe:true,pose:'standing',weapon:'',angle:0,flip:false,zoom:100,bg:'transparent',headY:0,armAngle:0,legSpread:0,weaponX:0,weaponY:0};
const roster=['NOOBIE','Gunther','Viktor','Rutger','Hondo','Kane','Carlos','Sarge','Sonya','Vargho','Tex','Mecha-Doodle','Kringle','Roy Rage','Bob Zombie','Crash Cart Joe','A.C.E.','Shastar','Dipin Baldeep','Yowie','Vasuki','Reaper'];
const shades=['#000000','#191919','#323232','#646464','#ffffff'];
const skins=['#d7c8b4','#d4ac9a','#b49682','#58483a','#7d644e','#c8a050','#e6e1b9'];
const hairs=['#0a0a0a','#333333','#493625','#68422d','#805839','#5c4b32','#8f7240','#c9af7c','#8e8e8e','#e1640a','#eb2800','#f0e600','#0ae10f','#0a64e1','#820ae1','#e646c3','#ffffff'];
function dressed(s){
 let t={...s,head:'',body:'',arm:'',leg:''};
 if(roster.includes(s.model)){
  let i=roster.indexOf(s.model);
  return {...t,head:'head'+(i||1),body:'body'+(i+1),arm:'arm'+(i+1),leg:'leg'+(i||3)};
 }
 const shirt=Number(t.shirt.slice(5)),type=t.bodyType.slice(-1);
 t.armType='armType'+type;t.legType='legType'+type;
 t.sleeve=shirt&&shirt!==9?'sleeve'+(shirt>9?shirt-1:shirt):'';
 t.belt=t.pant.replace('pant','belt');t.hatBack=hatLinks[t.hat]||'';
 if(!['','hat12','hat21'].includes(t.hat))t.hair='';
 if(['hat2','hat11'].includes(t.hat)){t.beard='';t.glasses=''}
 return t;
}
// Main sprite anchors use y-up coordinates. Convert to canvas at draw time.
// Last two values locate the grip within each weapon's artwork.
const mounts={
 ak47:[0,.5,0,0,.29,.65],aa12:[0,.5,-3,-5,.26,.65],m16:[0,.4,0,0,.29,.68],
 hunting:[0,.35,0,0,.28,.61],sniper:[-.05,.25,0,0,.26,.73],mp5:[0,.5,5,0,.28,.65],
 uzi:[0,.5,5,0,.31,.66],xm8:[0,.5,-8,3,.33,.62],tavor:[0,.5,-10,1,.32,.67],
 shotgun:[-.1,.5,0,0,.22,.63],m1881:[-.175,.6,0,0,.18,.62],emp:[.08,.4,0,0,.32,.73],
 flamethrower:[-.1,.5,0,0,.21,.62],desertEagle:[-.3,.4,0,0,.22,.65],gDesertEagle:[-.2,.4,0,0,.21,.65],
 magnum:[-.3,.4,0,0,.2,.7],tec9:[0,.5,12,-6,.24,.65],smaw:[.45,.5,0,0,.48,.65],
 sawgun:[.01,.3,0,0,.23,.77],machete:[.1,.5,25,-5,.12,.5],shield:[.1,.5,17,5,.22,.55],
 deflector:[.1,.5,30,15,.24,.5],rg6:[.15,.5,44,12,.28,.67],m61:[.1,.5,0,0,.29,.67]
};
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
  if(k==='model'){if(roster.includes(raw[k]))s.model=raw[k];}
  else if(['skin','hairColor','boots','gloves'].includes(k)){if(/^#[0-9a-f]{6}$/i.test(raw[k]))s[k]=raw[k];}
  else if(k==='pose'){if(Object.hasOwn(poses,raw[k]))s[k]=raw[k];}
  else if(k==='bg'){if(['transparent','dark','light'].includes(raw[k]))s[k]=raw[k];}
  else if(typeof s[k]==='boolean'){if(typeof raw[k]==='boolean')s[k]=raw[k];}
  else if(typeof s[k]==='number'){let ranges={zoom:[70,145],angle:[-70,70],headY:[-40,40],armAngle:[-35,35],legSpread:[-25,60],weaponX:[-90,90],weaponY:[-90,90]};let r=ranges[k]||[-100,100];s[k]=bounded(raw[k],r[0],r[1],s[k]);}
  else if(typeof raw[k]==='string'&&(raw[k]===''||Object.hasOwn(frames,raw[k])))s[k]=raw[k];
 }
 if(!Object.hasOwn(raw,'model')&&raw.head&&raw.body){let i=Number(raw.body.slice(4))-1;if(roster[i]&&raw.head==='head'+(i||1))s.model=roster[i]}
 for(let k of ['face','bodyType','eye','mouth','hat','shirt','pant','vest','brow','hair','hairBack','mustache','beard','burn','glasses']){
  const prefix=k==='face'?'faceType':k;
  if(!list(prefix).includes(s[k])&&!(s[k]===''&&!['face','bodyType','eye','mouth'].includes(k)))s[k]=DEFAULT[k];
 }
 if(s.face==='faceType4')s.face='faceType1';
 if(!Object.hasOwn(weaponNames,s.weapon)||!Object.hasOwn(frames,s.weapon))s.weapon='';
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
 $('poseLabel').textContent=(state.model||'Custom')+' · '+poses[state.pose];
 $('flip').classList.toggle('active',state.flip);$('flip').setAttribute('aria-pressed',String(state.flip));
 $('stage').className='stage '+(state.bg==='transparent'?'checker':state.bg);
 document.querySelectorAll('[data-bg]').forEach(b=>{b.classList.toggle('active',b.dataset.bg===state.bg);b.setAttribute('aria-pressed',String(b.dataset.bg===state.bg))});
 if(state.model&&(tab==='face'||tab==='outfit'))setTab('presets');else if(rebuild)buildOptions(true);else refreshSelections();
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
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);ctx.scale(flip?-scale:scale,scale);if(tracking){
   const t=ctx.getTransform();
   for(const dx of [-ax*c.width,(1-ax)*c.width])for(const dy of [-ay*c.height,(1-ay)*c.height]){
    const X=t.a*dx+t.c*dy+t.e,Y=t.b*dx+t.d*dy+t.f;
    tracking[0]=Math.min(tracking[0],X);tracking[1]=Math.min(tracking[1],Y);
    tracking[2]=Math.max(tracking[2],X);tracking[3]=Math.max(tracking[3],Y);
   }
 }else ctx.drawImage(c,-c.width*ax,-c.height*ay);ctx.restore();
}
const DRAW={
 standing:{h:0,body:0,lean:0,backArm:56,frontArm:103,backLeg:4,frontLeg:-3,spread:0},
 ready:{h:0,body:0,lean:0,backArm:20,frontArm:27,backLeg:5,frontLeg:-6,spread:8},
 aim:{h:0,body:0,lean:0,backArm:-6,frontArm:5,backLeg:6,frontLeg:-8,spread:10},
 pickup:{h:65,body:56,lean:21,backArm:56,frontArm:72,backLeg:-29,frontLeg:-11,spread:3},
 crouch:{h:70,body:65,lean:0,backArm:15,frontArm:25,backLeg:-32,frontLeg:12,spread:5},
 flight:{h:-14,body:-8,lean:-12,backArm:-15,frontArm:7,backLeg:14,frontLeg:41,spread:4},
 roll:{h:0,body:0,lean:12,backArm:40,frontArm:105,backLeg:-42,frontLeg:-19,spread:0}
};
const hatLinks={hat5:'hatBack1',hat8:'hatBack2',hat9:'hatBack3',hat10:'hatBack4',hat14:'hatBack5'};
const backs={hatBack1:[40,29],hatBack2:[239,135],hatBack3:[241,140],hatBack4:[78,132],hatBack5:[105,101]};
function renderAvatar(ctx,s){
 s=dressed(s);
 const p=DRAW[s.pose]||DRAW.standing, rad=Math.PI/180;
 ctx.save();ctx.translate(400,400);ctx.scale((s.flip?-1:1)*s.zoom/100,s.zoom/100);ctx.rotate((s.pose==='roll'?-55:p.lean)*rad);
 const bx=s.weapon?-48:0,by=46+p.body-(s.pose==='pickup'||s.pose==='crouch'?42:0);
 ctx.translate(bx,by);
 // SoldierView pivots, converted from game points to 4x atlas pixels.
 function leg(x,y,angle){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle*rad);
   if(s.leg)draw(ctx,s.leg,0,67.2);
   else{
    ctx.translate(0,69);
    draw(ctx,s.legType,-12,-16,{tint:s.skin});
    draw(ctx,s.pant,-12,-16);
    draw(ctx,'foot',4,48,{tint:s.boots});draw(ctx,'shoe',4,48);
   }
   ctx.restore();
 }
 function arm(x,y,a,len=1,far=false){
   ctx.save();ctx.translate(x,y);ctx.rotate(a*rad);
   ctx.scale(len,1);
   if(far==='palm'){
     ctx.beginPath();ctx.rect(s.arm?97:94,-34,80,94);ctx.clip();
   }
   if(s.arm)draw(ctx,s.arm,70.4,12.8);
   else{
    ctx.translate(93,9);
    draw(ctx,s.armType,-52,0,{tint:s.skin});
    draw(ctx,s.sleeve,-52,0);
    draw(ctx,'hand',32,-4,{tint:s.skin});if(s.gloves!=='#000000')draw(ctx,'glove',32,-4,{tint:s.gloves});
   }
   ctx.restore();
 }
 const rest=s.pose==='standing',spread=Math.max(-12,Math.min(32,p.spread+s.legSpread));
 const bend=s.pose==='crouch',armed=!!s.weapon;
 const theta=({standing:42,ready:18,aim:0,pickup:39,crouch:3,flight:6,roll:28}[s.pose]+s.angle)*rad;
 const one=/^(desertEagle|gDesertEagle|magnum|tec9|uzi|shield|deflector|machete)$/.test(s.weapon);
 const [ax,ay,dx,dy,gx,gy]=mounts[s.weapon]||[0,.5,0,0,.28,.64];
 const [w,h]=armed?frames[s.weapon].source:[0,0];
 const unit=s.weapon==='smaw'?.92:1;
 const shoulder=[-68,-60],other=[20,-60];
 const along=(x,y,a,d,r=0)=>[x+Math.cos(a)*d-Math.sin(a)*r,y+Math.sin(a)*d+Math.cos(a)*r];
 const handAngle=(armed?theta/rad+(one?16:20):p.frontArm)+s.armAngle;
 const grip=along(...shoulder,handAngle*rad,124,6);
 const desired=along(...grip,theta,dx*.35+s.weaponX,-dy*.35+s.weaponY);
 const vx=desired[0]-shoulder[0],vy=desired[1]-shoulder[1],reach=Math.min(145,Math.max(92,Math.hypot(vx,vy)));
 const hand=along(...shoulder,Math.atan2(vy,vx),reach);
 const origin=along(...hand,theta,(ax-gx)*w*unit,(1-ay-gy)*h*unit);
 const barrel={ak47:[.55,.49],mp5:[.56,.43],m16:[.58,.54],sniper:[.50,.49],hunting:[.47,.48],shotgun:[.50,.46],m1881:[.49,.45],xm8:[.56,.5],tavor:[.54,.48],smaw:[.64,.51],aa12:[.51,.50],flamethrower:[.47,.5],emp:[.54,.58],m61:[.50,.5],sawgun:[.46,.53],rg6:[.49,.5]};
 const [fx,fy]=barrel[s.weapon]||[.52,.52];
 const support=along(...hand,theta,(fx-gx)*w*unit,(fy-gy)*h*unit+12);
 // Slide the support hand along the fore-end to stay within the reach of the far arm.
 const u=Math.cos(theta),v=Math.sin(theta),sx=support[0]-other[0],sy=support[1]-other[1];
 const projection=sx*u+sy*v,across=sy*u-sx*v;
 const slide=Math.max(-48,Math.min(38,Math.sqrt(Math.max(0,125*125-across*across))-projection));
 support[0]+=slide*u;support[1]+=slide*v;
 const target=(root,pt,layer)=>{
  const x=pt[0]-root[0],y=pt[1]-root[1],bias=s.arm?12.8:5;
  const length=Math.sqrt(Math.max(1,x*x+y*y-bias*bias));
  const scale=Math.min(1.32,Math.max(.65,length/(s.arm?121:125)));
  arm(...root,(Math.atan2(y,x)-Math.atan2(bias,scale*(s.arm?121:125)))/rad,scale,layer);
 };
 leg(56+spread/2,bend?20:40,rest?0:p.backLeg);
 leg(-16-spread/2,bend?26:48,rest?0:p.frontLeg);
 if(armed&&!one)target(other,support,'rear');
 else arm(...other,(armed?59:p.backArm)+s.armAngle,1,'rear');
 if(s.body)draw(ctx,s.body,0,-12);
 else{
   const torso=k=>draw(ctx,k,-96,-112,{ax:0,ay:0,tint:k===s.bodyType?s.skin:null});
   torso(s.bodyType);torso(s.shirt);draw(ctx,s.belt,4,52);torso(s.vest);
 }
 const hx=0,hy=-108+s.headY+p.h-p.body;
 ctx.save();ctx.translate(hx,hy);
 if(s.head)draw(ctx,s.head,0,-76);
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
 if(armed){
   draw(ctx,s.weapon,...origin,{ax,ay:1-ay,angle:theta/rad,scale:unit});
   if(!one)target(other,support,'palm');
   target(shoulder,hand,false);
 }else arm(...shoulder,handAngle);
 ctx.restore();
}
function drawTo(canvas,size,bg){
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,size,size);
 if(bg!=='transparent'){ctx.fillStyle=bg==='dark'?'#172730':'#dfe7df';ctx.fillRect(0,0,size,size)}
 const img=nativePNG(),ratio=Math.min(1/570,.94/Math.max(img.width,img.height))*size*state.zoom/100;
 const w=img.width*ratio,h=img.height*ratio;
 ctx.imageSmoothingQuality='high';ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h);
}
// Track transformed sprite bounds without a full canvas readback during interaction.
let tracking=null,previewFrame=0;
function preview(){
 const c=$('preview'),g=c.getContext('2d'),size=c.width;
 const b=[Infinity,Infinity,-Infinity,-Infinity];
 g.resetTransform();g.clearRect(0,0,size,size);tracking=b;
 try{renderAvatar(g,{...state,zoom:100})}finally{tracking=null}
 const scale=Math.min(size/570,size*.98/Math.max(1,b[2]-b[0],b[3]-b[1]))*state.zoom/100;
 g.save();g.translate(size/2,size/2);g.scale(scale,scale);g.translate(-(b[0]+b[2])/2,-(b[1]+b[3])/2);
 renderAvatar(g,{...state,zoom:100});g.restore();
}
function render(){
 if(!ready||previewFrame)return;
 previewFrame=requestAnimationFrame(()=>{previewFrame=0;preview()});
}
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
   if(name){let canvas=makeCanvas(116,104);thumbnail(canvas,name,tint);
   if(tint){canvas.dataset.tint=['face','bodyType'].includes(key)?'skin':'hairColor';canvas.dataset.used=tint;canvas.dataset.part=name}b.append(canvas,el('span','',labelOf(name)));}
   else b.append(el('span','none','∕'),el('span','',noneLabel));
   b.addEventListener('click',()=>{let v=patch?patch(name):{[key]:name};change(v,{rebuild:false})});
   grid.append(b);
 }
}
function colorSection(title,key,colors){
 let sec=section(title,key),group=el('div','color-group');sec.append(group);
 for(let c of colors){let b=el('button','swatch');b.style.setProperty('--swatch',c);b.dataset.key=key;b.dataset.value=c;b.title=c;b.setAttribute('aria-label',title+' '+c);b.onclick=()=>change({[key]:c,head:'',model:''},{rebuild:false});group.append(b)}

}
function setTab(t){if(!tabs.includes(t)||!ready)return;if((t==='face'||t==='outfit')&&state.model)change({model:''},{message:'Editing your custom avatar'});tab=t;document.querySelectorAll('[data-tab]').forEach(b=>{let a=b.dataset.tab===t;b.classList.toggle('active',a);b.setAttribute('aria-selected',String(a))});buildOptions(false)}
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
   const sec=section('Full avatars','model'),grid=el('div','tile-grid gallery');sec.append(grid);
   for(const name of ['',...roster]){
     const b=el('button','tile'),c=makeCanvas(180,240),g=c.getContext('2d');
     g.scale(.405,.405);g.translate(-178,-103);
     renderAvatar(g,{...state,model:name,pose:'standing',zoom:100,flip:false,weapon:'',armAngle:0,legSpread:0,headY:0});
     b.dataset.key='model';b.dataset.value=name;b.append(c,el('span','',name||'My custom'));grid.append(b);
     b.onclick=()=>change({model:name},{message:name?'Full avatar preview · Face and Outfit return to your custom design':'Custom avatar restored'});
   }
 }else if(tab==='face'){
   colorSection('Skin','skin',skins);colorSection('Hair color','hairColor',hairs);
   for(const [title,key,prefix,none,tint] of [
    ['Face','face','faceType',false,state.skin],['Eyes','eye'],['Brows','brow','brow',true,state.hairColor],
    ['Mouth','mouth'],['Hair','hair','hair',false,state.hairColor],['Back hair','hairBack','hairBack',true,state.hairColor],
    ['Sideburns','burn','burn',true,state.hairColor],['Beard','beard','beard',true,state.hairColor],
    ['Mustache','mustache','mustache',true,state.hairColor],['Glasses','glasses','glasses',true],['Hat','hat','hat',true]]){
     let items=list(prefix||key);if(key==='face')items=items.slice(0,3);
     tileSection(title,key,items,{none,tint,patch:v=>({model:'',[key]:v,...(key==='hair'&&!['hat12','hat21'].includes(state.hat)?{hat:''}:{})})});
   }
 }else if(tab==='outfit'){
   for(const [title,key,none] of [['Body','bodyType',false],['Shirt','shirt',true],['Trousers','pant',true],['Vest','vest',true]]){
    tileSection(title,key,list(key),{none,tint:key==='bodyType'?state.skin:null,patch:v=>({model:'',[key]:v})});
   }
   colorSection('Boots','boots',shades);colorSection('Gloves','gloves',shades);
 }else{
  let sec=section('Pose','pose'),grid=el('div','pose-grid');sec.append(grid);
  for(let [k,v] of Object.entries(poses)){let b=el('button','',v);b.dataset.key='pose';b.dataset.value=k;b.onclick=()=>change({pose:k});grid.append(b)}
  tileSection('Equipment','weapon',Object.keys(weaponNames).filter(k=>frames[k]),{none:true,patch:v=>({weapon:v,...(v&&state.pose==='standing'?{pose:'ready'}:{})})});
  let angle=section('Adjust pose',null,'Fine tune the image before exporting. These controls affect the illustration only.');
  rangeControl(angle,'Aim angle','angle',-70,70,'°');rangeControl(angle,'Arm rotation','armAngle',-35,35,'°');rangeControl(angle,'Leg spread','legSpread',-25,60);rangeControl(angle,'Head height','headY',-40,40);rangeControl(angle,'Weapon offset X','weaponX',-90,90);rangeControl(angle,'Weapon offset Y','weaponY',-90,90);
 }
 const jump=$('jump');jump.replaceChildren(new Option('Jump to',''));jump.hidden=panel.children.length<2;
 [...panel.children].forEach((row,i)=>jump.add(new Option(row.querySelector('h3').textContent,String(i))));
 refreshSelections();panel.scrollTop=scroll;
}
function refreshSelections(){
 document.querySelectorAll('canvas[data-tint]').forEach(c=>{let t=state[c.dataset.tint];if(t!==c.dataset.used){thumbnail(c,c.dataset.part,t);c.dataset.used=t}});
 document.querySelectorAll('[data-key]').forEach(b=>{const active=String(state[b.dataset.key])===b.dataset.value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 document.querySelectorAll('[data-selection]').forEach(l=>{const k=l.dataset.selection;l.textContent=k==='model'?(state.model||'My custom'):k==='pose'?poses[state.pose]:k==='skin'||k==='hairColor'?state[k]:labelOf(state[k])});
}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function randomize(){change({model:tab==='presets'?pick(roster):'',skin:pick(skins),hairColor:pick(hairs),eye:pick(list('eye')),mouth:pick(list('mouth')),hat:pick(list('hat')),shirt:pick(list('shirt')),pant:pick(list('pant')),vest:'',pose:'standing',weapon:'',angle:0,armAngle:0,legSpread:0,headY:0,weaponX:0,weaponY:0},{rebuild:true})}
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
 }catch(e){$('enter').textContent='Retry loading';$('enter').disabled=false;$('enter').onclick=()=>location.reload();$('loader').textContent='Could not load sprite assets. Serve this folder through a web server.';notify('Asset load failed: '+e.message,true);console.error(e)}
}
let lastKey='',lastPicture,scratch;
function nativePNG(){
 const key=JSON.stringify({...state,zoom:100,bg:''});if(lastPicture&&lastKey===key)return lastPicture;
 const c=scratch||(scratch=makeCanvas(1600,1600)),g=c.getContext('2d',{willReadFrequently:true});
 g.resetTransform();g.clearRect(0,0,1600,1600);
 g.translate(400,400);renderAvatar(g,{...state,zoom:100});
 const pixels=new Uint32Array(g.getImageData(0,0,1600,1600).data.buffer);
 let left=1600,top=1600,right=-1,bottom=-1;
 for(let y=0;y<1600;y++)for(let x=0;x<1600;x++){
   if(!pixels[y*1600+x])continue;
   if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y;
 }
 if(right<0)throw Error('No visible parts');
 const out=makeCanvas(right-left+1,bottom-top+1);
 out.getContext('2d').drawImage(c,-left,-top);
 lastPicture=out;lastKey=key;return out;
}
function mount(){
 document.querySelectorAll('link[rel=stylesheet][href$="studio.css"]').forEach(l=>l.disabled=true);
 const style=el('style');
 style.textContent=`
 :root{font:600 14px/1.25 system-ui,sans-serif;color:#f3f7ff;background:#0b1629;color-scheme:dark;--line:#344d72;--gold:#ffda72;--gap:clamp(7px,1.2vmin,16px);--h:clamp(35px,6vmin,50px)}
 *{box-sizing:border-box;min-width:0}html,body{margin:0;width:100%;height:100%;overflow:hidden}
 body{height:100dvh;padding: max(6px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));display:grid;grid-template-rows:var(--h) minmax(0,1fr);gap:var(--gap);background:linear-gradient(150deg,#192f50,#091527);user-select:none;-webkit-user-select:none}
 [hidden],.preview-heading,.editor h2,.local,.mark,.section-text,.loader{display:none!important}
 button,a,select,input{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
 button,select{border:1px solid var(--line);border-radius:7px;background:#213858;padding:0 12px;height:var(--h);white-space:nowrap}
 button:active{filter:brightness(1.18)}button:disabled{opacity:.38}button:focus-visible,select:focus-visible{outline:2px solid var(--gold);outline-offset:-2px}button.active{color:var(--gold);border-color:var(--gold)}
 .top,.top-actions,.stage-top,.stage-bottom,.seg,.zoom,.section-head{display:flex;align-items:center;gap:var(--gap)}
 .top,.stage-top,.stage-bottom,.section-head{justify-content:space-between}
 .brand{text-decoration:none;letter-spacing:.06em;text-transform:uppercase;font-weight:900}.brand-sub{color:#9eb9e5;font-weight:600;letter-spacing:.02em}
 .top-actions{gap:5px}.top-actions button{height:calc(var(--h) - 2px);font-size:13px}#undo,#redo,#full{font-size:20px;width:var(--h);padding:0}
 .workspace{display:grid;grid-template-columns:minmax(0,39fr) minmax(0,61fr);gap:var(--gap);width:min(100%,1600px);margin:auto;height:100%;min-height:0}
 .preview,.editor{display:grid;min-height:0;gap:var(--gap)}
 .preview{grid-template-rows:minmax(0,1fr) var(--h)}
 .stage,.editor{overflow:hidden;border-radius:12px;border:1px solid var(--line);background:#142641}
 .stage{grid-template-columns:minmax(0,1fr);position:relative;display:grid;grid-template-rows:auto minmax(0,1fr) auto;padding:var(--gap);isolation:isolate;min-height:0}
 .checker{background:radial-gradient(ellipse at 50% 38%,#a4c6f6,#577eb8 70%,#355285)}.dark{background:#172730}.light{background:#dfe7df}
 .stage-top{grid-row:1}.seg{gap:3px}.stage-top button{height:32px;width:34px;font-size:19px;padding:0;background:#10233ee0;border-radius:6px}
 #preview{grid-row:2;display:block;width:100%;height:100%;min-height:0;object-fit:contain;pointer-events:none}
 .stage-bottom{grid-row:3;border-radius:7px;padding:6px 9px;background:#0d203ed9;font-size:12px;gap:5px}
 #poseLabel{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.zoom{gap:5px;flex:0 0 44%}.zoom span:first-child{display:none}.zoom input{flex:1;width:0}#zoomValue{font-variant-numeric:tabular-nums;width:38px;text-align:right}
 .exportbar{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:var(--gap)}.exportbar label{font-size:0}.exportbar select{width:100%;font-size:13px;padding:0 7px}
 .primary,#enter{background:var(--plate,#486fb3) center/100% 100% no-repeat;border:0;font-weight:900;text-shadow:0 1px 3px #183762}
 .editor{grid-template-rows:auto minmax(0,1fr) auto;gap:0}
 .editor-top{display:grid;grid-template-columns:1fr auto;gap:6px;padding:var(--gap);border-bottom:1px solid var(--line);background:#182f50}
 .tabbar{display:grid;grid-template-columns:1.25fr .82fr .9fr 1.2fr;gap:4px}
 .tabbar button{padding:0 4px;background:transparent;border-color:transparent;color:#c2d5f3;font-size:clamp(12px,1.55vw,16px)}
 .tabbar .active{background:var(--plate) center/100% 100% no-repeat;color:white;text-shadow:0 1px 2px #102751;border:0}
 #jump{max-width:118px;font-size:12px;padding:0 3px}
 .options{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#7697c7 transparent;-webkit-overflow-scrolling:touch;touch-action:pan-y;overflow-anchor:none;padding:0 var(--gap) 16px}
 .section{margin:0 0 8px}.section-head{position:sticky;top:0;background:#142641;z-index:2;min-height:36px;padding:5px 0}.section h3{margin:0;font-size:13px;letter-spacing:.04em}.selection-text{font-size:12px;color:#a6c4ef}
 .tile-grid,.pose-grid,.color-group{display:grid;gap:var(--gap);grid-template-columns:repeat(auto-fill,minmax(clamp(61px,8.2vw,112px),1fr))}
 .gallery{grid-template-columns:repeat(auto-fill,minmax(clamp(80px,10.5vw,146px),1fr))}
 .tile{width:100%;height:auto;aspect-ratio:1;display:grid;grid-template-rows:minmax(0,1fr) 16px;align-items:center;justify-items:center;padding:5px;position:relative;overflow:hidden;background:linear-gradient(160deg,#5377a7,#354f78);border:1px solid #587ba8;border-radius:9px}
 .gallery .tile{aspect-ratio:.77;grid-template-rows:minmax(0,1fr) 22px}
 .tile canvas{height:100%;width:100%;object-fit:contain;min-height:0}
 .tile span{font-size:clamp(10px,1.28vw,14px);line-height:1.08;text-shadow:0 1px 2px #081933;white-space:normal;text-align:center}
 .tile .none{font-size:25px}.tile.active,.swatch.active{outline:2px solid var(--gold);outline-offset:-2px}.tile.active{background:linear-gradient(155deg,#668ed0,#354f78)}.tile.active:after{content:'✓';position:absolute;right:3px;top:3px;background:#122642;color:var(--gold);border-radius:50%;width:18px;height:18px;line-height:18px;font-size:12px}
 .color-group{grid-template-columns:repeat(auto-fill,minmax(34px,1fr));gap:6px}.swatch{padding:0;background:var(--swatch);height:34px}
 .pose-grid{grid-template-columns:repeat(auto-fill,minmax(112px,1fr))}.pose-grid button{font-size:12px;padding:0 3px}
 .row-control{display:grid;grid-template-columns:120px 1fr 42px;gap:10px;align-items:center;min-height:39px;font-size:12px}.row-control output{text-align:right}input[type=range]{width:100%;margin:0;accent-color:var(--gold)}
 .footer{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 8px;border-top:1px solid var(--line);min-height:var(--h)}
 .preset-actions{flex-shrink:0;display:flex;gap:5px}.preset-actions button{height:calc(var(--h) - 9px);padding:0 9px;font-size:12px}
 #status{font-size:11px;color:#abc2e3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.error{color:#ffaf97!important}
 #gate{position:fixed;inset:0;z-index:10;display:grid;place-content:center;justify-items:center;background:radial-gradient(ellipse at 50% 52%,#335887,#122949 60%,#091528);gap:1.8vmin}
 #gate h1{font-size:clamp(30px,7.8vmin,78px);margin:0;letter-spacing:-.045em;line-height:1.04;font-weight:950;text-shadow:0 4px #112747}
 #gate small{color:var(--gold);font-weight:900;letter-spacing:.32em}#lineup{width:min(84vw,74vh,620px);height:auto;display:block}
 #enter{font-size:clamp(17px,3vmin,26px);width:min(72vw,280px);height:clamp(48px,8vmin,68px);border-radius:9px;background-color:#567ec8}
 #rotate{display:none}body:not(.open)>.workspace,body:not(.open)>.top{visibility:hidden}
 @media(orientation:portrait){body.open #rotate{display:grid;place-content:center;justify-items:center;position:fixed;inset:0;background:#102444;z-index:9;gap:20px;text-align:center;padding:22px}#rotate strong{font-size:23px}body.open.inline #rotate{display:none}body.inline .workspace{grid-template-columns:1fr;grid-template-rows:39% minmax(0,1fr)}body.inline .brand-sub,body.inline #random{display:none}body.inline .preview{grid-template-columns:1fr 120px;grid-template-rows:1fr}body.inline .exportbar{grid-template-columns:1fr;align-content:center}body.inline .stage-bottom{font-size:10px}body.inline #jump{display:none}}
 @media(max-height:480px),(max-width:780px){:root{--gap:6px;--h:33px}.top-actions button{padding:0 8px}.brand{font-size:12px}.editor-top{padding:5px}.tabbar button{font-size:12px}.stage-top button{height:27px;width:30px}.stage-bottom{padding:4px 6px;font-size:11px}.primary,.exportbar select{font-size:12px;padding:0 4px}.footer{padding:4px 6px}.section-head{min-height:30px}#jump{max-width:88px}.gallery .tile{grid-template-rows:minmax(0,1fr) 22px}}
 @media(max-width:680px){.brand-sub{display:none}.editor-top{grid-template-columns:1fr}#jump{display:none}.top-actions button{padding:0 5px}.tabbar button{font-size:11px}}
 `;
 document.head.append(style);
 const gate=el('div');gate.id='gate';gate.innerHTML='<small>FANTOMX</small><h1>Avatar Studio</h1><canvas id="lineup" width="1080" height="552"></canvas><button id="enter" disabled>Loading artwork…</button>';
 const rot=el('div');rot.id='rotate';rot.innerHTML='<strong>Rotate your phone to landscape</strong><button id="inline">Continue in portrait</button>';
 document.body.append(gate,rot);
 $('inline').onclick=()=>document.body.classList.add('inline');
 const full=el('button','','⛶');full.id='full';full.title='Toggle fullscreen';full.setAttribute('aria-label',full.title);document.querySelector('.top-actions').append(full);
 async function expand(){
  try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch{notify('Fullscreen unavailable · using browser view')}
  try{await screen.orientation.lock('landscape')}catch{}
 }
 full.onclick=()=>document.fullscreenElement?document.exitFullscreen().catch(()=>{}):expand();
 $('enter').onclick=()=>{if(!ready)return;document.body.classList.add('open');gate.hidden=true;expand();render()};
 document.querySelector('.footer').append(document.querySelector('.preset-actions'));
 document.querySelector('[data-tab=pose]').textContent='Pose & gear';const jump=el('select');jump.id='jump';jump.setAttribute('aria-label','Jump to category');document.querySelector('.editor-top').append(jump);
 jump.onchange=()=>{const panel=$('options'),row=panel.children[Number(jump.value)];if(row)panel.scrollBy({top:row.getBoundingClientRect().top-panel.getBoundingClientRect().top,behavior:'smooth'});jump.value=''};
}
function installStudio(){
 document.documentElement.style.setProperty('--plate','url('+getSprite('b03_mid').toDataURL()+')');
 $('resolution').prepend(new Option('Source PNG','0'));$('resolution').value='0';
 $('resolution').onchange=()=>notify($('resolution').value==='0'?'Transparent · 100% · cropped':'Square PNG uses zoom and background');
 $('download').textContent='↓ Download PNG';$('save').textContent='Save preset';$('load').textContent='Import';
 $('random').textContent='Shuffle';document.querySelector('[data-tab=presets]').textContent='Collection';
 const g=$('lineup').getContext('2d');
 for(const [name,x,y,k,flip] of [['Yowie',220,306,.84,false],['Reaper',860,306,.84,true],['Sarge',540,284,1.02,false]]){
  g.save();g.translate(x,y);g.scale(k,k);g.translate(-400,-400);renderAvatar(g,{...DEFAULT,model:name,flip});g.restore()
 }
 $('enter').disabled=false;$('enter').textContent='Enter Studio';
}
mount();
init();
})();
