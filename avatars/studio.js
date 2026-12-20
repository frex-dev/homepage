'use strict';
(() => {
const $=id=>document.getElementById(id);
const clone=o=>JSON.parse(JSON.stringify(o));
const BASE=800;
const STORAGE='fantomx-custom-presets-v2';
const DEFAULT={model:'',boots:'#646464',gloves:'#323232',head:'',face:'faceType1',hair:'',hairBack:'',hat:'hat10',hatBack:'hatBack4',burn:'',eye:'eye6',brow:'brow4',mouth:'mouth1',mustache:'',beard:'',glasses:'',skin:'#d7c8b4',hairColor:'#333333',body:'',bodyType:'bodyType1',shirt:'shirt1',vest:'vest2',belt:'',arm:'',armType:'armType1',sleeve:'sleeve1',glove:true,leg:'',legType:'legType1',pant:'pant9',shoe:true,pose:'standing',weapon:'',angle:0,flip:false,zoom:100,bg:'transparent',headY:0,armAngle:0,legSpread:0,weaponX:0,weaponY:0,grip:'single'};
const roster=['NOOBIE','Gunther','Viktor','Rutger','Hondo','Kane','Carlos','Sarge','Sonya','Vargho','Tex','Mecha-Doodle','Kringle','Roy Rage','Bob Zombie','Crash Cart Joe','A.C.E.','Shastar','Dipin Baldeep','Yowie','Vasuki','Reaper'];
const shades=['#000000','#191919','#323232','#646464','#ffffff','#675041','#56643c','#324b70'];
const pistols=['desertEagle','gDesertEagle','uzi','tec9','magnum'];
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
const poses={standing:'Standing',ready:'Ready',aim:'Aiming',walk:'Walk forward',reverse:'Walk backward',gunwalk:'Armed walk',crouch:'Crouched',duck:'Crouch & rise',crawl:'Low forward',retreat:'Low backward',flight:'Fly',roll:'Roll',pickup:'Pick up',run:'Run forward',runBack:'Run backward',gunback:'Armed reverse',rollBack:'Roll backward',talk:'Speaking',fire:'Fire'};
let phase=0,playing=true,lastTime=0,rate=1;
const loops={walk:1,reverse:1,gunwalk:1,run:.6,runBack:.6,gunback:1,rollBack:1,talk:2,fire:.6,duck:2,crawl:1.2,retreat:1.2,flight:2,roll:1,pickup:2};
function motion(s,t){
 const a=t*2*Math.PI,step=Math.sin(a),lift=Math.cos(a),low=['crawl','retreat'].includes(s.pose);
 const dir=['reverse','retreat','runBack','gunback','rollBack'].includes(s.pose)?-1:1;
 const stride=['walk','reverse','gunwalk','gunback','run','runBack'].includes(s.pose);
 const down=Math.max(0,Math.min(1,.5-lift)),ease=down*down*(3-2*down);
 const bend=low||s.pose==='crouch'?1:s.pose==='duck'?ease:s.pose==='pickup'?.65*ease:0;
 const p={...(DRAW[s.pose]||DRAW.standing),bend,lx:0,ly:0,rx:0,ry:0,turn:0,bob:0,swing:0};
 p.body=0;p.h=0;p.lean=0;p.frontLeg=p.backLeg=0;p.spread=0;
 if(stride){
  const run=s.pose.startsWith('run'),a1=run?32:20;
  // Positive canvas rotation swings a dangling foot to the left.
  p.backLeg=-a1*step*dir;p.frontLeg=-p.backLeg;
  p.bob=-(run?16:5)*step*step;
  p.ry=-(run?38:22)*Math.max(0,lift)**2-p.bob*.5;
  p.ly=-(run?38:22)*Math.max(0,-lift)**2-p.bob*.5;
  p.frontArm=86-(run?44:25)*step*dir;p.backArm=53+(run?19:13)*step*dir;
  p.swing=(run?4:2)*Math.sin(2*a)*dir;p.lean=run?dir*7:0;
 }
 if(bend){
  p.bob=76*bend;p.ry=60*bend*bend;p.ly=66*bend*bend;
  p.rx=(16+(low?28*lift:0))*bend;p.lx=(48-(low?28*lift:0))*bend;
  if(low){p.ry-=14*Math.max(0,-step*dir);p.ly-=14*Math.max(0,step*dir)}
  p.frontLeg=(105+(low?4*step*dir:0))*bend;p.backLeg=(105-(low?4*step*dir:0))*bend;
  p.frontArm=103-64*bend;p.backArm=56-37*bend;
  if(s.pose==='pickup'){p.lean=30*ease;p.frontArm=103-61*ease}
 }
 if(s.pose==='flight'){p.lean=12;p.bob=-27+19*step;p.frontLeg=31+9*lift;p.backLeg=10-9*lift;p.swing=4*step}
 if(s.pose==='roll'||s.pose==='rollBack'){
  const f=Math.min(1,Math.min(t,1-t)*5),tuck=f*f*(3-2*f),q=Math.max(0,Math.min(1,(t-.08)/.84));
  p.turn=dir*360*q*q*(3-2*q);p.tuck=tuck;
  p.bob=45*tuck;p.lean=23*tuck;p.h=43*tuck;
  p.frontLeg=79*tuck;p.backLeg=60*tuck;p.lx=54*tuck;p.rx=18*tuck;
  p.frontArm=103-76*tuck;p.backArm=56-33*tuck;p.swing=-18*tuck
 }
 if(s.pose==='talk'){
  p.h=(s.model?6:3)*Math.sin(3*a);p.lift=1.6*Math.max(0,Math.sin(2*a))**3;
  p.open=[0,1,2,1,0,2,1,0,0,1,2,1,2,0,1,0][Math.floor(t*16)%16]
 }
 return p;
}
const weaponNames={aa12:'AA-12',ak47:'AK-47',desertEagle:'Desert Eagle',gDesertEagle:'Gold Desert Eagle',emp:'EMP',flamethrower:'Flamethrower',hunting:'Hunting rifle',m16:'M16',m1881:'M1881',m61:'M61',machete:'Machete',magnum:'Magnum',mp5:'MP5',rg6:'RG6',sawgun:'Saw gun',shotgun:'Shotgun',smaw:'SMAW',sniper:'Sniper',tavor:'Tavor',tec9:'TEC-9',uzi:'Uzi',xm8:'XM8',shield:'Shield',deflector:'Deflector'};
const tabs=['presets','face','outfit','gear','pose','adjust'];
let tab='presets',state=clone(DEFAULT),frames={},atlases={},ready=false,undoStack=[],redoStack=[];
const cache=new Map();
function list(prefix){return Object.keys(frames).filter(k=>new RegExp('^'+prefix+'[0-9]+$').test(k)).sort((a,b)=>+a.match(/\d+$/)[0] - +b.match(/\d+$/)[0]);}
function bounded(v,min,max,fallback){return Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):fallback}
function sanitize(raw){
 const s=clone(DEFAULT);if(!raw||typeof raw!=='object')return s;
 for(const k of Object.keys(s)){
  if(k==='grip'){if(['single','both','dual'].includes(raw[k]))s.grip=raw[k]}else if(k==='model'){if(roster.includes(raw[k]))s.model=raw[k];}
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

function snapshot(){undoStack.push(clone(state));if(undoStack.length>70)undoStack.shift();redoStack=[]}
function change(patch,{rebuild=false,message}={}){
 if(!ready)return;
 if(Object.keys(patch).every(k=>state[k]===patch[k]))return;
 snapshot();Object.assign(state,patch);sync(rebuild);if(message)notify(message);else notify('');
}
function sync(rebuild=false){
 $('save').disabled=!!state.model;
 if(currentPose!==state.pose){currentPose=state.pose;phase=0;playing=true;lastTime=0}render();$('undo').disabled=undoStack.length===0;$('redo').disabled=redoStack.length===0;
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
// Barrel endpoints in the untrimmed atlas. Non-firearms are excluded.
const muzzles={aa12:[.916,.348],ak47:[.982,.26],desertEagle:[.90,.19],gDesertEagle:[.926,.193],hunting:[.982,.32],m16:[.98,.30],m1881:[.946,.195],m61:[.98,.53],magnum:[.96,.25],mp5:[.969,.27],shotgun:[.975,.215],sniper:[.985,.335],tavor:[.994,.37],tec9:[.935,.16],uzi:[.963,.22],xm8:[.982,.38]};
function fireFX(ctx,hand,theta,t,key,gx,gy,scale){
 const [x,y]=muzzles[key],[w,h]=frames[key].source;
 ctx.save();ctx.translate(...hand);ctx.rotate(theta);ctx.translate((x-gx)*w*scale,(y-gy)*h*scale);
 if(t<.21)draw(ctx,'flare',-5,0,{ax:0,ay:.5,scale:.92-t*2.6});
 if(t<.72){
  ctx.save();ctx.translate(16+t*305,0);
  if(tracking){
   const m=ctx.getTransform();
   for(const x of [-48,24]){const X=m.e+x*m.a,Y=m.f+x*m.b;tracking[0]=Math.min(tracking[0],X-7);tracking[1]=Math.min(tracking[1],Y-7);tracking[2]=Math.max(tracking[2],X+7);tracking[3]=Math.max(tracking[3],Y+7)}
  }else{
   const streak=ctx.createLinearGradient(-48,0,0,0);streak.addColorStop(0,'#ffb11200');streak.addColorStop(1,'#ffcf42');ctx.fillStyle=streak;ctx.fillRect(-48,-2,48,4);
   ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(10,-5);ctx.quadraticCurveTo(28,0,10,5);ctx.lineTo(0,5);ctx.closePath();ctx.fillStyle='#ffe195';ctx.fill();ctx.strokeStyle='#271904';ctx.lineWidth=2;ctx.stroke()
  }ctx.restore()
 }
 if(t<.85)draw(ctx,'shell',-(x-gx)*w*scale+28-90*t,-19-285*t+405*t*t,{scale:.35,angle:720*t});
 ctx.restore()
}
// Complete heads have baked faces. Animate exposed mouths only. Helmets and
// covered faces use the talking nod without painting over the mask.
function collectionSpeech(ctx,name,amount){
 // Coordinates relative to the head centre in source pixels. Separate the
 // upper and lower lip along the existing painted mouth seam.
 const seam={1:[25,72,36],2:[10,70,35],3:[36,59,25],4:[22,68,32],
  5:[20,69,29],6:[27,69,19],7:[19,77,27],8:[18,64,27],
  10:[24,70,23],12:[30,69,18],13:[23,71,22],14:[30,57,24],
  15:[21,44,48],17:[28,65,19],18:[30,70,19],19:[25,65,14],
  20:[18,64,18],21:[26,75,20]}[+name.slice(4)];
 if(!amount||!seam||tracking){draw(ctx,name,0,-76);return}
 const id='speech/'+name+'/'+amount;
 let sheet=cache.get(id);
 if(!sheet){
  const src=getSprite(name),w=src.width,h=src.height;
  sheet=makeCanvas(w,h+14);
  const g=sheet.getContext('2d'),[cx,cy,half]=seam,y=Math.round(h/2+cy);
  g.drawImage(src,0,0,w,y,0,0,w,y);
  for(let col=0;col<w;col++){
   const distance=(col-w/2-cx)/half;
   const dy=Math.round((half<23?4:6)*amount*Math.max(0,1-distance*distance));
   if(dy){
    g.fillStyle='#240f17';g.fillRect(col,y,1,dy);
    if(amount===2&&Math.abs(distance)<.62){g.fillStyle='#af575f';g.fillRect(col,y+dy-2,1,2)}
   }
   g.drawImage(src,col,y,1,h-y,col,y+dy,1,h-y)
  }
  cache.set(id,sheet)
 }
 ctx.drawImage(sheet,-sheet.width/2,-76-(sheet.height-14)/2)
}
function renderAvatar(ctx,s){
 s=dressed(s);if(s.pose==='fire'&&!muzzles[s.weapon])s.weapon='ak47';
 const p=motion(s,s.time??0),rad=Math.PI/180;
 ctx.save();ctx.translate(400,400);ctx.scale((s.flip?-1:1)*s.zoom/100,s.zoom/100);
 ctx.translate(0,p.bob);ctx.rotate(p.turn*rad);ctx.translate(0,46);
 function upper(){ctx.translate(0,42);ctx.rotate(p.lean*rad);ctx.translate(0,-42)}

 // SoldierView pivots, converted from game points to 4x atlas pixels.
 function leg(x,y,angle){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle*rad);
   if(s.leg)draw(ctx,s.leg,0,67.2);
   else{
    ctx.translate(0,60);
    draw(ctx,s.legType,-12,-16,{tint:s.skin});
    draw(ctx,s.pant,-12,-16);
    ctx.translate(4,48);
    draw(ctx,'foot',0,0,{tint:s.boots});draw(ctx,'shoe',0,0);
   }
   ctx.restore();
 }
 function arm(x,y,a,len=1){
   ctx.save();ctx.translate(x,y);ctx.rotate(a*rad);
   ctx.scale(len,1);

   if(s.arm)draw(ctx,s.arm,70.4,12.8);
   else{
    ctx.translate(93,9);
    draw(ctx,s.armType,-52,0,{tint:s.skin});
    draw(ctx,s.sleeve,-52,0);
    draw(ctx,'hand',32,-4,{tint:s.skin});if(s.glove)draw(ctx,'glove',32,-4,{tint:s.gloves});
   }
   ctx.restore();
 }
 const spread=s.legSpread,armed=!!s.weapon;
 const shot=(s.time||0)%1,kick=s.pose==='fire'?Math.max(0,1-shot*3)**2:0;
 const theta=((({fire:0,standing:18,ready:18,aim:0,pickup:25,crouch:3,flight:0,roll:18,rollBack:18,gunwalk:0,gunback:0,crawl:3,retreat:3,duck:6})[s.pose]??12)+p.swing+s.angle-5*kick)*rad;

 const dual=pistols.includes(s.weapon)&&s.grip==='dual',braced=pistols.includes(s.weapon)&&s.grip==='both';
 const one=/^(desertEagle|gDesertEagle|magnum|tec9|uzi|shield|deflector|machete)$/.test(s.weapon);
 const [ax,ay,dx,dy,gx,gy]=mounts[s.weapon]||[0,.5,0,0,.28,.64];
 const [w,h]=armed?frames[s.weapon].source:[0,0];
 const unit=({smaw:.8,m61:.8,sawgun:.9})[s.weapon]||1;
 const shoulder=[-68,-60],other=[20,-60];
 const along=(x,y,a,d,r=0)=>[x+Math.cos(a)*d-Math.sin(a)*r,y+Math.sin(a)*d+Math.cos(a)*r];
 const handAngle=(armed?theta/rad+(one?16:20):p.frontArm)+s.armAngle;
 const grip=along(...shoulder,handAngle*rad,124,6);
 const desired=along(...grip,theta,dx*.35+s.weaponX-14*kick,-dy*.35+s.weaponY);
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
 const target=(root,pt)=>{
  const x=pt[0]-root[0],y=pt[1]-root[1],bias=s.arm?12.8:5;
  const length=Math.sqrt(Math.max(1,x*x+y*y-bias*bias));
  const scale=Math.min(1.32,Math.max(.65,length/(s.arm?121:125)));
  arm(...root,(Math.atan2(y,x)-Math.atan2(bias,scale*(s.arm?121:125)))/rad,scale);
 };
 if(s.pose==='flight'){
   for(const [x,y,deg,offset] of [[56+spread/2,40,p.backLeg,0],[-16-spread/2,48,p.frontLeg,1.5]]){
    ctx.save();ctx.translate(x,y);ctx.rotate(deg*rad);ctx.translate(0,132);ctx.rotate(-deg*.45*rad);
    const pulse=Math.sin((s.time||0)*Math.PI*24+offset);
    for(let j=0;j<5;j++){
      const life=((s.time||0)*4+j/5+offset)%1;
      ctx.save();ctx.globalAlpha=.38*(1-life);
      draw(ctx,'smoke',Math.sin(j*6+offset+life*7)*12,90+life*128,{scale:.09+.17*life,angle:life*120});ctx.restore()
    }
    ctx.scale(.51,.55+pulse*.08);draw(ctx,'flame',0,0,{ay:0});ctx.restore()
   }
 }
 // The support arm is one complete sprite, always behind both legs and the body.
 ctx.save();upper();
 if(dual){
  const farHand=along(...other,theta+0.04,125,-8);
  const farOrigin=along(...farHand,theta,(ax-gx)*w*unit,(1-ay-gy)*h*unit);
  draw(ctx,s.weapon,...farOrigin,{ax,ay:1-ay,angle:theta/rad,scale:unit});
  if(s.pose==='fire')fireFX(ctx,farHand,theta,shot,s.weapon,gx,gy,unit);
  target(other,farHand)
 }else if(braced)target(other,along(...hand,theta,36,10));
 else if(armed&&!one)target(other,support);
 else arm(...other,(armed?59:p.backArm)+s.armAngle,1);
 ctx.restore();
 leg(56+spread/2+p.rx,40+p.ry,p.backLeg);
 leg(-16-spread/2+p.lx,48+p.ly,p.frontLeg);
 upper();

 if(s.body)draw(ctx,s.body,0,-12);
 else{
   const torso=k=>draw(ctx,k,-96,-112,{ax:0,ay:0,tint:k===s.bodyType?s.skin:null});
   torso(s.bodyType);torso(s.shirt);draw(ctx,s.belt,4,52);torso(s.vest);
 }
 const hx=0,hy=-108+s.headY+p.h-p.body;
 ctx.save();ctx.translate(hx,hy);
 if(s.head){
   collectionSpeech(ctx,s.head,p.open);
 }
 else{
   ctx.translate(0,-96);
   const part=(key,x,y,tint,flip=false)=>draw(ctx,key,4*x,4*y,{ax:0,ay:0,flip,tint});
   const back=backs[s.hatBack];
   if(back)draw(ctx,s.hatBack,-180+back[0],-128+back[1],{ax:0,ay:0});
   part(s.hairBack,-30,-26,s.hairColor);
   part(s.face,-28,-24,s.skin);
   part(s.eye,25,3,null,true);part(s.eye,-7,3);
   part(s.brow,27,-(p.lift||0),s.hairColor,true);part(s.brow,-9,-(p.lift||0)*.7,s.hairColor);
   part(s.burn,-25,-1,s.hairColor);
   part(s.beard,-24,4,s.hairColor);if(p.open&&!['mouth27','mouth28','mouth23','mouth14','mouth15','mouth16'].includes(s.mouth)){
     const smile=['mouth4','mouth5','mouth7','mouth10','mouth24','mouth26'].includes(s.mouth);
     part(smile?(p.open===1?'mouth7':'mouth5'):(p.open===1?'mouth6':'mouth8'),-10,14);
   }else if(p.open){
     ctx.save();ctx.translate(28,88);ctx.scale(1,1+p.open*.12);draw(ctx,s.mouth,0,0);ctx.restore()
   }else part(s.mouth,-10,14);
   part(s.mustache,-7,10,s.hairColor);
   draw(ctx,s.hair,4,-4,{tint:s.hairColor});
   part(s.glasses,-27,-8);part(s.hat,-45,-32);
 }
 ctx.restore();
 if(armed){
   draw(ctx,s.weapon,...origin,{ax,ay:1-ay,angle:theta/rad,scale:unit});
   if(s.pose==='fire')fireFX(ctx,hand,theta,shot,s.weapon,gx,gy,unit);

   target(shoulder,hand);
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
let currentPose='';
function preview(){
 const c=$('preview'),g=c.getContext('2d');
 const width=Math.max(1,c.clientWidth),height=Math.max(1,c.clientHeight);
 const ratio=Math.min(2,1500/Math.max(width,height));
 if(c.width!==Math.round(width*ratio)||c.height!==Math.round(height*ratio)){c.width=Math.round(width*ratio);c.height=Math.round(height*ratio)}
 g.resetTransform();g.clearRect(0,0,c.width,c.height);
 const rolling=state.pose.startsWith('roll');
 const scale=(rolling?Math.min(c.width,c.height)/(940):Math.min(c.height/(state.pose==='pickup'?900:state.pose==='flight'?960:state.pose==='fire'?770:660),c.width/(state.pose==='fire'?1230:880)))*state.zoom/100;
 g.translate(c.width*(rolling?.5:state.pose==='fire'?(state.flip?.71:.29):(state.flip?.57:.43)),c.height*(rolling?.5:state.pose==='pickup'?.4:state.pose==='flight'?.39:.53));g.scale(scale,scale);g.translate(-400,-400);
 renderAvatar(g,{...state,time:phase,zoom:100});
 $('scrub').value=Math.round(phase*1000);$('play').textContent=playing?'Ⅱ':'▶';
 $('play').disabled=$('scrub').disabled=!loops[state.pose];
}
function render(){
 if(!ready||previewFrame)return;
 previewFrame=requestAnimationFrame(now=>{
  previewFrame=0;
  if(!document.body.classList.contains('open'))return;
  const duration=loops[state.pose];
  if(duration&&playing&&lastTime)phase=(phase+Math.min(100,now-lastTime)*rate/(duration*1000))%1;
  lastTime=now;preview();if(playing&&duration)render()
 })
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
 grid.addEventListener('wheel',e=>{
  if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  let x=grid.scrollLeft;grid.scrollLeft+=e.deltaY*(e.deltaMode===1?24:1);
  if(grid.scrollLeft!==x)e.preventDefault()
 },{passive:false});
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
 for(let c of colors){let b=el('button','swatch');b.style.setProperty('--swatch',c);b.dataset.key=key;b.dataset.value=c;b.title=c;b.setAttribute('aria-label',title+' '+c);b.onclick=()=>change({[key]:c,...(key==='gloves'?{glove:true}:{}),head:'',model:''},{rebuild:false});group.append(b)}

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
   presetList();   const sec=section('Collection','model'),grid=el('div','tile-grid gallery');sec.append(grid);
   for(const name of roster){
     const b=el('button','tile'),c=makeCanvas(180,240),g=c.getContext('2d');
     g.scale(.405,.405);g.translate(-178,-103);
     renderAvatar(g,{...state,model:name,pose:'standing',zoom:100,flip:false,weapon:'',armAngle:0,legSpread:0,headY:0});
     b.dataset.key='model';b.dataset.value=name;b.append(c,el('span','',name));grid.append(b);
     b.onclick=()=>{editingSlot=null;change({model:name})};
   }
 }else if(tab==='face'){
   colorSection('Skin','skin',skins);colorSection('Hair color','hairColor',hairs);
   for(const [title,key,prefix,none,tint] of [
    ['Face','face','faceType',false,state.skin],['Eyes','eye'],['Brows','brow','brow',true,state.hairColor],
    ['Mouth','mouth'],['Hair','hair','hair',true,state.hairColor],['Back hair','hairBack','hairBack',true,state.hairColor],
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
   const clear=el('button','swatch clearGlove');clear.id='clearGlove';clear.title='Transparent gloves';clear.setAttribute('aria-label',clear.title);clear.onclick=()=>change({glove:false});panel.lastElementChild.querySelector('.color-group').prepend(clear);
 }else if(tab==='pose'){
  let sec=section('Pose','pose'),grid=el('div','pose-grid');sec.append(grid);
  for(let [k,v] of Object.entries(poses)){let b=el('button','',v);b.dataset.key='pose';b.dataset.value=k;b.onclick=()=>change({pose:k,...(k==='fire'&&!muzzles[state.weapon]?{weapon:'ak47'}:{}),...(['gunwalk','gunback'].includes(k)&&!state.weapon?{weapon:'ak47'}:{})});grid.append(b)}

 }
 if(tab==='gear'){
  tileSection('Equipment','weapon',Object.keys(weaponNames).filter(k=>frames[k]),{none:true,patch:v=>({weapon:v,...(state.pose==='fire'&&!muzzles[v]?{pose:'aim'}:{})})});
  const grip=section('Sidearm grip');grip.id='grip';const group=el('div','pose-grid');grip.append(group);
  for(const [v,label] of [['single','One hand'],['both','Two hands'],['dual','Dual wield']]){
   let b=el('button','',label);b.dataset.key='grip';b.dataset.value=v;b.onclick=()=>change({grip:v});group.append(b)
  }
 }
 if(tab==='adjust'){
  let angle=section('Adjust pose');const reset=el('button','','Reset adjustments');reset.id='resetPose';reset.onclick=()=>change({angle:0,armAngle:0,legSpread:0,headY:0,weaponX:0,weaponY:0},{rebuild:true,message:'Adjustments reset'}); angle.append(reset);
  rangeControl(angle,'Aim angle','angle',-70,70,'°');rangeControl(angle,'Arm rotation','armAngle',-35,35,'°');rangeControl(angle,'Leg spread','legSpread',-25,60);rangeControl(angle,'Head height','headY',-40,40);rangeControl(angle,'Weapon offset X','weaponX',-90,90);rangeControl(angle,'Weapon offset Y','weaponY',-90,90);
 }
 const jump=$('jump');jump.replaceChildren(new Option('Jump to',''));jump.hidden=panel.children.length<2;
 [...panel.children].forEach((row,i)=>jump.add(new Option(row.querySelector('h3').textContent,String(i))));
 refreshSelections();panel.scrollTop=scroll;
}
function refreshSelections(){
 if($('grip'))$('grip').hidden=!pistols.includes(state.weapon);
 if($('clearGlove')){$('clearGlove').classList.toggle('active',!state.glove);$('clearGlove').setAttribute('aria-pressed',String(!state.glove))}
 document.querySelectorAll('canvas[data-tint]').forEach(c=>{let t=state[c.dataset.tint];if(t!==c.dataset.used){thumbnail(c,c.dataset.part,t);c.dataset.used=t}});
 document.querySelectorAll('[data-key]').forEach(b=>{const active=!(b.dataset.key==='gloves'&&!state.glove)&&String(state[b.dataset.key])===b.dataset.value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 document.querySelectorAll('[data-selection]').forEach(l=>{const k=l.dataset.selection;l.textContent=k==='model'?(state.model||'—'):k==='pose'?poses[state.pose]:k==='gloves'&&!state.glove?'Transparent':shades.includes(state[k])||k==='skin'||k==='hairColor'?state[k]:labelOf(state[k])});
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
 $('save').onclick=saveCustom;
 $('load').onclick=()=>$('file').click();
 $('file').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{if(f.size>200000)throw Error('Preset too large');let d=JSON.parse(await f.text());if(!d||d.format!=='fantomx-avatar'||typeof d.state!=='object')throw Error('Invalid preset');change(appearance(sanitize(d.state)),{rebuild:true,message:'Preset imported'})}catch(err){notify('Unable to import preset: '+err.message,true)}e.target.value=''};
 document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){e.preventDefault();if(e.shiftKey)historyMove(redoStack,undoStack);else historyMove(undoStack,redoStack)}});
}
async function imageLoad(url){let im=new Image();im.src=url;await im.decode();return im}
async function init(){
 try{
  const [f,p,m]=await Promise.all([fetch('./assets/frames.json').then(r=>{if(!r.ok)throw Error('Frame data unavailable');return r.json()}),imageLoad('./assets/partsTexture.png'),imageLoad('./assets/menuTexture.png')]);
  frames=f;atlases={partsTexture:p,menuTexture:m};
  state=sanitize(DEFAULT);ready=true;installStudio();bind();$('loader').hidden=true;setTab(tab);sync(false);notify('Source PNG · transparent, cropped at 100% zoom');
 }catch(e){$('enter').textContent='Retry loading';$('enter').disabled=false;$('enter').onclick=()=>location.reload();$('loader').textContent='Could not load sprite assets. Serve this folder through a web server.';notify('Asset load failed: '+e.message,true);console.error(e)}
}
let lastKey='',lastPicture,scratch;
function nativePNG(){
 const key=JSON.stringify({...state,time:phase,zoom:100,bg:''});if(lastPicture&&lastKey===key)return lastPicture;
 const c=scratch||(scratch=makeCanvas(1600,1600)),g=c.getContext('2d',{willReadFrequently:true});
 g.resetTransform();g.clearRect(0,0,1600,1600);
 g.translate(400,400);renderAvatar(g,{...state,time:phase,zoom:100});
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
 :root{--line:#9db3f5;--gold:#ffec75;--gap:clamp(5px,1.1vmin,12px)}
 body{background:radial-gradient(ellipse at top,#384e82,#152548 80%);font-family:Arial,sans-serif;font-weight:800}
 .brand{font-weight:1000;font-size:clamp(13px,2.7vmin,24px);letter-spacing:.01em}.brand-sub{color:white}
 .stage,.editor,dialog{border:2px solid #a8bfff;border-radius:14px;background:linear-gradient(#829ddd,#607dc3 11%,#5975b7 90%,#415c9b);box-shadow:inset 0 2px 5px #e8eeff70,0 3px 0 #081938}
 .stage{grid-template-rows:auto minmax(0,1fr) auto auto}.editor-top .tabbar button{overflow:hidden;text-overflow:ellipsis;font-size:clamp(10px,1.35vw,16px)}.editor-top .tabbar{grid-template-columns:1.38fr .72fr .85fr 1.3fr} @media(max-width:940px){.editor-top{grid-template-columns:1fr}#jump{display:none}}.stage.dark{background:#172730}.stage.light{background:#dfe7df}
 #preview{width:100%;height:100%;contain:strict}
 .timeline,.saved,.buttons{display:flex;align-items:center;gap:6px}.timeline{grid-row:3}.timeline:has(#play:disabled){display:none}
 .timeline button,.timeline select{height:27px;padding:0 7px;font-size:12px}.timeline input{flex:1}.stage-bottom{grid-row:4;background:#243e7e99}
 .exportbar{grid-template-columns:1fr .87fr 1fr;gap:4px}.exportbar button,.exportbar select{padding:0 3px;font-size:clamp(11px,1.5vw,16px)}
 .top-actions button,.preset-actions button,.tabbar button,.pose-grid button,.buttons button,.saved button,.timeline button,.stage-top button{background:var(--plate) center/100% 100% no-repeat;text-shadow:0 2px 1px #284583;color:white;border:0;font-weight:900}
 .tabbar button,.pose-grid button{text-transform:uppercase}.tabbar .active,.pose-grid .active,.stage-top .active{color:var(--gold);box-shadow:inset 0 0 0 2px var(--gold)}
 .editor-top,.footer{background:#2d478480;border:0}.section-head{background:#405d9c;min-height:29px;padding:3px 9px;border-radius:5px;margin-bottom:5px}.selection-text,#status{color:white}
 .options{padding-top:6px;scrollbar-color:#d1ddff #405992;touch-action:auto}.tile,.tile.active{background:var(--square) center/100% 100% no-repeat;border:0;border-radius:7px}
 .tile-grid:not(.gallery),.color-group{display:flex;overflow-x:auto;padding:1px 0 4px;overscroll-behavior-x:contain;scrollbar-width:thin;scrollbar-color:#bfd2ff transparent}
 .tile-grid:not(.gallery) .tile{flex:0 0 clamp(68px,17vmin,125px);width:clamp(68px,17vmin,125px)}
 .color-group button{flex:0 0 clamp(34px,7vmin,58px);height:clamp(34px,7vmin,58px)}
 .saved{margin:5px 0}.saved button:first-child{flex:1;overflow:hidden;text-overflow:ellipsis}
 dialog{color:white;width:min(400px,94vw);padding:14px;max-height:94dvh}
 dialog::backdrop{background:#01081dbb}dialog h2{margin:0 0 9px;text-align:center}
 dialog label{display:grid;grid-template-columns:1fr 1.1fr;align-items:center;margin:4px 0}
 dialog select{max-width:100%}dialog input{width:100%;height:32px}#info{padding:8px 0;font-size:12px}.buttons button{flex:auto;padding:0 4px}
 @media(max-height:420px){dialog{padding:9px}dialog h2{font-size:16px}dialog select,dialog button{height:29px}}
 :root{--ink:#101b33;--line:#405784;--gold:#ffe388;--gap:clamp(6px,1.45vmin,15px);--h:clamp(33px,6vmin,47px)}
 body{background:linear-gradient(115deg,#14264b,#091328);font:700 clamp(12px,1.85vmin,16px)/1.25 system-ui,sans-serif}
 .workspace,.top{width:min(100%,1480px);margin:auto}.workspace{grid-template-columns:44fr 56fr}
 .brand{display:flex;align-items:center;gap:10px;text-transform:none;font-size:clamp(16px,3.3vmin,25px);letter-spacing:-.03em}
 .emblem{font-weight:1000;color:#17294a;background:var(--gold);padding:3px 7px;transform:skewX(-9deg);border-radius:4px}
 .top-actions button,.preset-actions button,.stage-top button,.timeline button,select,.pose-grid button,.buttons button{background:#263e67;border:1px solid #48628e;border-radius:8px;text-shadow:none;font-weight:750}
 .stage,.editor,dialog{border:1px solid #425d8b;border-radius:14px;background:#152747;box-shadow:0 5px 14px #02081747}
 .stage.checker{background:radial-gradient(ellipse at 50% 46%,#9cbdf9,#597cc5 63%,#345591)}
 .stage.checker:before{content:'';position:absolute;inset:0;z-index:-1;background:repeating-linear-gradient(0deg,#ffffff0d 0 1px,transparent 1px 32px),repeating-linear-gradient(90deg,#ffffff0d 0 1px,transparent 1px 32px)}
 .stage-top{position:absolute;top:var(--gap);left:var(--gap);right:var(--gap);z-index:2;pointer-events:none}.stage-top button{pointer-events:auto;background:#13294cd9}
 .stage-bottom,.timeline{background:#102241db;padding:5px 9px;border-radius:8px;color:white}
 .timeline select,.timeline button{background:transparent;border:0}.timeline button{color:var(--gold)}
 .editor-top,.footer{background:#1c3157;padding:var(--gap)}.editor-top{grid-template-columns:1fr}#jump{display:none}
 .editor-top .tabbar{grid-template-columns:1.15fr .9fr .94fr .9fr 1.1fr;gap:4px}
 .editor-top .tabbar button{background:transparent;color:#c4d6fa;font-size:clamp(11px,1.6vw,16px);text-shadow:none;text-transform:none;border-radius:7px;padding:0 2px}
 .editor-top .tabbar .active,.pose-grid .active,#bare.active{color:#102241;background:var(--gold);box-shadow:none;border:0}
 .section-head{background:#152747;border-radius:0;padding:6px 0;min-height:30px}.section h3{font-size:clamp(12px,2vmin,17px);letter-spacing:.01em}
 .hint,.selection-text,#status{font-weight:550;color:#acbee0;font-size:clamp(11px,1.6vmin,14px)}
 .options{scrollbar-color:#627fae transparent;scroll-padding-top:3px}.tile-grid:not(.gallery),.color-group{scrollbar-color:#6586bd transparent}
 .tile,.tile.active,.slot{background:linear-gradient(160deg,#496daa,#294570);border-radius:9px;border:1px solid #5275ae}
 .tile.active,.swatch.active{outline:3px solid var(--gold)}.gallery,.slots{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(4px,.9vmin,10px)}
 .slot{position:relative;padding:4px;display:grid;grid-template-rows:minmax(0,1fr) auto;align-items:center;justify-items:center;height:clamp(68px,17vmin,134px)}
 .slot small{position:absolute;top:4px;left:6px;color:#c5d9ff;font-size:10px}.slot strong{font-size:25px;color:#bbd4ff}
 .slot:has(strong){background:#203659;border:1px dashed #5375ad}.slot canvas{min-height:0;width:100%;height:100%;object-fit:contain}
 .slot span{width:100%;text-overflow:ellipsis;overflow:hidden;font-size:clamp(10px,1.6vmin,13px)}
 .pose-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.pose-grid button{height:clamp(39px,8.8vmin,68px);font-size:clamp(11px,1.7vmin,15px);text-transform:none;white-space:normal}
 #save,#createMovie,#commit,#useSlot,#movie{background:var(--gold);color:#142343;text-shadow:none;border:0}#movie,#download{border-radius:8px}
 #slotName{background:#0e1c37;color:#fff;border:1px solid #536e9c;border-radius:7px;padding:7px}#savedName{overflow-wrap:anywhere}#delSlot{color:#ffb0b0}
 dialog{padding:18px;width:min(435px,94vw)}dialog label{margin:8px 0}dialog::backdrop{background:#080f21bc;backdrop-filter:blur(5px)}
 #gate{background:radial-gradient(ellipse at center,#375c9c,#112545 63%,#091328)}#gate h1{letter-spacing:-.055em}#gate #enter{background:var(--gold);color:#132645;text-shadow:none}
 button:active{transform:scale(.96)}button:disabled{cursor:default}
 @media(max-height:490px){.footer,.editor-top{padding:5px}.stage-bottom,.timeline{padding:3px 6px}.section{margin-bottom:3px}.stage{gap:4px}.gallery .tile{padding:2px}.preset-actions button{height:29px}dialog{padding:10px}dialog label{margin:4px 0}}
 @media(max-width:640px){.brand{font-size:13px;gap:4px}.editor-top .tabbar button{font-size:10px}.pose-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.exportbar select,.exportbar button{font-size:10px}.top-actions button{padding:0 4px}}
 @media(orientation:portrait){body.inline .brand span:last-child{display:none}body.inline .top-actions{gap:3px}}

 :root{--gold:#ffeb74;--gap:clamp(5px,1.3vmin,12px)}
 body{background:radial-gradient(ellipse at 44% 0,#466094,#213968 55%,#0e2146);font-family:"Arial Rounded MT Bold",Arial,sans-serif}
 .workspace{grid-template-columns:43fr 57fr}
 .stage,.editor,dialog{background:linear-gradient(#8fa5e1,#627ec2 10%,#506eb3 88%,#395493);border:2px solid #aebff8;box-shadow:inset 0 2px 4px #fff6,0 3px 0 #12244b;border-radius:12px}
 .stage.checker{background:radial-gradient(ellipse at 50% 42%,#abc4fc,#6283ca 68%,#435fa4)}
 .stage.checker:before{background:none}
 .editor-top,.footer{background:#1c347466}
 .editor-top .tabbar{grid-template-columns:1.19fr .85fr 1fr .87fr 1.07fr 1fr;gap:2px}
 body button:not(.swatch),body .editor-top .tabbar button,body .top-actions button,body .pose-grid button,body .buttons button,body #enter,body #gate #enter,body #movie,body #save,body #commit,body #createMovie,body #useSlot,body .stage-top button,body .timeline button,body select{
  background:var(--b03_mid) center/100% 100% no-repeat;border:0;border-radius:0;color:white;text-shadow:0 2px 2px #263d7e;font-weight:900;box-shadow:none
 }
 body #gate #enter,body #movie,body #download,body #createMovie,body #resetPose{background-image:var(--b03_sml)}
 body .top-actions :is(#undo,#redo,#sound,#full),body .stage-top button,body .timeline button{background-image:var(--b03_sml_box)}
 body #gate #enter{height:clamp(48px,10vmin,76px);letter-spacing:.02em;text-transform:uppercase}
 body .editor-top .tabbar button{padding:0;font-size:clamp(10px,1.44vw,16px)}
 body .pose-grid button{background-image:var(--b03_sml);font-size:clamp(11px,1.55vw,16px)}
 body .editor-top .tabbar button.active,body .pose-grid button.active,body .stage-top button.active{color:var(--gold);filter:saturate(1.45) brightness(1.09);text-shadow:0 2px #334b82}
 body .editor-top .tabbar button.active:after{content:'';height:2px;background:var(--gold);display:block;margin:1px 15% -3px}
 body button.tile:not(.swatch),body button.slot:not(.swatch){background:var(--b03_square) center/100% 100% no-repeat;border:0}
 body .tile.active:not(.swatch){background-image:var(--selection),var(--b03_square);outline:none}
 body .tile.active:after{background:var(--check) center/contain no-repeat;content:''}
 body .slot small,body .slot strong,.selection-text,#status{color:white;text-shadow:0 1px 2px #213765}
 body select{padding:0 8px;color:white}option{color:#fff;background:#2b467e}
 .slot:has(strong){opacity:.83}.slot span{font-weight:800}
 .section-head{background:#415f9d;border-radius:5px;padding:4px 8px;text-shadow:0 1px 1px #254172}
 .section h3{text-transform:uppercase;font-weight:900}.section{margin-bottom:9px}
 .swatch{border:2px solid #cfdbff;border-radius:7px}.clearGlove{background:repeating-conic-gradient(white 0 25%,#9da7c3 0 50%) 0/14px 14px}
 #resetPose{width:min(210px,100%);margin:4px 0}
 .timeline,.stage-bottom{background:#203d79a8}.timeline select{min-width:80px}
 #rotate{background:radial-gradient(#597bd0,#19305e)!important}
 @media(orientation:portrait){body.open .workspace,body.open .top{visibility:hidden}body.open #rotate{display:grid!important}#retryFull{min-width:160px}}
 @media(max-width:720px){.editor-top .tabbar{grid-template-columns:repeat(3,1fr);gap:1px}body .editor-top .tabbar button{height:27px;font-size:12px}.row-control{grid-template-columns:100px 1fr 35px;gap:4px}}

 `;
 document.head.append(style);
 const gate=el('div');gate.id='gate';gate.innerHTML='<small>FANTOMX</small><h1>Avatar Studio</h1><canvas id="lineup" width="1080" height="552"></canvas><button id="enter" disabled>Loading artwork…</button>';
 const rot=el('div');rot.id='rotate';rot.innerHTML='<strong>Rotate your phone to landscape</strong><button id="retryFull">Try fullscreen</button>';
 document.body.append(gate,rot);
 $('retryFull').onclick=()=>expand();
 function home(){
  if(!document.body.classList.contains('open'))return;
  if(busy)cancel=true;
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  document.body.classList.remove('open');gate.hidden=false;lastTime=0;
  if(previewFrame){cancelAnimationFrame(previewFrame);previewFrame=0}
  try{screen.orientation.unlock()}catch{}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)home()});
 window.addEventListener('pagehide',home);
 window.addEventListener('pageshow',e=>{if(e.persisted)home()});
 const full=el('button','','⛶');full.id='full';full.title='Toggle fullscreen';full.setAttribute('aria-label',full.title);document.querySelector('.top-actions').append(full);
 async function expand(){
  try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch{notify('Fullscreen unavailable · using browser view')}
  try{await screen.orientation.lock('landscape')}catch{}
 }
 full.onclick=()=>document.fullscreenElement?document.exitFullscreen().catch(()=>{}):expand();
 $('enter').onclick=()=>{if(!ready)return;document.body.classList.add('open');gate.hidden=true;expand();render()};
 document.querySelector('.footer').append(document.querySelector('.preset-actions'));
 document.querySelector('[data-tab=pose]').textContent='Motion';const jump=el('select');jump.id='jump';jump.setAttribute('aria-label','Jump to category');document.querySelector('.editor-top').append(jump);
 jump.onchange=()=>{const panel=$('options'),row=panel.children[Number(jump.value)];if(row)panel.scrollBy({top:row.getBoundingClientRect().top-panel.getBoundingClientRect().top,behavior:'smooth'});jump.value=''};
}
function installStudio(){
 for(const name of ['b03_big','b03_sq','b03_box','b03_sml_box','selection','b03_sml','b03_top','b03_bot','b03_mid','b03_square','check','edit','reload','cog','vid'])document.documentElement.style.setProperty('--'+name,'url('+getSprite(name).toDataURL()+')');
 polish();toolsUI();document.documentElement.style.setProperty('--square','url('+getSprite('b03_square').toDataURL()+')');
 document.documentElement.style.setProperty('--plate','url('+getSprite('b03_mid').toDataURL()+')');
 $('resolution').prepend(new Option('Source PNG','0'));$('resolution').value='0';
 $('resolution').onchange=()=>notify($('resolution').value==='0'?'Transparent · 100% · cropped':'Square PNG uses zoom and background');
 $('download').textContent='↓ PNG';$('save').textContent='Save preset';$('load').textContent='Import';
 $('random').textContent='Shuffle';document.querySelector('[data-tab=presets]').textContent='Avatars';
 const g=$('lineup').getContext('2d');
 for(const [name,x,y,k,flip] of [['Yowie',220,306,.84,false],['Reaper',860,306,.84,true],['Sarge',540,284,1.02,false]]){
  g.save();g.translate(x,y);g.scale(k,k);g.translate(-400,-400);renderAvatar(g,{...DEFAULT,model:name,flip});g.restore()
 }
 $('enter').disabled=false;$('enter').textContent='Enter Studio';
}
function appearance(s){
 const a={model:''};
 for(const k of 'skin boots gloves glove face hair hairBack hat burn eye brow mouth mustache beard glasses hairColor bodyType shirt vest pant'.split(' '))a[k]=s[k];
 return a
}
function saved(){
 const arr=JSON.parse(localStorage.getItem(STORAGE)||'[]');
 if(!Array.isArray(arr))throw Error('Invalid preset list');
 return arr
}
let editingSlot=null;
function saveCustom(){
 if(state.model)return;
 let arr;try{arr=saved()}catch{return notify('Storage unavailable',true)}
 const dlg=$('slots'),select=$('slotNum');select.replaceChildren();
 for(let i=0;i<10;i++)select.add(new Option((i+1)+' · '+(arr[i]?.name||'Empty'),i));
 const empty=editingSlot??Array.from({length:10},(_,i)=>i).find(i=>!arr[i]);
 select.value=String(empty??0);
 const update=()=>{$('slotName').value=arr[+select.value]?.name||'';$('commit').textContent=arr[+select.value]?'Replace preset':'Save preset'};
 select.onchange=update;update();
 $('commit').onclick=()=>{
  const i=+select.value,name=$('slotName').value.trim()||'Avatar '+(i+1);
  if(arr[i]&&!confirm('Replace '+arr[i].name+'?'))return;
  try{
   if(JSON.stringify(saved())!==JSON.stringify(arr))throw Error('Presets changed. Reopen Save preset.');
   arr[i]={name,state:appearance(state)};localStorage.setItem(STORAGE,JSON.stringify(arr));
   editingSlot=null;dlg.close();if(tab==='presets')buildOptions(false);notify('Saved to slot '+(i+1))
  }catch(e){$('slotError').textContent=e.message}
 };
 $('slotError').textContent='';dlg.showModal()
}
function presetList(){
 let arr;try{arr=saved()}catch{arr=[]}
 const sec=section('Custom avatars'),slots=el('div','slots');
 sec.append(slots);
 for(let i=0;i<Math.max(arr.length,10);i++){
  const entry=arr[i],b=el('button','slot');slots.append(b);
  b.append(el('small','',String(i+1).padStart(2,'0')));
  if(!entry){
   b.append(el('strong','','+'),el('span','','Empty'));
   b.onclick=()=>{editingSlot=i;change({model:''});setTab('face');notify('Editing slot '+(i+1)+' · Save preset to keep it')};
   continue
  }
  const s=appearance(sanitize(entry.state)),c=makeCanvas(144,178),g=c.getContext('2d');
  g.translate(72,100);g.scale(.30,.30);g.translate(-400,-400);renderAvatar(g,{...DEFAULT,...s});
  b.append(c,el('span','',entry.name));b.title=entry.name;
  b.onclick=()=>{
   const dlg=$('manage');$('savedName').textContent=entry.name;
   $('editSlot').onclick=()=>{dlg.close();editingSlot=i;change(s,{rebuild:true});setTab('face');notify('Editing slot '+(i+1))};
   $('useSlot').onclick=()=>{dlg.close();editingSlot=i;change(s,{rebuild:true,message:'Loaded slot '+(i+1)})};
   $('jsonSlot').onclick=()=>downloadBlob(new Blob([JSON.stringify({format:'fantomx-avatar',version:2,state:s})],{type:'application/json'}),'avatar-'+(i+1)+'.json');
   $('delSlot').onclick=()=>{
    if(!confirm('Delete '+entry.name+'?'))return;
    dlg.close();
    try{if(JSON.stringify(saved())===JSON.stringify(arr)){arr[i]=null;localStorage.setItem(STORAGE,JSON.stringify(arr))}buildOptions(true)}catch{notify('Unable to update presets',true)}
   };dlg.showModal()
  }
 }
}
function polish(){
 const gear=el('button','','Gear');gear.dataset.tab='gear';gear.setAttribute('role','tab');
 document.querySelector('[data-tab=pose]').before(gear);
 const adjust=el('button','','Adjust');adjust.dataset.tab='adjust';adjust.setAttribute('role','tab');document.querySelector('.tabbar').append(adjust);
 document.querySelector('.brand').innerHTML='<span class="emblem">FX</span> <span>Motion Studio</span>';
 document.querySelector('#gate h1').textContent='Motion Studio';
 $('gate').querySelector('small').textContent='FANTOMX   /   MMC';
 const sound=el('button','','♪');sound.id='sound';sound.title='Button sounds';sound.setAttribute('aria-pressed','true');$('full').before(sound);
  let muted=false,ac,clip,offset=0;
 const AudioEngine=window.AudioContext||window.webkitAudioContext;
 try{
  ac=new AudioEngine({latencyHint:'interactive'});
  fetch('./assets/reload.wav').then(r=>{if(!r.ok)throw Error('Missing audio');return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(buf=>{
   const samples=buf.getChannelData(0);let i=0;
   while(i<samples.length&&Math.abs(samples[i])<.018)i++;
   offset=Math.max(0,i/buf.sampleRate-.003);clip=buf
  }).catch(()=>{sound.title='reload.wav unavailable · using click sound'})
 }catch{}
 function clickSound(){
  if(!ac||muted)return;
  if(ac.state!=='running')ac.resume().catch(()=>{});
  const vol=ac.createGain(),now=ac.currentTime;vol.connect(ac.destination);
  if(clip){
   const src=ac.createBufferSource();src.buffer=clip;src.connect(vol);
   vol.gain.setValueAtTime(.34,now);vol.gain.setTargetAtTime(0,now+.23,.025);
   src.start(now,offset,.36)
  }else{
   const src=ac.createOscillator();src.type='triangle';src.frequency.setValueAtTime(850,now);src.frequency.exponentialRampToValueAtTime(260,now+.04);vol.gain.setValueAtTime(.14,now);vol.gain.exponentialRampToValueAtTime(.001,now+.045);src.connect(vol);src.start(now);src.stop(now+.05)
  }
 }
 sound.onclick=()=>{muted=!muted;sound.textContent=muted?'×♪':'♪';sound.setAttribute('aria-pressed',String(!muted));if(!muted)clickSound()};
 let pressed=null,stamp=0;
 function hit(b){
  if(b!==sound)clickSound();
  if(!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)b.animate?.([{transform:'scale(.94)',filter:'brightness(1.23)'},{transform:'scale(1)'}],{duration:135,easing:'ease-out'})
 }
 document.addEventListener('pointerdown',e=>{
  if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});
  const b=e.target.closest('button');pressed=null;
  if(!b||b.disabled||!e.isPrimary||e.button!==0)return;
  if(b.closest('.options')&&e.pointerType==='touch')return;
  pressed=b;stamp=performance.now();hit(b)
 },true);
 document.addEventListener('pointerup',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled||pressed===b||e.pointerType!=='touch'||!e.isPrimary)return;
  pressed=b;stamp=performance.now();hit(b)
 },true);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(pressed!==b||performance.now()-stamp>2000)hit(b);
  pressed=null
 },true);


 for(const [id,markup] of [
 ['slots','<h2>Save custom avatar</h2><label>Slot<select id="slotNum"></select></label><label>Name<input id="slotName" maxlength="32" placeholder="Avatar name"></label><p id="slotError" role="alert"></p><div class="buttons"><button id="commit">Save preset</button><button class="dismiss">Cancel</button></div>'],
 ['manage','<h2 id="savedName"></h2><div class="buttons"><button id="editSlot">Edit</button><button id="useSlot">Load</button><button id="jsonSlot">JSON</button><button id="delSlot">Delete</button><button class="dismiss">Back</button></div>']
 ]){
  const d=el('dialog');d.id=id;d.innerHTML=markup;d.querySelector('.dismiss').onclick=()=>d.close();document.body.append(d)
 }
}

function toolsUI(){
 const bar=el('div','timeline');
 bar.innerHTML='<button id="play" aria-label="Pause or resume">Ⅱ</button><input id="scrub" type="range" min="0" max="1000" aria-label="Animation frame"><select id="speed" aria-label="Playback speed"><option value=".5">0.5×</option><option selected value="1">1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>';
 $('stage').append(bar);
 $('speed').replaceChildren(...[.1,.125,.2,.25,.33,.4,.5,.6,.7,.75,.8,.9,1,1.1,1.2,1.25,1.4,1.5,1.75,2,2.25,2.5,3,3.5,4].map(x=>new Option(x+'×',x)));$('speed').value='1';
 $('play').onclick=()=>{playing=!playing;lastTime=0;render()};
 $('scrub').oninput=e=>{playing=false;phase=e.target.value/1000;render()};
 $('speed').onchange=e=>rate=+e.target.value;
 new ResizeObserver(render).observe($('stage'));
 const btn=el('button','primary','Export clip');btn.id='movie';document.querySelector('.exportbar').append(btn);
 const dlg=el('dialog');dlg.id='exporter';document.body.append(dlg);
 dlg.innerHTML='<h2>Export motion</h2><label>Animation<select id="motion"></select></label><label>Format<select id="format"><option value="alpha">MOV · PNG alpha</option><option value="mov">MOV · H.264</option><option value="mp4">MP4 · H.264</option><option value="gif">GIF · transparent</option></select></label><label>Background<input type="color" id="paper" value="#36bd62"></label><label>Resolution<select id="side"><option>384</option><option selected>512</option><option>768</option></select></label><label>Cycles<select id="cycles"><option>1</option><option>2</option><option>3</option></select></label><div id="info" role="status"></div><div class="buttons"><button id="createMovie">Export</button><button id="closeDlg">Close</button></div>';
 $('format').onchange=()=>{
  const mode=$('format').value;let alpha=mode==='alpha'||mode==='gif';
  $('paper').parentElement.hidden=alpha;
  $('info').textContent=mode==='alpha'?'Lossless transparency · large file. Requires a PNG-in-MOV decoder.':mode==='gif'?'Transparent loop · 20 fps':'Solid background · 30 fps'
 };
 btn.onclick=()=>{
  $('motion').replaceChildren();
  for(const k of Object.keys(poses))$('motion').add(new Option(poses[k],k));
  $('motion').value=state.pose;$('format').onchange();dlg.showModal()
 };

 $('closeDlg').onclick=()=>{if(busy)cancel=true;else dlg.close()};
 dlg.oncancel=e=>{if(busy){e.preventDefault();cancel=true}};
 $('createMovie').onclick=()=>movie($('format').value);
}
let busy=false,cancel=false;
const pause=()=>new Promise(r=>setTimeout(r,0));
async function movie(mode){
 const gif=mode==='gif',alpha=mode==='alpha',mov=mode==='mov';
 if(busy)return;
 const pose=$('motion').value,s={...state,pose,zoom:100};
 if((['gunwalk','gunback'].includes(pose)&&!s.weapon)||(pose==='fire'&&!muzzles[s.weapon]))s.weapon='ak47';
 const n=+$('side').value,fps=gif?20:30,cycle=Math.max(3,Math.round((loops[pose]||1)*fps/rate)),count=cycle*+$('cycles').value;
 
 const bg=$('paper').value,c=makeCanvas(n,n),g=c.getContext('2d',{willReadFrequently:gif,alpha:gif||alpha});
 busy=true;cancel=false;
 const lock=v=>{for(const e of document.querySelectorAll('#exporter button:not(#closeDlg),#exporter input,#exporter select'))e.disabled=v;$('closeDlg').textContent=v?'Cancel':'Close'};
 lock(true);const was=playing;playing=false;
 try{
  const b=[Infinity,Infinity,-Infinity,-Infinity];tracking=b;
  try{for(let i=0;i<cycle;i++)renderAvatar(g,{...s,time:i/cycle})}finally{tracking=null}
  const scale=.95*n/Math.max(b[2]-b[0],b[3]-b[1]);
  async function frame(i){
   if(cancel)throw Error('Export cancelled');
   g.resetTransform();if(gif||alpha)g.clearRect(0,0,n,n);else{g.fillStyle=bg;g.fillRect(0,0,n,n)}
   g.translate(n/2,n/2);g.scale(scale,scale);g.translate(-(b[0]+b[2])/2,-(b[1]+b[3])/2);
   renderAvatar(g,{...s,time:(i%cycle)/cycle});
   $('info').textContent='Rendering '+(i+1)+' / '+count;
   if(!(i%3))await pause()
  }
  const file=gif?await encodeGIF(g,n,count,frame):alpha?await alphaMOV(c,n,count,frame,cycle):await encodeVideo(c,n,count,frame,mov);
  if(cancel)throw Error('Export cancelled');
  downloadBlob(file,'FantomX-'+pose+(gif?'.gif':mode==='mp4'?'.mp4':'.mov'));$('info').textContent='Download started · '+n+' × '+n
 }catch(e){$('info').textContent=e.message}finally{busy=false;lock(false);playing=was;lastTime=0;render()}
}
const bytes=(...a)=>Uint8Array.of(...a),ascii=s=>new TextEncoder().encode(s);
function lzw(pixels){
 const out=[],dict=new Map();let width=9,next=258,buf=0,bits=0;
 function emit(k){buf|=k<<bits;bits+=width;while(bits>=8){out.push(buf&255);buf>>>=8;bits-=8}}
 emit(256);let code=pixels[0];
 for(let i=1;i<pixels.length;i++){
  const x=pixels[i],key=code*256+x,v=dict.get(key);
  if(v!==undefined){code=v;continue}
  emit(code);if(next===1<<width&&width<12)width++;
  if(next<4096)dict.set(key,next++);else{emit(256);dict.clear();next=258;width=9}
  code=x
 }
 emit(code);if(next===1<<width&&width<12)width++;emit(257);if(bits)out.push(buf&255);
 const data=[8];for(let i=0;i<out.length;i+=255)data.push(Math.min(255,out.length-i),...out.slice(i,i+255));
 data.push(0);return Uint8Array.from(data)
}
async function encodeGIF(g,n,total,frame){
 const size=bytes(n,n>>8,n,n>>8),parts=[ascii('GIF89a'),size,bytes(240,0,0,0,0,0,255,255,255,33,255,11),ascii('NETSCAPE2.0'),bytes(3,1,0,0,0)];
 for(let i=0;i<total;i++){
  await frame(i);
  const d=g.getImageData(0,0,n,n).data,h=new Uint32Array(32768),rgb=new Uint32Array(98304),idx=new Uint16Array(n*n),pal=new Uint8Array(768),map=new Uint8Array(32768),pix=new Uint8Array(n*n),keys=[];
  for(let j=0,k=0;j<d.length;j+=4,k++){
   if(d[j+3]<128)continue;
   const v=(d[j]>>3)*1024+(d[j+1]>>3)*32+(d[j+2]>>3);
   idx[k]=v+1;if(!h[v]++)keys.push(v);
   for(let a=0;a<3;a++)rgb[3*v+a]+=d[j+a]
  }
  keys.sort((a,b)=>h[b]-h[a]);
  keys.forEach((v,j)=>{
   const p=3*v,r=rgb[p]/h[v],b=rgb[p+1]/h[v],c=rgb[p+2]/h[v];
   if(j<255){map[v]=j+1;pal.set([Math.round(r),Math.round(b),Math.round(c)],3*j+3)}
   else{let best=Infinity;for(let a=3;a<768;a+=3){const err=(pal[a]-r)**2+(pal[a+1]-b)**2+(pal[a+2]-c)**2;if(err<best){best=err;map[v]=a/3}}}
  });
  for(let j=0;j<pix.length;j++)if(idx[j])pix[j]=map[idx[j]-1];
  parts.push(bytes(33,249,4,9,5,0,0,0,44,0,0,0,0),size,bytes(135),pal,lzw(pix))
 }
 return new Blob([...parts,bytes(59)],{type:'image/gif'})
}
// ISO BMFF, a single length-prefixed AVC track. Baseline profile has no B frames.
async function alphaMOV(canvas,n,total,frame,cycle=total){
 const samples=[];
 for(let i=0;i<total;i++){
  if(i>=cycle){samples.push(samples[i%cycle]);continue}
  await frame(i);
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!png)throw Error('PNG encoding failed');
  samples.push({data:new Uint8Array(await png.arrayBuffer()),key:true})
 }
 return mp4File(samples,null,n,true)
}
function mp4File(samples,config,n,mov=false){
 const u=v=>bytes(v>>>24,v>>>16,v>>>8,v),short=v=>bytes(v>>>8,v),pad=n=>new Uint8Array(n);
 const join=(...a)=>{let z=pad(a.reduce((s,v)=>s+v.length,0)),p=0;for(let v of a){z.set(v,p);p+=v.length}return z};
 const box=(tag,...args)=>{const payload=join(...args);return join(u(payload.length+8),ascii(tag),payload)};
 const full=(tag,...a)=>box(tag,u(0),...a);
 const matrix=join(u(65536),pad(12),u(65536),pad(12),u(1073741824));
 const num=samples.length,dur=u(num),timing=join(pad(8),u(30),dur);
 const head=mov?box('ftyp',ascii('qt  '),u(0),ascii('qt  ')):box('ftyp',ascii('isom'),u(512),ascii('isomiso2avc1mp41'));
 const mvhd=full('mvhd',timing,u(65536),short(256),pad(10),matrix,pad(24),u(2));
 const tkhd=box('tkhd',u(7),pad(8),u(1),u(0),dur,pad(16),matrix,u(n*65536),u(n*65536));
 const mdhd=full('mdhd',timing,short(21956),pad(2));
 const handler=full('hdlr',u(0),ascii('vide'),pad(12),ascii('VideoHandler'),bytes(0));
 const avc=box(config?'avc1':'png ',pad(6),short(1),pad(16),short(n),short(n),u(72*65536),u(72*65536),u(0),short(1),pad(32),short(config?24:32),short(65535),config?box('avcC',config):pad(0));
 const keys=samples.flatMap((s,i)=>s.key?[u(i+1)]:[]);
 const table=box('stbl',full('stsd',u(1),avc),full('stts',u(1),dur,u(1)),full('stss',u(keys.length),...keys),full('stsc',u(1),u(1),dur,u(1)),full('stsz',u(0),dur,...samples.map(s=>u(s.data.length))),full('stco',u(1),u(head.length+8)));
 const minf=box('minf',box('vmhd',u(1),pad(8)),box('dinf',full('dref',u(1),box('url ',u(1)))),table);
 const moov=box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,handler,minf)));
 const data=samples.map(s=>s.data);
 return new Blob([head,u(8+data.reduce((s,v)=>s+v.length,0)),ascii('mdat'),...data,moov],{type:mov?'video/quicktime':'video/mp4'})
}
async function encodeVideo(canvas,n,total,frame,mov){
 const cfg={codec:'avc1.42001f',width:n,height:n,framerate:30,bitrate:5000000,latencyMode:'quality',avc:{format:'avc'}};
 if(!window.VideoEncoder||!window.VideoFrame||!(await VideoEncoder.isConfigSupported(cfg)).supported)throw Error('H.264 unavailable. Try Chrome over HTTPS or use GIF.');
 let config,err;const samples=[];
 const enc=new VideoEncoder({output(chunk,meta){
  if(meta?.decoderConfig?.description)config=new Uint8Array(meta.decoderConfig.description);
  const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);samples.push({data,key:chunk.type==='key',t:chunk.timestamp})
 },error:e=>err=e});
 try{
  enc.configure(cfg);
  for(let i=0;i<total;i++){
   await frame(i);if(err)throw err;
   const v=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/30)});
   try{enc.encode(v,{keyFrame:i%30===0})}finally{v.close()}
   while(enc.encodeQueueSize>5&&!err&&!cancel)await pause()
  }
  await enc.flush();if(err)throw err;
  if(!config||samples.length!==total||samples.some((x,i)=>i&&x.t<=samples[i-1].t))throw Error('Incomplete video. Try a smaller resolution.');
  return mp4File(samples,config,n,mov)
 }finally{if(enc.state!=='closed')enc.close()}
}

mount();
init();
})();
