// MMC Map Studio — on-demand WebGL 3D preview. No external dependencies.
const PI=Math.PI,rad=d=>d*PI/180,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>scale(a,1/(Math.hypot(...a)||1));
export function matMul(a,b){const r=new Float32Array(16);for(let c=0;c<4;c++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[c*4+i]+=a[k*4+i]*b[c*4+k];return r}
export function lookAt(eye,target){const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
export function perspective(fov,aspect,n,f){const t=1/Math.tan(fov/2);return new Float32Array([t/aspect,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
export function ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1])}
function canvas2d(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function quad(out,a,b,c,d,n,uv){for(const [p,i] of [[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]])out.push(...p,...n,...uv[i])}
export function contourGeometry(mask,mw,mh,w,h,maxEdges=85000){
 const occupied=(x,y)=>x>=0&&x<mw&&y>=0&&y<mh&&mask[y*mw+x]!==0;
 let edges=0;
 for(let y=0;y<mh;y++)for(let x=0;x<mw;x++)if(occupied(x,y)){edges+=+!occupied(x-1,y)+ +!occupied(x+1,y)+ +!occupied(x,y-1)+ +!occupied(x,y+1);if(edges>maxEdges)return null}
 const out=new Float32Array(edges*6*8);let at=0;
 function p(x,y,z){return [x/mw*w-w/2,h/2-y/mh*h,z]}
 function side(x1,y1,x2,y2,n,u,v){const a=p(x1,y1,-.5),b=p(x2,y2,-.5),c=p(x2,y2,.5),d=p(x1,y1,.5);for(const q of [a,b,c,a,c,d]){out.set(q,at);out.set(n,at+3);out[at+6]=u;out[at+7]=v;at+=8}}
 for(let y=0;y<mh;y++)for(let x=0;x<mw;x++)if(occupied(x,y)){
  const u=(x+.5)/mw,v=(y+.5)/mh;
  if(!occupied(x-1,y))side(x,y,x,y+1,[-1,0,0],u,v);
  if(!occupied(x+1,y))side(x+1,y+1,x+1,y,[1,0,0],u,v);
  if(!occupied(x,y-1))side(x+1,y,x,y,[0,1,0],u,v);
  if(!occupied(x,y+1))side(x,y+1,x+1,y+1,[0,-1,0],u,v);
 }
 return out;
}
// Continuous half-pixel alpha contour, rounded cross-section, shared endpoint normals.
export function roundedContour(mask,mw,mh,w,h,maxSegments=18000){
 const get=(x,y)=>x>=0&&y>=0&&x<mw&&y<mh?mask[y*mw+x]:0;
 const table=[[],[[3,0]],[[0,1]],[[3,1]],[[1,2]],[[3,0],[1,2]],[[0,2]],[[3,2]],[[2,3]],[[0,2]],[[0,1],[2,3]],[[1,2]],[[1,3]],[[0,1]],[[3,0]],[]];
 const seg=[];
 for(let y=-1;y<mh;y++)for(let x=-1;x<mw;x++){
  const code=get(x,y)+2*get(x+1,y)+4*get(x+1,y+1)+8*get(x,y+1);
  if(code===0||code===15)continue;
  const points=[[x+1,y+.5],[x+1.5,y+1],[x+1,y+1.5],[x+.5,y+1]];
  for(const [a,b] of table[code]){seg.push([points[a],points[b]]);if(seg.length>maxSegments)return null}
 }
 const smooth=(x,y)=>{let gx=0,gy=0;for(let k=-1;k<=1;k++){const weight=k===0?2:1;gx+=weight*(get(x-1,y+k)-get(x+1,y+k));gy+=weight*(get(x+k,y+1)-get(x+k,y-1))}return [gx,gy]};
 function normal(p,fallback){const x=Math.floor(p[0]-.5),y=Math.floor(p[1]-.5),fx=p[0]-.5-x,fy=p[1]-.5-y;const a=smooth(x,y),b=smooth(x+1,y),c=smooth(x,y+1),d=smooth(x+1,y+1);const n=[(a[0]*(1-fx)+b[0]*fx)*(1-fy)+(c[0]*(1-fx)+d[0]*fx)*fy,(a[1]*(1-fx)+b[1]*fx)*(1-fy)+(c[1]*(1-fx)+d[1]*fx)*fy,0];return Math.hypot(n[0],n[1])>.05?norm(n):fallback}
 const rings=[[-.5,0,-.72],[-.37,.68,-.32],[0,1,0],[.37,.68,.32],[.5,0,.72]];
 const bevel=Math.min(.16,Math.min(w/mw,h/mh)*1.8),out=new Float32Array(seg.length*(rings.length-1)*6*8);let at=0;
 function vertex(p,n,r){const [z,bulge,tilt]=r,uv=[clamp(p[0]/mw,0,1),clamp(p[1]/mh,0,1)],nn=scale(norm([n[0],n[1],tilt]),2);return [p[0]/mw*w-w/2+n[0]*bevel*bulge,h/2-p[1]/mh*h+n[1]*bevel*bulge,z,...nn,...uv]}
 for(const [a,b] of seg){const f=norm([b[1]-a[1],b[0]-a[0],0]),an=normal(a,f),bn=normal(b,an);
  for(let k=0;k<rings.length-1;k++){const v0=vertex(a,an,rings[k]),v1=vertex(b,bn,rings[k]),v2=vertex(b,bn,rings[k+1]),v3=vertex(a,an,rings[k+1]);for(const v of [v0,v1,v2,v0,v2,v3]){out.set(v,at);at+=8}}
 }
 return out;
}
function makeSides(src,w,h){
 let max=768;
 for(let attempt=0;attempt<5;attempt++){
  const ratio=Math.min(1,max/Math.max(src.width,src.height)),mw=Math.max(1,Math.round(src.width*ratio)),mh=Math.max(1,Math.round(src.height*ratio));
  const c=canvas2d(mw,mh),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=true;g.drawImage(src,0,0,mw,mh);
  const data=g.getImageData(0,0,mw,mh).data,mask=new Uint8Array(mw*mh);for(let i=0;i<mask.length;i++)mask[i]=data[i*4+3]>=32?1:0;
  const result=roundedContour(mask,mw,mh,w,h);c.width=c.height=1;if(result)return result;max=Math.floor(max*.55);
 }
 return new Float32Array();
}
// Blur only opaque, non-outline pixels into a separate side material. Black ink is never stretched through depth.
function makeMaterial(src){
 const factor=Math.min(1,768/Math.max(src.width,src.height)),w=Math.max(1,Math.round(src.width*factor)),h=Math.max(1,Math.round(src.height*factor)),c=canvas2d(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,w,h);
 const im=g.getImageData(0,0,w,h),d=im.data,stride=w+1,integral=new Float32Array((w+1)*(h+1)*4);
 for(let y=1;y<=h;y++){let r=0,b=0,gg=0,a=0;for(let x=1;x<=w;x++){const k=((y-1)*w+x-1)*4,weight=d[k+3]/255*clamp((.299*d[k]+.587*d[k+1]+.114*d[k+2]-22)/65,0,1);r+=d[k]*weight;gg+=d[k+1]*weight;b+=d[k+2]*weight;a+=weight;const j=(y*stride+x)*4,up=j-stride*4;integral[j]=integral[up]+r;integral[j+1]=integral[up+1]+gg;integral[j+2]=integral[up+2]+b;integral[j+3]=integral[up+3]+a}}
 const radius=Math.max(2,Math.min(8,Math.round(Math.max(w,h)/180)));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const x0=Math.max(0,x-radius),x1=Math.min(w,x+radius+1),y0=Math.max(0,y-radius),y1=Math.min(h,y+radius+1),i=(y*w+x)*4,aa=(y0*stride+x0)*4,bb=(y0*stride+x1)*4,cc=(y1*stride+x0)*4,dd=(y1*stride+x1)*4;const sum=k=>integral[dd+k]-integral[bb+k]-integral[cc+k]+integral[aa+k];const weight=sum(3);if(weight>.02){for(let k=0;k<3;k++)d[i+k]=Math.round(sum(k)/weight)}else{if(d[i+3]<40){d[i]=115;d[i+1]=105;d[i+2]=88}else for(let k=0;k<3;k++)d[i+k]=Math.max(42,d[i+k])}d[i+3]=255}
 g.putImageData(im,0,0);return c;
}
function surfaces(w,h,solid){const a=[],uv=[[0,0],[1,0],[1,1],[0,1]];quad(a,[-w/2,h/2,.5],[w/2,h/2,.5],[w/2,-h/2,.5],[-w/2,-h/2,.5],[0,0,1],uv);if(solid)quad(a,[-w/2,h/2,-.5],[w/2,h/2,-.5],[w/2,-h/2,-.5],[-w/2,-h/2,-.5],[0,0,-1],uv);return new Float32Array(a)}
// Low-resolution distance field gives a gentle, rounded volume to the textured caps.
// The original alpha-tested image still defines the exact silhouette, so holes remain open.
export function reliefGeometry(mask,nx,ny,w,h,strength=.22){
 const stride=nx+1,rows=ny+1,count=stride*rows,dist=new Float32Array(count),root2=Math.SQRT2;
 for(let y=0;y<rows;y++)for(let x=0;x<stride;x++){const k=y*stride+x;dist[k]=x===0||y===0||x===nx||y===ny||!mask[k]?0:1e5}
 for(let y=1;y<ny;y++)for(let x=1;x<nx;x++){const k=y*stride+x;dist[k]=Math.min(dist[k],dist[k-1]+1,dist[k-stride]+1,dist[k-stride-1]+root2,dist[k-stride+1]+root2)}
 for(let y=ny-1;y>0;y--)for(let x=nx-1;x>0;x--){const k=y*stride+x;dist[k]=Math.min(dist[k],dist[k+1]+1,dist[k+stride]+1,dist[k+stride+1]+root2,dist[k+stride-1]+root2)}
 const height=new Float32Array(count);const step=Math.min(w/nx,h/ny),reach=Math.max(2,Math.min(10,.5/Math.max(step,.001)));
 for(let k=0;k<count;k++){const t=clamp((dist[k]-1)/reach,0,1);height[k]=.5+strength*t*t*(3-2*t)}
 function cap(sign){const out=new Float32Array(nx*ny*6*8);let at=0;
 function v(x,y){const k=y*stride+x,z=height[k],dx=(height[y*stride+Math.min(nx,x+1)]-height[y*stride+Math.max(0,x-1)])/(2*w/nx),dy=(height[Math.min(ny,y+1)*stride+x]-height[Math.max(0,y-1)*stride+x])/(2*h/ny),n=norm([-dx,dy,sign]);return [x/nx*w-w/2,h/2-y/ny*h,z*sign,...n,x/nx,y/ny]}
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=v(x,y),b=v(x+1,y),c=v(x+1,y+1),d=v(x,y+1);for(const q of [a,b,c,a,c,d]){out.set(q,at);at+=8}}return out}
 return [cap(1),cap(-1)]
}
function roundedCaps(src,w,h,object){
 const max=object?44:144,ratio=max/Math.max(src.width,src.height),nx=Math.max(2,Math.round(src.width*ratio)),ny=Math.max(2,Math.round(src.height*ratio)),c=canvas2d(nx+1,ny+1),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,nx+1,ny+1);
 const data=g.getImageData(0,0,nx+1,ny+1).data,mask=new Uint8Array((nx+1)*(ny+1));for(let k=0;k<mask.length;k++)mask[k]=data[k*4+3]>150?1:0;c.width=c.height=1;return reliefGeometry(mask,nx,ny,w,h,object?.38:.17);
}
function program(gl,vs,fs){function shader(type,code){const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error('Shader: '+log)}return sh}const v=shader(gl.VERTEX_SHADER,vs),f=shader(gl.FRAGMENT_SHADER,fs),p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){const log=gl.getProgramInfoLog(p);gl.deleteProgram(p);throw Error('WebGL program: '+log)}return p}
const VERT=`
attribute vec3 aPos;attribute vec3 aNormal;attribute vec2 aUV;
uniform mat4 uVP;uniform mat4 uLightVP;uniform float uZ;uniform float uDepth;uniform vec2 uOffset;
varying vec2 vUV;varying vec3 vNormal;varying vec4 vLight;varying vec3 vWorld;
void main(){vec4 world=vec4(aPos.xy+uOffset,uZ+aPos.z*uDepth,1.0);vWorld=world.xyz;vUV=aUV;vNormal=aNormal;vLight=uLightVP*world;gl_Position=uVP*world;}
`;
const FRAG=`
precision highp float;
uniform sampler2D uImage;uniform sampler2D uMaterial;uniform sampler2D uShadow;uniform vec3 uSun;
uniform float uLight;uniform float uShadowStrength;uniform float uShadowTexel;uniform float uClassic;
varying vec2 vUV;varying vec3 vNormal;varying vec4 vLight;varying vec3 vWorld;
float shadow(vec3 n){vec3 p=vLight.xyz/vLight.w*0.5+0.5;if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z<0.0||p.z>1.0)return 0.0;float bias=0.002+0.0025*(1.0-max(dot(n,uSun),0.0));float hits=0.0;for(int x=-1;x<=1;x++){for(int y=-1;y<=1;y++){vec2 q=p.xy+vec2(float(x),float(y))*uShadowTexel*1.6;vec2 d=texture2D(uShadow,q).rg;float depth=d.x+d.y/255.0;hits+=step(depth+bias,p.z);}}return hits/9.0;}
void main(){
vec4 c=texture2D(uImage,vUV);vec3 n=normalize(vNormal);bool side=length(vNormal)>1.45;
if(c.a<.12&&!side)discard;
if(side)c=texture2D(uMaterial,vUV);
float diff=max(dot(n,uSun),0.0);
float sky=.5+.5*n.y;
float illumination=mix(1.0,.69+.24*diff+.12*sky,uLight);
float sh=uShadowStrength>0.0?shadow(n)*uShadowStrength:0.0;
vec3 rgb=c.rgb;
if(side){
float grain=sin(vWorld.x*43.0+sin(vWorld.y*17.0)*2.0)*sin(vWorld.y*37.0+vWorld.z*12.0);
float strata=sin(vWorld.z*16.0+sin(vWorld.x*3.0+vWorld.y*2.0)*1.8);
rgb=mix(rgb,rgb*vec3(1.04,.97,.87),.22);
rgb*=.98+.028*grain+.022*strata;
}
rgb*=mix(1.0,illumination*(1.0-sh*.31),1.0-uClassic);
gl_FragColor=vec4(clamp(rgb,0.0,1.0),1.0);}
`;
const SHADOW_VERT=`attribute vec3 aPos;attribute vec3 aNormal;attribute vec2 aUV;uniform mat4 uVP;uniform float uZ;uniform float uDepth;uniform vec2 uOffset;varying vec2 vUV;varying float vSide;void main(){vUV=aUV;vSide=step(1.45,length(aNormal));gl_Position=uVP*vec4(aPos.xy+uOffset,uZ+aPos.z*uDepth,1.0);}`;
const SHADOW_FRAG=`precision highp float;uniform sampler2D uImage;varying vec2 vUV;varying float vSide;void main(){if(texture2D(uImage,vUV).a<.12&&vSide<.5)discard;float z=min(gl_FragCoord.z,.99999);vec2 c=fract(z*vec2(1.,255.));c.x-=c.y/255.;gl_FragColor=vec4(c,0.,1.);}`;
const BG_VERT=`attribute vec2 aQuad;varying vec2 vUV;void main(){gl_Position=vec4(aQuad,0.,1.);vUV=vec2((aQuad.x+1.)*.5,(1.-aQuad.y)*.5);}`;
const BG_FRAG=`precision mediump float;uniform sampler2D uBg;uniform vec2 uCrop;uniform vec2 uShift;uniform float uAtmosphere;varying vec2 vUV;void main(){vec3 color=texture2D(uBg,(vUV-.5)*uCrop+.5+uShift).rgb;float haze=.04+.065*(1.0-vUV.y);color=mix(color,vec3(.79,.86,.88),haze*uAtmosphere);float vignette=dot(vUV-.5,vUV-.5);color*=1.0-.09*vignette*uAtmosphere;gl_FragColor=vec4(color,1.);}`;
function locations(gl,p,attrs,uniforms){return {p,a:Object.fromEntries(attrs.map(k=>[k,gl.getAttribLocation(p,k)])),u:Object.fromEntries(uniforms.map(k=>[k,gl.getUniformLocation(p,k)]))}}
function makeTexture(gl,image,linear=false){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function buffer(gl,data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return {b,count:data.length/8}}
function bindMesh(gl,p,b){gl.bindBuffer(gl.ARRAY_BUFFER,b.b);for(const [k,n,offset] of [['aPos',3,0],['aNormal',3,12],['aUV',2,24]]){const i=p.a[k];if(i>=0){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,offset)}}}
function makeShadow(gl){
 const size=Math.min(1024,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)),tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 const depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {size,tex,depth,fb,ok}
}
function createUI(core){
 const overlay=document.createElement('section');overlay.className='mmc3d';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','3D map viewer');
 overlay.innerHTML=`<style>
.mmc3d{position:fixed;inset:0;z-index:3000;background:#060b10;color:#e9eff8;display:flex;flex-direction:column;font:13px system-ui,sans-serif;box-sizing:border-box;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.mmc3d *{box-sizing:border-box}.mmc3d button,.mmc3d select{font:inherit;color:#e9eff8;background:#1b2633;border:1px solid #3b4b5d;border-radius:6px;padding:6px 10px;cursor:pointer;white-space:nowrap}.mmc3d button.active{border-color:#75e0b2;color:#75e0b2;background:#17342b}.mmc3d button:disabled{opacity:.5}.mmc3d header{position:relative;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#101820;border:0;border-bottom:1px solid #263747;padding:7px 10px;flex:0 0 auto}.mmc3d .title3d{font-size:14px;font-weight:700;margin-right:auto;white-space:nowrap}.mmc3d .modes3d{display:flex;gap:3px}.mmc3d .view3d{position:relative;flex:1;min-height:0;overflow:hidden}.mmc3d canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab;outline:none}.mmc3d canvas:active{cursor:grabbing}.mmc3d .hint3d{position:absolute;top:8px;left:8px;padding:5px 8px;background:#101820b9;color:#d6e1ed;border-radius:6px;pointer-events:none;font-size:11px}.mmc3d .settings3d{position:absolute;right:10px;top:10px;bottom:10px;width:min(300px,43%);background:#101822ed;border:1px solid #364657;border-radius:10px;padding:10px;overflow:auto;display:grid;align-content:start;gap:7px}.mmc3d label{display:flex;align-items:center;justify-content:space-between;gap:7px;color:#dbe6f0;font-size:12px}.mmc3d .range3d{display:grid;grid-template-columns:1fr auto;gap:2px}.mmc3d input[type=range]{grid-column:1/-1;width:100%;accent-color:#75e0b2;margin:2px 0;touch-action:pan-x}.mmc3d input[type=checkbox]{accent-color:#75e0b2;min-width:17px;min-height:17px}.mmc3d .section3d{font-weight:700;color:#95abc1;font-size:11px;border-top:1px solid #304052;padding-top:7px}.mmc3d [hidden]{display:none!important}.mmc3d .load3d{position:absolute;inset:0;display:grid;place-items:center;background:#060b10cc;z-index:3;font-size:15px}.mmc3d .zoom3d{position:absolute;left:8px;bottom:8px;display:flex;gap:5px}.mmc3d .zoom3d button{min-width:36px;font-size:17px;line-height:25px}.mmc3d .notice3d{font-size:11px;color:#a6b6c6;line-height:1.4}
@media(max-width:660px),(max-height:440px){.mmc3d header{padding:4px 6px;gap:4px}.mmc3d header button{font-size:11px;padding:6px 7px}.mmc3d .title3d{font-size:12px}.mmc3d .settings3d{width:min(255px,52%);top:6px;right:6px;bottom:6px;padding:8px;gap:4px}.mmc3d .hint3d{font-size:10px}}
</style><header><span class="title3d">3D Map Viewer</span><div class="modes3d" role="group" aria-label="View mode"><button data-mode="classic">Classic</button><button data-mode="terrain" class="active">3D Terrain</button><button data-mode="exploded">Exploded</button></div><button data-el="settingsBtn">Camera &amp; lighting</button><button data-el="save">PNG</button><button data-el="close" aria-label="Close preview">✕</button></header><div class="view3d"><canvas aria-label="Interactive 3D map, drag to orbit" tabindex="0"></canvas><div class="hint3d" data-el="hint">Drag to orbit · pinch to zoom · two fingers to pan</div><div class="zoom3d"><button data-el="minus" aria-label="Zoom out">−</button><button data-el="plus" aria-label="Zoom in">+</button><button data-el="reset" aria-label="Reset camera">↺</button></div><aside class="settings3d" data-el="settings" hidden>
<div class="section3d">Camera</div><label>Projection<select data-el="projection"><option value="perspective">Perspective</option><option value="orthographic">Orthographic</option></select></label>
<label class="range3d">Rotation <span data-output="yaw"></span><input data-el="yaw" type="range" min="-180" max="180" step="1"></label><label class="range3d">Elevation <span data-output="pitch"></span><input data-el="pitch" type="range" min="-85" max="85" step="1"></label>
<div class="section3d">Terrain &amp; layers</div><label class="range3d">Thickness <span data-output="thickness"></span><input data-el="thickness" type="range" min="0.1" max="8" step="0.1"></label><label class="range3d">Layer separation <span data-output="separation"></span><input data-el="separation" type="range" min="0" max="12" step="0.1"></label><label>Foreground terrain<input data-el="fg" type="checkbox" checked></label><label>Background terrain<input data-el="bg" type="checkbox" checked></label><label>3D objects &amp; flags<input data-el="sprites" type="checkbox" checked></label><label>Game background<input data-el="gamebg" type="checkbox" checked></label>
<div class="section3d">Lighting</div><label class="range3d">Light angle <span data-output="sun"></span><input data-el="sun" type="range" min="-180" max="180" step="1"></label><label class="range3d">Lighting <span data-output="light"></span><input data-el="light" type="range" min="0" max="100" step="1"></label><label class="range3d">Shadow strength <span data-output="shadow"></span><input data-el="shadow" type="range" min="0" max="100" step="1"></label><div class="notice3d" data-el="note">Rounded terrain, surface relief and volumetric objects are generated from the original artwork. No map data is changed.</div></aside><div class="load3d" data-el="loading">Building terrain…</div></div>`;
 document.body.append(overlay);const el=id=>overlay.querySelector('[data-el="'+id+'"]');return {overlay,el,canvas:overlay.querySelector('canvas')};
}
const nextFrame=()=>new Promise(r=>requestAnimationFrame(r));
export async function openPreview3D(core){
 const {state,layers,tileSrc,objectKind,loadExportImage,mapBackgroundFile,toast,download,askExportFilename,prefs}=core;
 if(!state.atlas){toast('Wait for the tileset to load');return}
 const {overlay,el,canvas}=createUI(core);if(prefs.fullscreenAlign)overlay.style.paddingLeft=overlay.style.paddingRight='0px';
 let closed=false,frame=0,observer=null,gl=null,dispose=()=>{},stateReady=false;const listeners=[];
 function listen(target,type,fn,opts){target.addEventListener(type,fn,opts);listeners.push(()=>target.removeEventListener(type,fn,opts))}
 function close(){if(closed)return;closed=true;if(frame)cancelAnimationFrame(frame);observer?.disconnect();listeners.forEach(fn=>fn());dispose();overlay.remove()}
 el('close').onclick=close;listen(document,'keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}},true);
 try{
  gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(!gl)throw Error('WebGL is unavailable on this device');
  const meshes=[],textures=[],buffers=[],programs=[];let bgTexture=null,bgSize=[1,1],shadow=null;
  dispose=()=>{for(const t of textures)gl.deleteTexture(t);for(const b of buffers)gl.deleteBuffer(b);for(const p of programs)gl.deleteProgram(p);if(shadow){gl.deleteTexture(shadow.tex);gl.deleteRenderbuffer(shadow.depth);gl.deleteFramebuffer(shadow.fb)}};
  const shader=(vs,fs,attrs,uniforms)=>{const p=program(gl,vs,fs);programs.push(p);return locations(gl,p,attrs,uniforms)};
  const main=shader(VERT,FRAG,['aPos','aNormal','aUV'],['uVP','uLightVP','uZ','uDepth','uImage','uShadow','uSun','uLight','uShadowStrength','uShadowTexel','uClassic','uMaterial','uOffset']);
  const shadowP=shader(SHADOW_VERT,SHADOW_FRAG,['aPos','aNormal','aUV'],['uVP','uZ','uDepth','uImage','uOffset']);
  const bgP=shader(BG_VERT,BG_FRAG,['aQuad'],['uBg','uCrop','uShift','uAtmosphere']);shadow=makeShadow(gl);
  const quadBuf=gl.createBuffer();buffers.push(quadBuf);gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const w=state.w,h=state.h,TILE=64,radius=Math.max(2,Math.hypot(w,h)/2),limit=Math.min(matchMedia("(pointer:coarse)").matches?2048:3072,gl.getParameter(gl.MAX_TEXTURE_SIZE)),px=Math.max(1,Math.min(64,Math.floor(limit/Math.max(w,h)))),tw=w*px,th=h*px;
  const opt={mode:'terrain',projection:'perspective',yaw:32,pitch:12,thickness:1.35,separation:.45,sun:-35,light:75,shadow:35,fg:true,bg:true,sprites:true,gamebg:true,...(prefs.preview3dSettings||{})};
  for(const k of ['yaw','pitch','thickness','separation','sun','light','shadow'])if(!Number.isFinite(+opt[k]))opt[k]={yaw:32,pitch:12,thickness:1.35,separation:.45,sun:-35,light:75,shadow:35}[k];
  if(!['classic','terrain','exploded'].includes(opt.mode))opt.mode='terrain';if(!['perspective','orthographic'].includes(opt.projection))opt.projection='perspective';
  let zoom=1,target=[0,0,0],shadowDirty=true;
  function persist(){prefs.preview3dSettings={...opt};try{localStorage.setItem('mmcMobilePrefs',JSON.stringify(prefs))}catch{}}
  function createMesh(c,solid,mw=w,mh=h){
   const tex=makeTexture(gl,c,true);textures.push(tex);const rounded=solid?roundedCaps(c,mw,mh,mw!==w||mh!==h):null;
   const front=buffer(gl,rounded?rounded[0]:surfaces(mw,mh,false));buffers.push(front.b);
   let back=null,side=null,material=tex;
   if(solid){back=buffer(gl,rounded[1]);buffers.push(back.b);const sides=makeSides(c,mw,mh);if(sides.length){side=buffer(gl,sides);buffers.push(side.b);const mc=makeMaterial(c);material=makeTexture(gl,mc,true);textures.push(material);mc.width=mc.height=1}}
   return {tex,front,back,side,material};
  }
  function addMesh(c,key,solid){if(closed)return;meshes.push({key,...createMesh(c,solid),offset:[0,0],depthScale:1,order:0});c.width=c.height=1}
  async function build(){await nextFrame();for(const key of ['tilebg','tile']){if(closed)return;const a=layers[key];if(!a.some(v=>v>0))continue;const c=canvas2d(tw,th),ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;for(let i=0;i<a.length;i++){const gid=a[i];if(!gid||gid<1||gid>state.atlasCount)continue;const t=tileSrc(gid);ctx.drawImage(state.atlas,t.x,t.y,t.w,t.h,(i%w)*px,Math.floor(i/w)*px,px,px)}addMesh(c,key,true);await nextFrame()}
   if(closed)return;
   const all=state.objects.filter(o=>['spritebg','spritemg','spritefg','flagOrange','flagBlue','flagHelper'].includes(objectKind(o))),ordered=[...all].sort((a,b)=>Number(objectKind(b)==='flagHelper')-Number(objectKind(a)==='flagHelper'));
   const name=o=>objectKind(o)==='flagHelper'?(o.name==='fp_1'?'flagBlue':'flagOrange'):(o.properties?.sprite||'');const cache=new Map();
   await Promise.all([...new Set(ordered.map(name).filter(Boolean))].map(n=>loadExportImage('./'+n+'.png').then(img=>cache.set(n,img)).catch(()=>{})));
   if(closed)return;
   const spriteMeshes=new Map();
   // Independent volumes for normal maps; merge very dense object layers to bound draw calls.
   for(const key of ['spritebg','spritemg','front']){
    const os=ordered.filter(o=>{const k=objectKind(o);return key==='front'?['spritefg','flagOrange','flagBlue','flagHelper'].includes(k):k===key});if(!os.length)continue;
    if(ordered.length>180){const c=canvas2d(tw,th),ctx=c.getContext('2d');let count=0;for(const o of os){const img=cache.get(name(o));if(!img)continue;const k=objectKind(o),ratio=k==='flagHelper'?.5:1,z=px/TILE,iw=img.naturalWidth*ratio,ih=img.naturalHeight*ratio,x=o.px??o.x*TILE,y=o.py??o.y*TILE;ctx.drawImage(img,(x-iw/2)*z,(y+img.naturalHeight/2-ih-(k==='flagHelper'?5:0))*z,iw*z,ih*z);count++}if(count)addMesh(c,key,true);else c.width=c.height=1;continue}
    let order=0;
    for(const o of os){
     if(closed)return;const n=name(o),img=cache.get(n);if(!img)continue;const k=objectKind(o),ratio=k==='flagHelper'?.5:1,iw=img.naturalWidth*ratio,ih=img.naturalHeight*ratio,cacheKey=n+':'+ratio;
     let mesh=spriteMeshes.get(cacheKey);if(!mesh){const size=Math.min(1,512/Math.max(img.naturalWidth,img.naturalHeight)),c=canvas2d(Math.max(1,Math.round(img.naturalWidth*size)),Math.max(1,Math.round(img.naturalHeight*size)));c.getContext('2d').drawImage(img,0,0,c.width,c.height);mesh=createMesh(c,true,iw/TILE,ih/TILE);spriteMeshes.set(cacheKey,mesh);c.width=c.height=1}
     const x=o.px??o.x*TILE,y=o.py??o.y*TILE,cy=y+img.naturalHeight/2-ih/2-(k==='flagHelper'?5:0);
     const depthScale=k==='flagHelper'?.06:/flagStation|obelisk/i.test(n)?.42:/tree|bush/i.test(n)?.6:.28;
     meshes.push({key,...mesh,offset:[x/TILE-w/2,h/2-cy/TILE],depthScale,order:order++,helper:k==='flagHelper'});
    }
    await nextFrame();
   }
   try{const img=await loadExportImage(mapBackgroundFile());if(!closed){let src=img;const ratio=Math.min(1,limit/Math.max(img.naturalWidth,img.naturalHeight));if(ratio<1){src=canvas2d(Math.round(img.naturalWidth*ratio),Math.round(img.naturalHeight*ratio));src.getContext('2d').drawImage(img,0,0,src.width,src.height)}bgTexture=makeTexture(gl,src,true);textures.push(bgTexture);bgSize=[src.width,src.height];if(src!==img)src.width=src.height=1}}catch{if(!closed)el('note').textContent+=' Game background could not be loaded.'}
  }
  function layout(){const d=clamp(+opt.thickness,.1,8),gap=clamp(+opt.separation,0,12),eps=Math.max(.006,radius*.00005);if(opt.mode==='classic')return {spritebg:[0,0],tilebg:[eps,0],spritemg:[2*eps,0],tile:[3*eps,0],front:[4*eps,0]};if(opt.mode==='exploded'){const z=gap+.65;return {spritebg:[-2*z,.25],tilebg:[-z,Math.min(d,.18)],spritemg:[0,.25],tile:[z,Math.min(d,.18)],front:[2*z,.25]}}const bd=d*.55,fd=d,fgZ=bd/2+fd/2+gap;return {spritebg:[-bd/2-eps,d],tilebg:[0,bd],spritemg:[bd/2+eps,d],tile:[fgZ,fd],front:[fgZ+fd/2+eps,d]}}
  function shown(m){return m.key==='tile'?opt.fg:m.key==='tilebg'?opt.bg:opt.sprites}
  function camera(aspect){const yaw=opt.mode==='classic'?0:rad(+opt.yaw),pitch=opt.mode==='classic'?0:rad(clamp(+opt.pitch,-85,85)),dir=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];const base=Math.max(h/2,w/(2*aspect))*1.13,half=base/zoom,dist=Math.max(1.0,half/Math.tan(rad(45)/2));const eye=add(target,scale(dir,dist)),view=lookAt(eye,target),far=dist+radius*5+50,ort=opt.mode==='classic'||opt.projection==='orthographic';return {vp:matMul(ort?ortho(-half*aspect,half*aspect,-half,half,.01,far):perspective(rad(45),aspect,Math.max(.01,dist*.0005),far),view),dir,half,right:norm(cross([0,1,0],dir)),up:norm(cross(dir,norm(cross([0,1,0],dir))))}}
  function drawMeshes(p,vp,layoutMap,depthPass=false){
   gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,vp);gl.uniform1i(p.u.uImage,0);
   for(const key of ['spritebg','tilebg','spritemg','tile','front'])for(const m of meshes){
    if(m.key!==key||!shown(m))continue;let [z,d]=layoutMap[key];const sprite=key!=='tile'&&key!=='tilebg';
    if(sprite){d*=m.depthScale===1?.35:m.depthScale;z+=(opt.mode==='classic'?0:(m.helper?-d*.5:d*.5))+m.order*.0002}
    gl.uniform2fv(p.u.uOffset,m.offset);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.tex);
    if(!depthPass){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,m.material);gl.uniform1i(p.u.uMaterial,2)}
    gl.uniform1f(p.u.uZ,z);gl.uniform1f(p.u.uDepth,d);
    for(const part of (d>0?[m.back,m.side,m.front]:[m.front])){if(!part)continue;bindMesh(gl,p,part);gl.drawArrays(gl.TRIANGLES,0,part.count)}
   }
  }
  function render(){
   frame=0;if(closed||!stateReady)return;const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(4200000/Math.max(1,r.width*r.height))),cw=Math.max(1,Math.round(r.width*dpr)),ch=Math.max(1,Math.round(r.height*dpr));if(canvas.width!==cw)canvas.width=cw;if(canvas.height!==ch)canvas.height=ch;
   const aspect=cw/ch,cam=camera(aspect),layoutMap=layout(),az=rad(+opt.sun),sun=norm([Math.sin(az)*.68,.62,Math.cos(az)*.68]),extent=radius+35,lightVP=matMul(ortho(-extent,extent,-extent,extent,.01,extent*6),lookAt(scale(sun,extent*2.5),[0,0,0])),useShadow=shadow.ok&&opt.mode!=='classic'&&+opt.shadow>0;
   if(useShadow&&shadowDirty){gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.fb);gl.viewport(0,0,shadow.size,shadow.size);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);drawMeshes(shadowP,lightVP,layoutMap,true);shadowDirty=false}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cw,ch);gl.clearColor(.027,.045,.063,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   if(opt.gamebg&&bgTexture){gl.disable(gl.DEPTH_TEST);gl.useProgram(bgP.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bgTexture);gl.uniform1i(bgP.u.uBg,0);const ba=bgSize[0]/bgSize[1],crop=aspect>ba?[1,ba/aspect]:[aspect/ba,1];gl.uniform2fv(bgP.u.uCrop,crop);const atmosphere=opt.mode==="classic"?0:1;gl.uniform1f(bgP.u.uAtmosphere,atmosphere);gl.uniform2fv(bgP.u.uShift,[cam.dir[0]*(1-crop[0])*.17*atmosphere,cam.dir[1]*(1-crop[1])*.17*atmosphere]);gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.enableVertexAttribArray(bgP.a.aQuad);gl.vertexAttribPointer(bgP.a.aQuad,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.useProgram(main.p);gl.uniformMatrix4fv(main.u.uLightVP,false,lightVP);gl.uniform3fv(main.u.uSun,sun);gl.uniform1f(main.u.uLight,clamp(+opt.light,0,100)/100);gl.uniform1f(main.u.uShadowStrength,useShadow?clamp(+opt.shadow,0,100)/100:0);gl.uniform1f(main.u.uShadowTexel,1/shadow.size);gl.uniform1f(main.u.uClassic,opt.mode==='classic'?1:0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shadow.tex);gl.uniform1i(main.u.uShadow,1);drawMeshes(main,cam.vp,layoutMap);
  }
  function queue(shadows=false){if(shadows)shadowDirty=true;if(!closed&&stateReady&&!frame)frame=requestAnimationFrame(render)}
  function sync(){for(const k of ['yaw','pitch','thickness','separation','sun','light','shadow']){el(k).value=opt[k];overlay.querySelector('[data-output="'+k+'"]').textContent=Number(opt[k]).toFixed(['thickness','separation'].includes(k)?1:0)+(['yaw','pitch','sun'].includes(k)?'°':['light','shadow'].includes(k)?'%':' tiles')}for(const k of ['fg','bg','sprites','gamebg'])el(k).checked=!!opt[k];el('projection').value=opt.projection;overlay.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===opt.mode));el('hint').textContent=opt.mode==='classic'?'Drag to pan · pinch to zoom':'Drag to orbit · pinch to zoom · two fingers to pan';for(const k of ['yaw','pitch','projection','thickness','separation','sun','light','shadow'])el(k).disabled=opt.mode==='classic'||(k==='shadow'&&!shadow.ok)}
  function reset(){zoom=1;target=[0,0,0];opt.yaw=32;opt.pitch=12;sync();persist();queue()}
  function changeZoom(f){zoom=clamp(zoom*f,.12,12);queue()}
  function wrap(a){return ((a+180)%360+360)%360-180}
  function pan(dx,dy){const r=canvas.getBoundingClientRect(),cam=camera(r.width/Math.max(1,r.height)),k=2*cam.half/Math.max(1,r.height);target=add(target,add(scale(cam.right,-dx*k),scale(cam.up,dy*k)));queue()}
  overlay.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{opt.mode=b.dataset.mode;zoom=1;target=[0,0,0];sync();persist();queue(true)});
  for(const k of ['yaw','pitch','thickness','separation','sun','light','shadow'])listen(el(k),'input',()=>{opt[k]=+el(k).value;sync();persist();queue(['thickness','separation','sun'].includes(k))});
  for(const k of ['fg','bg','sprites','gamebg'])listen(el(k),'change',()=>{opt[k]=el(k).checked;persist();queue(k!=='gamebg')});
  el('projection').onchange=()=>{opt.projection=el('projection').value;persist();queue()};el('settingsBtn').onclick=()=>{el('settings').hidden=!el('settings').hidden;el('settingsBtn').classList.toggle('active',!el('settings').hidden)};
  el('plus').onclick=()=>changeZoom(1.25);el('minus').onclick=()=>changeZoom(.8);el('reset').onclick=reset;
  const points=new Map();let last=null;
  function gesture(){const a=[...points.values()];if(a.length>=2){const [x,y]=a;return {x:(x.x+y.x)/2,y:(x.y+y.y)/2,d:Math.max(1,Math.hypot(x.x-y.x,x.y-y.y)),n:2}}return a.length?{...a[0],d:0,n:1}:null}
  listen(canvas,'pointerdown',e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button===1||e.button===2||e.shiftKey});last=gesture()});
  listen(canvas,'pointermove',e=>{if(!points.has(e.pointerId))return;const old=points.get(e.pointerId);points.set(e.pointerId,{...old,x:e.clientX,y:e.clientY});const g=gesture();if(last&&g&&g.n===last.n){const dx=g.x-last.x,dy=g.y-last.y;if(g.n===2){changeZoom(g.d/last.d);pan(dx,dy)}else if(opt.mode==='classic'||old.pan||e.shiftKey)pan(dx,dy);else{opt.yaw=wrap(opt.yaw-dx*.45);opt.pitch=clamp(opt.pitch+dy*.45,-85,85);sync();queue()}}last=g});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,e=>{points.delete(e.pointerId);last=gesture();persist()});
  listen(canvas,'contextmenu',e=>e.preventDefault());listen(canvas,'wheel',e=>{e.preventDefault();changeZoom(Math.exp(-e.deltaY*.002))},{passive:false});
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();if(!closed){toast('3D graphics context lost. Reopen the viewer.');close()}});
  el('save').onclick=async()=>{if(!stateReady)return;render();canvas.toBlob(async blob=>{if(!blob){toast('Screenshot failed');return}const filename=((state.projectName||'map')+'-3D').replace(/[^a-z0-9_-]/gi,'_')+'.png';download(filename,blob);toast('3D screenshot exported')},'image/png')};
  observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>queue()):null;observer?.observe(canvas);listen(window,'resize',()=>queue());
  sync();await build();if(closed)return;stateReady=true;el('loading').hidden=true;queue(true);
 }catch(e){console.error('3D preview initialization failed',e);close();toast('3D viewer: '+e.message);throw e}
}

