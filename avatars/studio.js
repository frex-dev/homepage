'use strict';
(() => {
const $=id=>document.getElementById(id);
const clone=o=>JSON.parse(JSON.stringify(o));
const BASE=800;
const STORAGE='fantomx-custom-presets-v2';
const DEFAULT={gunSize:100,fxSize:100,cadence:100,bulletSize:100,bulletSpeed:100,model:'',boots:'#646464',gloves:'#323232',head:'',face:'faceType1',hair:'',hairBack:'',hat:'hat10',hatBack:'hatBack4',burn:'',eye:'eye6',brow:'brow4',mouth:'mouth1',mustache:'',beard:'',glasses:'',skin:'#d7c8b4',hairColor:'#333333',body:'',bodyType:'bodyType1',shirt:'shirt1',vest:'vest2',belt:'',arm:'',armType:'armType1',sleeve:'sleeve1',glove:true,leg:'',legType:'legType1',pant:'pant9',shoe:true,pose:'standing',weapon:'',angle:0,flip:false,zoom:100,bg:'transparent',headY:0,armAngle:0,legSpread:0,weaponX:0,weaponY:0,grip:'single'};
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
const extra={idle:'Breathing',sleep:'Sleep',nap:'Crouched sleep',flinch:'Hit reaction',fall:'Shot & fall',down:'Knocked down',rise:'Get up',punch:'Melee punch',slash:'Machete swing',kick:'Kick',wave:'Wave',jump:'Jump',lowfire:'Crouch fire'};
const shoots=k=>k==='fire'||k==='lowfire';
const poses={standing:'Standing',ready:'Ready',aim:'Aiming',walk:'Walk forward',reverse:'Walk backward',gunwalk:'Armed walk',crouch:'Crouched',duck:'Crouch & rise',crawl:'Low forward',retreat:'Low backward',flight:'Fly',roll:'Roll',pickup:'Pick up',run:'Run forward',runBack:'Run backward',gunback:'Armed reverse',rollBack:'Roll backward',talk:'Speaking',fire:'Fire',...extra};
let phase=0,playing=true,lastTime=0,rate=1;
let repeat=true;
const loops={idle:2.8,sleep:3.6,nap:3.2,flinch:.65,fall:1.55,rise:1.3,punch:.66,slash:.78,kick:.86,wave:1.9,jump:1.1,lowfire:.6,walk:1,reverse:1,gunwalk:1,run:.6,runBack:.6,gunback:1,rollBack:1,talk:2,fire:.6,duck:2,crawl:1.2,retreat:1.2,flight:2,roll:1,pickup:2};
function motion(s,t){
 const a=t*2*Math.PI,step=Math.sin(a),lift=Math.cos(a),low=['crawl','retreat'].includes(s.pose);
 const dir=['reverse','retreat','runBack','gunback','rollBack'].includes(s.pose)?-1:1;
 const stride=['walk','reverse','gunwalk','gunback','run','runBack'].includes(s.pose);
 const down=Math.max(0,Math.min(1,.5-lift)),ease=down*down*(3-2*down);
 const bend=low||['nap','lowfire','crouch'].includes(s.pose)?1:s.pose==='duck'?ease:s.pose==='pickup'?.65*ease:0;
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
 const smooth=(lo,hi,x=t)=>{const f=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));return f*f*(3-2*f)};
 const beat=(x,y,z)=>smooth(x,y)-smooth(y,z);
 if(s.pose==='sleep'||s.pose==='nap'){
  p.sleep=true;p.h=5*step;p.nod=8+3*step;p.lean=3+2*step;
  if(s.pose==='sleep'){
   p.turn=-90;p.bob=144;p.frontArm=86;p.backArm=72;p.frontLeg=-5;p.backLeg=3
  }else{
   p.nod=16+4*step;p.lean=9+2*step;p.frontArm=50;p.backArm=25
  }
 }
 if(['fall','down','rise'].includes(s.pose)){
  const q=s.pose==='rise'?1-t:s.pose==='down'?1:t;
  const drop=smooth(.13,.56,q),flinch=smooth(.06,.14,q)-smooth(.14,.44,q);
  const bounce=smooth(.56,.61,q)-smooth(.61,.7,q);
  p.turn=-92*drop+5*bounce;
  // Rotate around the rear heel until the body makes ground contact.
  const rot=drop*Math.PI/2;
  p.bob=245-Math.max(245*Math.cos(rot)+49*Math.sin(rot),98*Math.sin(rot))-17*bounce-4*flinch;
  p.shift=-152*Math.sin(rot)-22*flinch;p.lean=-19*flinch;p.nod=-14*flinch+6*drop;
  p.frontLeg=-23*flinch-7*drop;p.backLeg=26*flinch+6*drop;
  p.frontArm=103-74*flinch-30*drop;p.backArm=56-68*flinch+20*drop;
  p.swing=36*drop-42*flinch;p.sleep=q>.43
 }
 if(s.pose==='flinch'){
  const f=beat(.06,.2,.89);p.lean=-22*f;p.nod=-15*f;p.h=9*f;p.bob=15*f;p.swing=-31*f;p.frontArm-=70*f;p.backArm-=35*f
 }
 if(s.pose==='punch'||s.pose==='slash'){
  const wind=beat(0,.23,.41),hit=beat(.23,.43,.88);
  p.shift=32*hit-11*wind;p.lean=14*hit-9*wind;p.nod=-p.lean*.65;
  p.frontLeg=14*hit;p.backLeg=-13*hit;p.bob=6*hit;
  p.backArm=50+52*hit;p.frontArm=76+44*wind-97*hit;p.extension=1+.28*hit;
  if(s.pose==='slash'){p.swing=8-83*wind+40*hit;p.frontArm=18-72*wind+38*hit}
 }
 if(s.pose==='kick'){
  const wind=beat(0,.23,.4),hit=beat(.2,.45,.95);
  p.frontLeg=-99*hit+17*wind;p.lx=58*hit;p.ly=-24*hit;p.lean=-16*hit;
  p.frontArm=99+36*hit;p.backArm=50-78*hit
 }
 if(s.pose==='jump'){
  const f=Math.max(0,Math.min(1,(t-.14)/.7)),air=4*f*(1-f);
  p.bob=26*(beat(0,.14,.26)+beat(.75,.84,1))-145*air;p.frontLeg=42*air;p.backLeg=-32*air;
  p.frontArm=103+61*air;p.backArm=56-96*air;p.lean=8*air;p.swing=-20*air
 }
 if(s.pose==='wave'){
  const up=smooth(0,.17)-smooth(.83,1);p.frontArm=103+up*(141+21*Math.sin(a*3));p.nod=5*step
 }
 if(s.pose==='idle'){p.h=4*step;p.lean=1.7*step;p.frontArm+=3*lift;p.backArm-=3*step;p.swing=2*step}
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
  else if(typeof s[k]==='number'){let ranges={gunSize:[60,145],fxSize:[50,180],cadence:[50,200],bulletSize:[50,200],bulletSpeed:[50,250],zoom:[70,145],angle:[-70,70],headY:[-40,40],armAngle:[-35,35],legSpread:[-25,60],weaponX:[-90,90],weaponY:[-90,90]};let r=ranges[k]||[-100,100];s[k]=bounded(raw[k],r[0],r[1],s[k]);}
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
 const motionID=shoots(state.pose)?state.pose+'-'+state.weapon:state.pose;if(currentPose!==motionID){currentPose=motionID;phase=0;playing=true;lastTime=0}render();$('undo').disabled=undoStack.length===0;$('redo').disabled=redoStack.length===0;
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
// Untrimmed sprite coordinates. Weapon::getRate initial values in seconds.
// Finite loops keep the cycle boundary between shots.
const intervals={aa12:.45,ak47:.1,desertEagle:.25,gDesertEagle:.2,hunting:.55,m16:.5,m1881:.25,m61:.08,magnum:.6,mp5:.06,shotgun:.75,sniper:.8,tavor:.12,tec9:.15,uzi:.1,xm8:.085,emp:1.5,flamethrower:.15,rg6:.25,sawgun:1,smaw:1.25};
const muzzles={aa12:[.916,.348],ak47:[.982,.26],desertEagle:[.90,.19],gDesertEagle:[.926,.193],hunting:[.982,.32],m16:[.98,.30],m1881:[.946,.195],m61:[.98,.53],magnum:[.96,.25],mp5:[.969,.27],shotgun:[.975,.215],sniper:[.985,.335],tavor:[.994,.37],tec9:[.935,.16],uzi:[.963,.22],xm8:[.982,.38],smaw:[.98,.36],rg6:[.972,.36],emp:[.98,.5],sawgun:[.98,.48],flamethrower:[.96,.27]};
const pulses=k=>Math.max(1,Math.round(1.2/(intervals[k]||1)));
const durationFor=s=>shoots(s.pose)?pulses(s.weapon)*intervals[s.weapon]*100/s.cadence:loops[s.pose];
// M16::updateItemStep emits three rounds per trigger.
function roundAge(key,t){
 const a=t*intervals[key];
 return key==='m16'?a-.06*Math.min(2,Math.floor((a+1e-8)/.06)):a
}
// Travel times across the visible shot, in seconds at normal preview speed.
const travel={sniper:.092,hunting:.104,m16:.11,tavor:.116,xm8:.115,ak47:.12,m61:.117,magnum:.128,desertEagle:.14,gDesertEagle:.14,mp5:.143,uzi:.15,tec9:.146,aa12:.155,shotgun:.16,m1881:.16};
function fireFX(ctx,hand,theta,t,key,gx,gy,scale,s,launch,aimTheta){
 const [x,y]=muzzles[key],[w,h]=frames[key].source,dt=intervals[key],age=Math.max(0,roundAge(key,t));
 const length=(x-gx)*w*scale;
 ctx.save();ctx.translate(...hand);ctx.rotate(theta);ctx.translate(length,(y-gy)*h*scale);
 const sprite=(name,X,Y,z,rotation=0,opacity=1)=>{
  ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,opacity));draw(ctx,name,X,Y,{scale:z,angle:rotation});ctx.restore()
 };
 const smoke=(X,Y,z,a)=>sprite('smoke',X,Y,z,t*100,a);
 const size=s.fxSize/100;
 if(key==='flamethrower'){
  // Each packet ages independently, including across the loop seam.
  for(let j=5;j>=0;j--){
   const f=(j+t)*dt/.56;if(f>=1)continue;
   const x=24+310*f,y=-39*f*f+Math.sin(12*f)*6;
   const z=(.123+.34*f)*size,fade=Math.min(1,(1-f)*4);
   sprite('flame1',x,y,z,-13*f,fade);
   if(f>.22)sprite('flame2',x+18*f,y,z*.91,155*f,fade*Math.min(.84,(f-.22)*2))
  }
 }else if(key==='emp'){
  const f=age/.74;
  if(f<1){
   const x=27+270*Math.min(1,f*1.22),burst=Math.max(0,(f-.64)/.36);
   const z=(.16+.12*Math.min(1,f*6)+.33*burst)*size;
   const alpha=Math.min(1,(1-f)*5);
   sprite('empBubble',x,0,z,0,alpha*.83);
   sprite(Math.floor(age*17)%2?'emp1':'emp2',x,0,z*1.52,86*f,alpha)
  }
 }else if(key==='sawgun'){
  const f=age/.62;
  if(f<1)sprite('wormDroneSaw',20+329*f,0,.78*size,1440*f,Math.min(1,(1-f)*7));
  if(age>.76)sprite('wormDroneSaw',-18,0,.78*size*Math.min(1,(age-.76)*7),age*1800)
 }else if(key==='smaw'||key==='rg6'){
  const f=age/(key==='smaw'?.38:.24);
  if(f<1){
   const X=38+235*f;
   if(key==='smaw'){
    for(let j=1;j<=4;j++)smoke(X-34-j*21,0,.065+.025*j,.42-j*.07);
    sprite('flame1',X-49,0,.108*size);sprite('rocket',X,0,.44*size)
   }else sprite('mortar',X,47*f*f,.56*size,20*f)
  }
  if(age<.2)smoke(16,-age*100,.12+age*.79,.6-age*3)
 }else{
  const scatter=['aa12','shotgun','m1881'].includes(key),silenced=key==='gDesertEagle';
  const flash=key==='m16'?.03:Math.min(.05,dt*.43);
  if(age<flash&&!silenced){
   const size=(scatter?1:key==='sniper'?1.14:key==='m61'?.88:pistols.includes(key)?.46:.69)*(1-.46*age/flash);
   draw(ctx,'flare',-4,0,{ax:0,ay:.5,scale:size})
  }
  if(age<.145&&!silenced)smoke(18+age*195,-age*144,.077+age*.52,.3*(1-age/.145));
  // Maintain separate projectile and ejected-case lifetimes for automatic weapons.
  const life=Math.min(.32,travel[key]*145/s.bulletSpeed);
  const tr=ctx.getTransform(),pixel=Math.min(21,1/Math.max(.01,Math.hypot(tr.a,tr.b)));
  const diameter=Math.max(scatter?8:key==='sniper'?15:12,(scatter?3.6:6)*pixel)*s.bulletSize/100;
  const rounds=key==='m16'?[0,.06,.12].map(offset=>t*dt-offset):Array.from({length:Math.ceil(.32/dt)},(_,i)=>age+i*dt);
  for(const a of rounds){
   if(a<0||a>=.32)continue;
   const f=a/life;
   if(f<1){
    ctx.save();
    ctx.translate(-length,-(y-gy)*h*scale);ctx.rotate(-theta);
    ctx.translate(launch[0]-hand[0],launch[1]-hand[1]);ctx.rotate(aimTheta);
    ctx.translate(length,(y-gy)*h*scale);
    for(const n of scatter?[-2,-1,0,1,2]:[0]){
     const X=19+f*(308-Math.abs(n)*16),Y=n*f*21;
     const r=diameter/2,L=diameter*(scatter?1.25:2.05);
     ctx.save();ctx.translate(X,Y);ctx.rotate(n*.093);ctx.globalAlpha=Math.min(1,(1-f)*10);
     if(tracking){
      const m=ctx.getTransform(),pad=L+2;
      tracking[0]=Math.min(tracking[0],m.e-pad);tracking[1]=Math.min(tracking[1],m.f-pad);
      tracking[2]=Math.max(tracking[2],m.e+pad);tracking[3]=Math.max(tracking[3],m.f+pad)
     }else{
      const tail=Math.min(X-1,Math.max(L*1.8,(scatter?25:64)*.17/life));
      const line=ctx.createLinearGradient(-tail,0,0,0);
      line.addColorStop(0,'#ffedab00');line.addColorStop(1,'#ffe39dc9');
      ctx.fillStyle=line;ctx.fillRect(-tail,-r*.48,tail,r*.96);
      ctx.beginPath();ctx.moveTo(-L/2,-r);ctx.lineTo(0,-r);
      ctx.quadraticCurveTo(L,-r*.2,L/2,0);ctx.quadraticCurveTo(L*.35,r,0,r);
      ctx.lineTo(-L/2,r);ctx.closePath();ctx.fillStyle='#ffdc50';ctx.fill();
      ctx.lineWidth=Math.max(1.6,r*.42);ctx.strokeStyle='#301b09';ctx.stroke();ctx.fillStyle='#fffbe3';ctx.fillRect(-L*.4,-r*.62,L*.58,r*.51)
     }
     ctx.restore()
    }
    ctx.restore()
   }
   if(a<.32&&!['magnum','m1881'].includes(key)){
    sprite('shell',-length+41-374*a,-10-768*a+2580*a*a,scatter?.39:.28,-65+1280*a,Math.min(1,(.32-a)*30))
   }
  }
 }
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
 s=dressed(s);
 if(['wave','punch','sleep','nap','kick','fall','down','rise'].includes(s.pose))s.weapon='';
 if(s.pose==='slash')s.weapon='machete';if(shoots(s.pose)&&!muzzles[s.weapon])s.pose='aim';
 const p=motion(s,s.time??0),rad=Math.PI/180;
 ctx.save();ctx.translate(400,400);ctx.scale((s.flip?-1:1)*s.zoom/100,s.zoom/100);
 ctx.translate(p.shift||0,p.bob);ctx.rotate(p.turn*rad);ctx.translate(0,46);
 function upper(){ctx.translate(0,42);ctx.rotate(p.lean*rad);ctx.translate(0,-42)}

 // SoldierView pivots, converted from game points to 4x atlas pixels.
 function leg(x,y,angle){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle*rad);
   if(s.leg)draw(ctx,s.leg,0,67.2);
   else{
    // Front cuff overlaps the top of the shoe, as in leg1 and leg3.
    // No skin layer under opaque pants. The complete foot pivots with the shin.
    ctx.translate(0,67);
    if(!s.pant)draw(ctx,s.legType,-12,-24,{tint:s.skin});
    draw(ctx,'foot',2,41,{tint:s.boots});
    draw(ctx,'shoe',2,41);
    if(s.pant)draw(ctx,s.pant,-12,-24);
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
 const shot=(Math.min(.9999999,s.time||0)*pulses(s.weapon))%1;
 const power=({flamethrower:0,sawgun:.25,emp:.45,aa12:1.3,shotgun:1.7,sniper:1.45,smaw:1.25,m61:.38,mp5:.5,uzi:.48})[s.weapon]??.8;
 const kick=shoots(s.pose)?power*Math.max(0,1-roundAge(s.weapon,shot)/Math.min(.16,intervals[s.weapon]*.88))**2:0;
 const theta=((({fire:0,lowfire:0,slash:-20,standing:18,ready:18,aim:0,pickup:25,crouch:3,flight:0,roll:18,rollBack:18,gunwalk:0,gunback:0,crawl:3,retreat:3,duck:6})[s.pose]??12)+p.swing+s.angle-1.15*kick)*rad;

 const dual=pistols.includes(s.weapon)&&s.grip==='dual',braced=pistols.includes(s.weapon)&&s.grip==='both';
 const one=/^(desertEagle|gDesertEagle|magnum|tec9|uzi|shield|deflector|machete)$/.test(s.weapon);
 const [ax,ay,dx,dy,gx,gy]=mounts[s.weapon]||[0,.5,0,0,.28,.64];
 const [w,h]=armed?frames[s.weapon].source:[0,0];
 const unit=(({tec9:.82,uzi:.88,mp5:.94,gDesertEagle:.88,desertEagle:.94,magnum:.94,smaw:.8,m61:.8,sawgun:1})[s.weapon]||1)*s.gunSize/100;
 const shoulder=[-68,-60],other=[20,-60];
 const along=(x,y,a,d,r=0)=>[x+Math.cos(a)*d-Math.sin(a)*r,y+Math.sin(a)*d+Math.cos(a)*r];
 const handAngle=(s.pose==='slash'?p.frontArm:armed?theta/rad+(one?16:20):p.frontArm)+s.armAngle;
 const grip=along(...shoulder,handAngle*rad,124,6);
 const desired=along(...grip,theta,dx*.35+s.weaponX-14*kick,-dy*.35+s.weaponY);
 const vx=desired[0]-shoulder[0],vy=desired[1]-shoulder[1],reach=Math.min(145,Math.max(92,Math.hypot(vx,vy)));
 const hand=along(...shoulder,Math.atan2(vy,vx),reach);
 // Once fired, a round travels along the original aim line as the barrel recoils.
 const aimTheta=theta+1.15*kick*rad;
 let launch=hand;
 if(shoots(s.pose)&&travel[s.weapon]){
  const base=along(...shoulder,aimTheta+((one?16:20)+s.armAngle)*rad,124,6);
  const destination=along(...base,aimTheta,dx*.35+s.weaponX,-dy*.35+s.weaponY);
  const X=destination[0]-shoulder[0],Y=destination[1]-shoulder[1];
  launch=along(...shoulder,Math.atan2(Y,X),Math.min(145,Math.max(92,Math.hypot(X,Y))))
 }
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
  if(shoots(s.pose))fireFX(ctx,farHand,theta,shot,s.weapon,gx,gy,unit,s,along(...other,aimTheta+.04,125,-8),aimTheta);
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
 ctx.save();ctx.translate(hx,hy);ctx.rotate((p.nod||0)*rad);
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
   if(p.sleep&&!tracking){
    ctx.save();ctx.strokeStyle='#211c19';ctx.lineWidth=6;ctx.lineCap='round';
    for(const x of [7,75]){ctx.beginPath();ctx.moveTo(x-18,37);ctx.quadraticCurveTo(x,48,x+18,37);ctx.stroke()}ctx.restore()
   }else{part(s.eye,25,3,null,true);part(s.eye,-7,3)}
   part(s.brow,27,-(p.lift||0),s.hairColor,true);part(s.brow,-9,-(p.lift||0)*.7,s.hairColor);
   part(s.burn,-25,-1,s.hairColor);
   part(s.beard,-24,4,s.hairColor);if(p.open&&!['mouth27','mouth28','mouth23','mouth14','mouth15','mouth16'].includes(s.mouth)){
     const smile=['mouth4','mouth5','mouth7','mouth10','mouth24','mouth26'].includes(s.mouth);
     part(smile?(p.open===1?'mouth7':'mouth5'):(p.open===1?'mouth6':'mouth8'),-10,14);
   }else if(p.open){
     ctx.save();ctx.translate(28,88);ctx.scale(1,1+p.open*.12);draw(ctx,s.mouth,0,0);ctx.restore()
   }else part(s.mouth,-10,14);
   part(s.mustache,-7,10,s.hairColor);
   part(s.glasses,-27,-8);
   draw(ctx,s.hair,4,-4,{tint:s.hairColor});
   part(s.hat,-45,-32);
 }
 ctx.restore();
 if(['flinch','fall'].includes(s.pose)){
  const age=(s.time||0)*loops[s.pose]-(s.pose==='fall'?.085:.038);
  if(age>=0&&age<.13){ctx.save();ctx.globalAlpha=1-age/.13;draw(ctx,'hitmark',80,-25,{scale:.65+age*3});ctx.restore()}
 }
 if(armed){
   draw(ctx,s.weapon,...origin,{ax,ay:1-ay,angle:theta/rad,scale:unit});
   if(shoots(s.pose))fireFX(ctx,hand,theta,shot,s.weapon,gx,gy,unit,s,launch,aimTheta);

   target(shoulder,hand);
 }else arm(...shoulder,handAngle,p.extension||1);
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
let currentPose='',fireKey='',fireBox;
function measureFire(s,g){
 const key=JSON.stringify({...s,zoom:100,bg:''});
 if(fireKey!==key){
  const b=[Infinity,Infinity,-Infinity,-Infinity];
  tracking=b;
  try{for(let i=0;i<48;i++)renderAvatar(g,{...s,time:i/(48*(shoots(s.pose)?pulses(s.weapon):1)),zoom:100})}finally{tracking=null}
  fireBox=b;fireKey=key
 }
 return fireBox
}
function preview(){
 const c=$('preview'),g=c.getContext('2d');
 const width=Math.max(1,c.clientWidth),height=Math.max(1,c.clientHeight);
 const ratio=Math.min(2,1500/Math.max(width,height));
 if(c.width!==Math.round(width*ratio)||c.height!==Math.round(height*ratio)){c.width=Math.round(width*ratio);c.height=Math.round(height*ratio)}
 g.resetTransform();g.clearRect(0,0,c.width,c.height);
 if((shoots(state.pose)&&muzzles[state.weapon])||Object.hasOwn(extra,state.pose)||state.weapon&&state.gunSize!==100){
 const b=measureFire(state,g),k=.94*Math.min(c.width/(b[2]-b[0]),c.height/(b[3]-b[1]))*state.zoom/100;
 g.translate(c.width/2,c.height/2);g.scale(k,k);g.translate(-(b[0]+b[2])/2,-(b[1]+b[3])/2);
 }else{
 const rolling=state.pose.startsWith('roll');
 const scale=(rolling?Math.min(c.width,c.height)/(940):Math.min(c.height/(state.pose==='pickup'?900:state.pose==='flight'?960:shoots(state.pose)?770:660),c.width/(shoots(state.pose)?1230:880)))*state.zoom/100;
 g.translate(c.width*(rolling?.5:shoots(state.pose)?(state.flip?.71:.29):(state.flip?.57:.43)),c.height*(rolling?.5:state.pose==='pickup'?.4:state.pose==='flight'?.39:.53));g.scale(scale,scale);g.translate(-400,-400);
 }
 renderAvatar(g,{...state,time:phase,zoom:100});
 $('scrub').value=Math.round(phase*1000);$('play').textContent=playing?'Ⅱ':'▶';
 $('play').disabled=$('scrub').disabled=!loops[state.pose];
}
function render(){
 if(!ready||previewFrame)return;
 previewFrame=requestAnimationFrame(now=>{
  previewFrame=0;
  if(!document.body.classList.contains('open'))return;
  const duration=durationFor(state);
  if(duration&&playing&&lastTime){
   phase+=Math.min(100,now-lastTime)*rate/(duration*1000);
   if(phase>=1){if(repeat)phase%=1;else{phase=1;playing=false}}
  }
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
  const groups={
   'Poses':['standing','ready','aim','crouch','idle','talk','wave'],
   'Combat':['fire','lowfire','punch','slash','kick','flinch','fall','down','rise'],
   'Movement':['walk','reverse','run','runBack','gunwalk','gunback','jump','flight','roll','rollBack'],
   'Low movement & rest':['duck','crawl','retreat','pickup','nap','sleep']
  };
  for(const [title,keys] of Object.entries(groups)){
   const sec=section(title),grid=el('div','pose-grid');sec.append(grid);
   for(const k of keys){const v=poses[k];let b=el('button','',v);b.dataset.key='pose';b.dataset.value=k;b.onclick=()=>{if(shoots(k)&&!muzzles[state.weapon]){setTab('gear');notify('Choose a gun, then select Fire.');return}change({pose:k,...(['gunwalk','gunback'].includes(k)&&!state.weapon?{weapon:'ak47'}:{})})};grid.append(b)}
  }
 }
 if(tab==='gear'){
  tileSection('Equipment','weapon',Object.keys(weaponNames).filter(k=>frames[k]),{none:true,patch:v=>({weapon:v,...(shoots(state.pose)&&!muzzles[v]?{pose:'aim'}:{})})});
  const grip=section('Sidearm grip');grip.id='grip';const group=el('div','pose-grid');grip.append(group);
  for(const [v,label] of [['single','One hand'],['both','Two hands'],['dual','Dual wield']]){
   let b=el('button','',label);b.dataset.key='grip';b.dataset.value=v;b.onclick=()=>change({grip:v});group.append(b)
  }
 }
 if(tab==='adjust'){
  let angle=section('Adjust pose');const reset=el('button','','Reset adjustments');reset.id='resetPose';reset.onclick=()=>change({gunSize:100,fxSize:100,cadence:100,bulletSize:100,bulletSpeed:100,angle:0,armAngle:0,legSpread:0,headY:0,weaponX:0,weaponY:0},{rebuild:true,message:'Adjustments reset'}); angle.append(reset);
  rangeControl(angle,'Aim angle','angle',-70,70,'°');rangeControl(angle,'Arm rotation','armAngle',-35,35,'°');rangeControl(angle,'Leg spread','legSpread',-25,60);rangeControl(angle,'Head height','headY',-40,40);rangeControl(angle,'Weapon offset X','weaponX',-90,90);rangeControl(angle,'Weapon offset Y','weaponY',-90,90);
  rangeControl(angle,'Weapon size','gunSize',60,145,'%');
  const ammo=section('Firing effects');
  rangeControl(ammo,'Fire rate','cadence',50,200,'%');
  rangeControl(ammo,'Special effect size','fxSize',50,180,'%');
  rangeControl(ammo,'Bullet size','bulletSize',50,200,'%');
  rangeControl(ammo,'Bullet speed','bulletSpeed',50,250,'%');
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
  state=sanitize(DEFAULT);ready=true;installStudio();bind();$('loader').hidden=true;setTab(tab);sync(false);notify('');
 }catch(e){$('enter').textContent='Retry loading';$('enter').disabled=false;$('enter').onclick=()=>location.reload();$('loader').textContent='Could not load sprite assets. Serve this folder through a web server.';notify('Asset load failed: '+e.message,true);console.error(e)}
}
let lastKey='',lastPicture,scratch;
function nativePNG(){
 const key=JSON.stringify({...state,time:phase,zoom:100,bg:''});if(lastPicture&&lastKey===key)return lastPicture;
 const c=scratch||(scratch=makeCanvas(1600,1600)),g=c.getContext('2d',{willReadFrequently:true});
 g.resetTransform();g.clearRect(0,0,1600,1600);
 const box=[Infinity,Infinity,-Infinity,-Infinity];tracking=box;
 try{renderAvatar(g,{...state,time:phase,zoom:100})}finally{tracking=null}
 g.translate(Math.round(800-(box[0]+box[2])/2),Math.round(800-(box[1]+box[3])/2));renderAvatar(g,{...state,time:phase,zoom:100});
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
 document.querySelectorAll('link[rel=stylesheet][href*="studio.css"]').forEach(l=>l.disabled=true);
 const style=el('style');
 style.textContent=`:root{color-scheme:dark;--bg:#0b0f16;--panel:#131a25;--panel2:#192232;--line:#2a364a;--text:#e8eef8;--muted:#a9bad1;--mint:#78e3b7;--blue:#8ab4ff;--gap:clamp(6px,1.2vmin,12px);--h:clamp(33px,5.4vmin,44px);--small:clamp(11px,1.55vmin,14px);font:600 clamp(12px,1.75vmin,16px)/1.35 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--text)}
*{box-sizing:border-box;min-width:0}
html,body{height:100%;width:100%;margin:0;overflow:hidden;background:var(--bg);-webkit-text-size-adjust:100%;user-select:none;-webkit-user-select:none}
body{height:100dvh;display:grid;grid-template-rows:auto minmax(0,1fr);gap:var(--gap);padding:max(5px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))}
[hidden],.preview-heading,.local,.loader,.editor-top h2,.section-text,.zoom>span:first-child,#rotate{display:none!important}
button,input,select{font:inherit;color:inherit;cursor:pointer;accent-color:var(--mint);-webkit-tap-highlight-color:transparent}
button,select,#slotName{min-height:var(--h);border-radius:6px;border:1px solid #34435a;background:#1b2637;padding:5px 10px;line-height:1.23;white-space:normal;overflow-wrap:anywhere;touch-action:manipulation}
button{transition:background-color .12s,border-color .12s;position:relative}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--blue);outline-offset:-2px}
button:disabled{opacity:.42;cursor:default}
@media(hover:hover){button:not(:disabled):not(.swatch):hover{border-color:#84a1c8;background-color:#293950}}
.top,.workspace{width:min(100%,1680px);margin:0 auto}
.top,.top-actions,.brand,.seg,.stage-top,.stage-bottom,.zoom,.timeline,.section-head,.footer,.preset-actions,.buttons{display:flex;align-items:center;gap:var(--gap)}
.top,.stage-top,.stage-bottom,.footer,.section-head{justify-content:space-between}
.top{padding-bottom:var(--gap);border-bottom:1px solid var(--line)}
.brand{color:inherit;text-decoration:none;font-weight:780;font-size:clamp(15px,2.3vmin,21px);letter-spacing:-.03em}
.emblem{background:#16413d;color:var(--mint);font-weight:900;border:1px solid #356660;padding:4px 7px;border-radius:6px;letter-spacing:-.08em}
.top-actions,.preset-actions,.seg{gap:5px}
.top-actions button{padding:4px 10px}
#undo,#redo,#full,#sound,#flip,.seg button,#play{width:var(--h);padding:0;font-size:18px}
#sound[aria-pressed=true]{color:var(--mint)}
.workspace{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:var(--gap);min-height:0}
.preview,.editor{display:grid;min-height:0;grid-template-rows:minmax(0,1fr) auto;gap:var(--gap)}
.stage,.editor,dialog{border:1px solid var(--line);background:var(--panel);border-radius:9px;overflow:hidden}
.stage{position:relative;display:grid;grid-template-rows:minmax(0,1fr) auto auto;min-height:0}
.checker{background-color:#253348;background-image:radial-gradient(#50617b 1px,transparent 1px);background-size:18px 18px}
.light{background:#dbe5f5}.dark{background:#111722}
.stage-top{position:absolute;inset:var(--gap) var(--gap) auto;pointer-events:none;z-index:1}
.stage-top button{pointer-events:auto;background:#101a2bec}
#preview{grid-row:1;display:block;width:100%;height:100%;min-height:0;object-fit:contain;pointer-events:none;contain:strict}
.stage-bottom,.timeline{background:#101825f5;padding:6px 9px;border-top:1px solid #32425a;font-size:var(--small)}
.stage-bottom{grid-row:3;flex-wrap:wrap}.timeline{grid-row:2}.timeline:has(#play:disabled){display:none}
.timeline input,.zoom input{flex:1;width:0;margin:0}.timeline select{min-width:80px}
.timeline button,.timeline select{min-height:28px;padding:2px 6px}
#poseLabel{flex:1 1 110px;overflow-wrap:anywhere}.zoom{flex:1 1 100px;max-width:47%}
#zoomValue{min-width:38px;text-align:right;font-variant-numeric:tabular-nums}
.exportbar{display:grid;grid-template-columns:1fr .9fr 1.12fr;gap:var(--gap);align-items:stretch}
.exportbar label{font-size:0}.exportbar select,.exportbar button{font-size:var(--small);width:100%;height:100%;padding:4px}
#movie,#createMovie,#commit,#editSlot,#gate #enter{color:#092b24;background:var(--mint);border-color:#78e3b7;font-weight:780}
#download,#save{background:#1d3656;color:#cee5ff;border-color:#436993}
.editor{grid-template-rows:auto minmax(0,1fr) auto;gap:0}
.editor-top,.footer{background:#101722;padding:var(--gap);border-bottom:1px solid var(--line)}
.tabbar{display:grid;grid-template-columns:1.17fr .86fr .98fr .8fr 1.1fr .96fr;gap:3px}
.tabbar button{background:transparent;color:var(--muted);border:1px solid transparent;padding:4px 2px;font-size:clamp(11px,1.5vw,15px)}
button.active,.tabbar button.active{border-color:var(--mint);color:#ecfff8;box-shadow:inset 0 0 0 1px var(--mint)}
.tabbar button.active{background:#173632;color:var(--mint);box-shadow:none}
#jump{display:none}
.options{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#51617a transparent;-webkit-overflow-scrolling:touch;overflow-anchor:none;padding:0 var(--gap) 14px}
.section{margin:0 0 var(--gap)}
.section-head{position:sticky;top:0;z-index:2;background:var(--panel);padding:10px 0 7px;flex-wrap:wrap;gap:4px}
h3{font-size:inherit;margin:0;letter-spacing:.01em}.selection-text{color:var(--blue);font-size:var(--small);overflow-wrap:anywhere}
.tile-grid,.slots,.pose-grid,.color-group{display:grid;gap:var(--gap)}
.gallery,.slots{grid-template-columns:repeat(auto-fit,minmax(min(100%,clamp(74px,9vw,112px)),1fr))}
.tile,.slot{display:grid;grid-template-rows:1fr auto;align-items:center;justify-items:center;gap:5px;background:var(--panel2);border:1px solid var(--line);padding:6px 4px;height:auto;min-height:0}
.tile canvas,.slot canvas{width:100%;height:clamp(55px,12vmin,106px);object-fit:contain;display:block}
.gallery canvas,.slot canvas{height:clamp(76px,16vmin,144px)}
.tile span,.slot span{font-size:var(--small);text-align:center;overflow-wrap:anywhere;max-width:100%;white-space:normal;line-height:1.28}
.tile .none{font-size:30px}.slot small{position:absolute;top:4px;left:6px;color:var(--muted);font-size:10px}
.slot strong{color:var(--blue);font-size:24px;min-height:clamp(55px,11vmin,108px);display:grid;place-items:center}
.slot:has(strong){background:#111925;border-style:dashed}
.tile-grid:not(.gallery),.color-group{display:flex;overflow-x:auto;padding:2px 0 6px;scrollbar-width:thin;scrollbar-color:#51617a transparent;overscroll-behavior-x:contain}
.tile-grid:not(.gallery) .tile{flex:0 0 clamp(78px,10vw,122px)}
.swatch{background:var(--swatch);border:1px solid #66758a;flex:0 0 clamp(35px,6vmin,54px);aspect-ratio:1;min-height:0}
.swatch.active{outline:2px solid white;outline-offset:-4px;box-shadow:none}
.clearGlove{background:repeating-conic-gradient(#fff 0 25%,#95a4b8 0 50%) 0/14px 14px}
.pose-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,110px),1fr))}
.pose-grid button{min-height:clamp(41px,7vmin,62px);padding:6px;font-size:var(--small)}
#download,#save,.pose-grid button,.preset-actions button:not(#save){
 background-image:linear-gradient(#0c1930ce,#0d192bdd),var(--plate);background-size:100% 100%;
}
.pose-grid button.active{color:var(--mint);background:#173632}
.tabbar button,.preset-actions button,.top-actions button{overflow-wrap:normal}
.top-actions{flex-wrap:wrap;justify-content:flex-end}
.preset-actions{flex-wrap:wrap}
#slotName{width:100%;cursor:text;user-select:text}
@media(max-width:950px){.tabbar{grid-template-columns:repeat(3,1fr)}.tabbar button{min-height:28px}}
.row-control{display:grid;grid-template-columns:34% 1fr 42px;gap:7px;align-items:center;min-height:40px;font-size:var(--small)}
.row-control input{width:100%}.row-control output{text-align:right;color:var(--blue)}
.footer{border-top:1px solid var(--line);border-bottom:0;flex-wrap:wrap;gap:5px}
#status{color:var(--muted);font-size:var(--small);flex:1 1 100px;overflow-wrap:anywhere}
#status:empty{display:none}.preset-actions{margin-left:auto}.preset-actions button{font-size:var(--small);padding:4px 9px}
dialog{color:var(--text);padding:16px;overflow:auto;max-height:94dvh;width:min(440px,94vw)}
dialog::backdrop{background:#050a13ce}dialog h2{margin:0 0 10px;font-size:18px;overflow-wrap:anywhere}
dialog label{display:grid;grid-template-columns:38% 1fr;gap:8px;align-items:center;margin:6px 0}
dialog input,dialog select{width:100%;min-height:32px}
.buttons{flex-wrap:wrap}.buttons button{flex:1 0 auto;padding:6px 10px}
#info{padding:7px 0;color:var(--muted)}#delSlot,.error{color:#ff9298!important}
#gate,#rotate{position:fixed;inset:0;z-index:10;display:grid;place-content:center;justify-items:center;text-align:center;gap:2vmin;background:radial-gradient(ellipse at 50% 60%,#24436b,#0b101a 73%)}
#gate small{color:var(--mint);letter-spacing:.24em}#gate h1{margin:0;font-size:clamp(26px,7vmin,65px);line-height:1.08;letter-spacing:-.045em}
#lineup{width:min(86vw,79vh,620px);height:auto}#gate #enter{width:210px;min-height:42px;font-size:16px}
body:not(.open) .workspace,body:not(.open) .top{visibility:hidden}
@media(orientation:portrait){body.open #rotate{display:grid!important}body.open .workspace,body.open .top{visibility:hidden}}
@media(max-width:760px){.tabbar{grid-template-columns:repeat(3,1fr)}.tabbar button{min-height:27px}.workspace{grid-template-columns:42fr 58fr}.top-actions{gap:3px}.top-actions button{padding:3px 5px}.gallery,.slots{grid-template-columns:repeat(3,1fr)}}
@media(max-height:480px){.section-head{padding:6px 0}.footer,.editor-top,.stage-bottom,.timeline{padding:4px 6px}.preset-actions button{min-height:27px}.slot canvas,.gallery canvas{height:68px}.top{padding-bottom:4px}}
@media(max-width:560px){.brand span:last-child{display:none}.exportbar{grid-template-columns:1fr 1fr}.exportbar label{grid-column:1/-1}.zoom{max-width:100%}}
 :root{--gold:#e0ffff;--gap:clamp(5px,1.3vmin,12px)}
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
 body .tile.active:not(.swatch){background-image:var(--b03_square);outline:2px solid #e1ffff;outline-offset:-3px}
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
 @media(max-width:720px){.editor-top .tabbar{grid-template-columns:repeat(3,1fr);gap:1px}body .editor-top .tabbar button{min-height:28px;font-size:12px}.row-control{grid-template-columns:100px 1fr 35px;gap:4px}}


body .editor-top .tabbar button,body .pose-grid button,body button.tile,body button.slot{white-space:normal;height:auto;line-height:1.25;padding:5px 4px}
body .tile.active:after{position:absolute;right:5px;top:5px;width:17px;height:17px;filter:drop-shadow(0 1px 2px #132b55)}
body .tile span,body .slot span{color:white;text-shadow:0 1px 2px #102650;line-height:1.3}
body .pose-grid button.active,body .stage-top button.active{outline:2px solid #dfffff;outline-offset:-3px;border-radius:6px}
body .stage.dark{background:#101928}body .stage.light{background:#e6efff}
body #gate{background:radial-gradient(ellipse at center,#5278bc,#152e59 75%)}
body .emblem{background:#24437c;color:white;border-color:#95b4ff}
body #slotName{background:#243e71;color:#fff}
body .section-head{margin-bottom:4px}
body .row-control output{color:white}
body input{accent-color:#cbeaff}
body .timeline select{padding:3px 7px}
body #sound[aria-pressed=true]{color:white}
body .top,body .footer,body .editor-top{border-color:#90adf5}
@media(max-width:900px){body .editor-top .tabbar{grid-template-columns:repeat(3,minmax(0,1fr))}body .editor-top .tabbar button{min-height:27px;padding:3px;font-size:12px}}

body .timeline{gap:4px;display:grid;grid-template-columns:32px 26px minmax(42px,1fr) 26px 74px 52px}
body .timeline .stepFrame{font-size:20px;line-height:1;padding:0}
body .timeline #repeat{background-image:var(--b03_mid);padding:0 3px;font-size:12px}
body .timeline #scrub{width:100%}body .timeline #play{width:100%}
body .timeline #speed{min-width:0;width:100%;padding:0 3px}
@media(max-width:720px){body .timeline{grid-template-columns:27px 21px minmax(32px,1fr) 21px 59px 42px;gap:2px;padding:3px}body .timeline #speed{font-size:11px}}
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
 for(const name of ['b03_big','b03_sq','b03_box','b03_sml_box','b03_sml','b03_top','b03_bot','b03_mid','b03_square','check','edit','reload','cog','vid'])document.documentElement.style.setProperty('--'+name,'url('+getSprite(name).toDataURL()+')');
 polish();toolsUI();document.documentElement.style.setProperty('--square','url('+getSprite('b03_square').toDataURL()+')');
 document.documentElement.style.setProperty('--plate','url('+getSprite('b03_mid').toDataURL()+')');
 $('resolution').prepend(new Option('Original','0'));$('resolution').value='0';
 $('resolution').onchange=()=>notify($('resolution').value==='0'?'Transparent · 100% · cropped':'Square PNG uses zoom and background');
 $('download').textContent='↓ PNG';$('save').textContent='Save preset';$('load').textContent='Import';
 for(const o of $('resolution').options||[])if(+o.value)o.textContent=o.value+' px';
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
 const once=el('button','','Loop');once.id='repeat';once.title='Playback mode';
 once.onclick=()=>{repeat=!repeat;once.textContent=repeat?'Loop':'Once';once.setAttribute('aria-pressed',String(repeat))};
 bar.append(once);
 for(const [sign,label] of [[-1,'‹'],[1,'›']]){
  const key=el('button','stepFrame',label);key.title=sign<0?'Previous frame':'Next frame';key.setAttribute('aria-label',key.title);
  key.onclick=()=>{playing=false;lastTime=0;phase=Math.max(0,Math.min(1,phase+sign/Math.max(3,Math.round(30*(durationFor(state)||1)/rate))));render()};
  $('scrub')[sign<0?'before':'after'](key)
 }
 $('play').onclick=()=>{if(phase>=1)phase=0;playing=!playing;lastTime=0;render()};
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
 if(shoots(pose)&&!muzzles[s.weapon]){$('info').textContent='Select a gun under Gear before exporting Fire.';return}
 if(['gunwalk','gunback'].includes(pose)&&!s.weapon)s.weapon='ak47';
 const n=+$('side').value,fps=gif?20:30,cycle=Math.max(3,Math.round((durationFor(s)||1)*fps/rate)),count=cycle*+$('cycles').value;
 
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