// Compatibility fallback, loaded only with the viewer.
export function openFallbackPreview(core){
  const {$,state,layers,tileSrc,objectKind,loadExportImage,toast,prefs:mobilePrefs}=core;
  if(!state.atlas){toast('Wait for the tileset to load');return}
  const root=$('modalRoot'),box=document.createElement('div');box.className='modalback';
  box.innerHTML='<div class="modal preview-modal" role="dialog" aria-modal="true"><h2>2.5D map preview</h2><canvas id="layerPreviewCanvas" aria-label="Interactive perspective preview"></canvas><div class="preview-camera"><label>Camera rotation <span id="previewYawLabel"></span><input id="previewYaw" type="range" min="-180" max="180" step="1"></label><label>Camera tilt <span id="previewTiltLabel"></span><input id="previewTilt" type="range" min="15" max="90" step="1"></label><label>Layer separation <span id="previewDepthLabel"></span><input id="previewDepth" type="range" min="0" max="100" step="1"></label></div><p class="small">Drag to rotate or tilt. Read-only preview; map data is unchanged.</p><div class="modalfoot"><button id="previewReset">Reset camera</button><button id="previewClose" class="primary">Close</button></div></div>';root.append(box);
  const canvas=$('layerPreviewCanvas'),g=canvas.getContext('2d'),yaw=$('previewYaw'),tilt=$('previewTilt'),depth=$('previewDepth');
  // Limit offscreen texture memory even for 500 × 500 maps.
  const px=Math.max(1,Math.min(32,Math.floor(1600/Math.max(state.w,state.h)))),tw=state.w*px,th=state.h*px;
  const sourceLayers=['spritebg','tilebg','spritemg','tile','front'];const textures=sourceLayers.map(()=>{const c=document.createElement('canvas');c.width=tw;c.height=th;return c});
  function buildTiles(k,i){const ctx=textures[i].getContext('2d');ctx.imageSmoothingEnabled=false;const a=layers[k];for(let j=0;j<a.length;j++){const gid=a[j];if(!gid||gid<1||gid>state.atlasCount)continue;const t=tileSrc(gid);ctx.drawImage(state.atlas,t.x,t.y,t.w,t.h,(j%state.w)*px,Math.floor(j/state.w)*px,px,px)}}
  buildTiles('tilebg',1);buildTiles('tile',3);
  let closed=false,pending=0;
  const cache=new Map(),spriteObjects=state.objects.filter(o=>['spritebg','spritemg','spritefg','flagOrange','flagBlue','flagHelper'].includes(objectKind(o)));
  function spriteName(o){return objectKind(o)==='flagHelper'?(o.name==='fp_1'?'flagBlue':'flagOrange'):(o.properties?.sprite||'')}
  const jobs=[...new Set(spriteObjects.map(spriteName).filter(Boolean))].map(name=>loadExportImage('./'+name+'.png').then(img=>cache.set(name,img)).catch(()=>{}));
  Promise.all(jobs).then(()=>{if(closed)return;for(const o of [...spriteObjects].sort((a,b)=>Number(objectKind(b)==='flagHelper')-Number(objectKind(a)==='flagHelper'))){const img=cache.get(spriteName(o));if(!img)continue;const kind=objectKind(o),ctx=textures[kind==='spritebg'?0:kind==='spritemg'?2:4].getContext('2d'),z=px/TILE,scale=kind==='flagHelper'?.5:1,w=img.naturalWidth*scale,h=img.naturalHeight*scale,x=(o.px??o.x*TILE),y=(o.py??o.y*TILE);ctx.imageSmoothingEnabled=false;ctx.drawImage(img,(x-w/2)*z,(y+img.naturalHeight/2-h-(kind==='flagHelper'?5:0))*z,w*z,h*z)}queue()});
  function render(){
    pending=0;if(closed)return;const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
    g.setTransform(1,0,0,1,0,0);g.fillStyle='#101820';g.fillRect(0,0,w,h);
    const angle=Number(yaw.value)*Math.PI/180,pitch=Math.sin(Number(tilt.value)*Math.PI/180),cs=Math.cos(angle),sn=Math.sin(angle),diagX=Math.abs(cs)*tw+Math.abs(sn)*th,diagY=(Math.abs(sn)*tw+Math.abs(cs)*th)*pitch;
    const separation=Number(depth.value)/100*Math.min(h*.54,w*.28),scale=Math.min(w*.9/Math.max(diagX,1),(h*.88-separation)/Math.max(diagY,1)),step=separation/(textures.length-1);
    for(let i=0;i<textures.length;i++){
      const layer=textures[i],z=(2-i)*step;g.save();g.translate(w/2,h/2+z);g.transform(scale*cs,scale*pitch*sn,-scale*sn,scale*pitch*cs,0,0);g.translate(-tw/2,-th/2);
      if(i===0){g.fillStyle='rgba(92,127,153,.13)';g.fillRect(0,0,tw,th)}
      g.imageSmoothingEnabled=true;g.drawImage(layer,0,0);if(i===0||i===textures.length-1){g.strokeStyle=i?'#a7d4b2':'#5d7892';g.lineWidth=Math.max(1,1/Math.max(scale,.001));g.strokeRect(0,0,tw,th)}g.restore();
    }
  }
  function queue(){if(!closed&&!pending)pending=requestAnimationFrame(render)}
  function camera(save=true){mobilePrefs.cameraYaw=+yaw.value;mobilePrefs.cameraTilt=+tilt.value;mobilePrefs.cameraDepth=+depth.value;$('previewYawLabel').textContent=yaw.value+'°';$('previewTiltLabel').textContent=tilt.value+'°';$('previewDepthLabel').textContent=depth.value+'%';if(save)try{localStorage.setItem('mmcMobilePrefs',JSON.stringify(mobilePrefs))}catch{}queue()}
  yaw.value=mobilePrefs.cameraYaw;tilt.value=mobilePrefs.cameraTilt;depth.value=mobilePrefs.cameraDepth;
  [yaw,tilt,depth].forEach(a=>a.addEventListener('input',()=>camera()));
  $('previewReset').onclick=()=>{yaw.value=0;tilt.value=50;depth.value=32;camera()};
  let drag=null;canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw:+yaw.value,tilt:+tilt.value};canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw.value=clamp(drag.yaw+(e.clientX-drag.x)*.7,-180,180);tilt.value=clamp(drag.tilt-(e.clientY-drag.y)*.5,15,90);camera(false)});
  for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,()=>{drag=null;camera()});
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(queue):null;observer?.observe(canvas);
  function close(){closed=true;observer?.disconnect();if(pending)cancelAnimationFrame(pending);box.remove()}
  $('previewClose').onclick=close;box.onclick=e=>{if(e.target===box)close()};camera(false);
}
