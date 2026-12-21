"""Build-only adapter. Never edits the original website."""
from pathlib import Path
import shutil, sys

src, dst, res = map(Path, sys.argv[1:])
required = ['index.html', 'preview3d.js', 'head13.png', 'icon-192.png', 'icon-512.png', 'fantom.png']
required += [f'{prefix}{theme}.png' for prefix in ('tile64','bg') for theme in ('Jungle','Desert','Snow','Moon')]
required += [f'{n}.png' for n in 'bushPalm palmTree flagStationOrange flagStationBlue obelisk fanTree everTree bushLeaf bushFan flagBlue flagOrange'.split()]
missing = [n for n in required if not (src/n).is_file()]
if missing: raise SystemExit('Missing offline assets: '+', '.join(missing))
if dst.exists(): shutil.rmtree(dst)
dst.mkdir(parents=True)
for name in required:
    shutil.copyfile(src/name, dst/name)
drawable = res/'drawable-nodpi'
drawable.mkdir(parents=True, exist_ok=True)
shutil.copyfile(src/'icon-192.png', drawable/'studio_icon.png')

html = (src/'index.html').read_text()
def replace(old,new):
    global html
    if html.count(old)!=1: raise SystemExit('Website adapter needs review: '+old[:90])
    html=html.replace(old,new,1)

replace('<link rel="manifest" href="./manifest.json">','')
replace('<script>window.studioInstalled=()=>navigator.standalone===true||matchMedia(\'(display-mode: standalone)\').matches||matchMedia(\'(display-mode: minimal-ui)\').matches||(matchMedia(\'(display-mode: fullscreen)\').matches&&!document.fullscreenElement&&!document.webkitFullscreenElement);</script>',
        '<script>window.studioInstalled=()=>true;window.studioOfflineReady=true;</script>')
replace("if(!('serviceWorker' in navigator))return;", "if(window.MMCNative||!('serviceWorker' in navigator))return;")
replace('function download(name,blob){const a=document.createElement(\'a\');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}',r'''const androidExports=new Map();
window.__mmcExportResult=(id,ok)=>{const done=androidExports.get(id);if(done){androidExports.delete(id);done(ok)}};
async function download(name,blob){
 let id='';
 try {
  id=MMCNative.beginExport(name,blob.type||'application/octet-stream');
  if(!id)throw Error('Finish the previous export first');
  for(let i=0;i<blob.size;i+=196608){
   const bytes=new Uint8Array(await blob.slice(i,i+196608).arrayBuffer());
   let s='';for(let j=0;j<bytes.length;j+=16384)s+=String.fromCharCode(...bytes.subarray(j,j+16384));
   if(!MMCNative.appendExport(id,btoa(s)))throw Error('Unable to write export');
  }
  const done=new Promise(resolve=>androidExports.set(id,resolve));
  if(!MMCNative.finishExport(id)){androidExports.delete(id);throw Error('Unable to open save dialog')}
  return await done;
 }catch(e){if(id){androidExports.delete(id);MMCNative.abortExport(id)}toast(e.message||'Export failed');return false}
}''')
replace("c.toBlob(blob=>{if(!blob){toast(ext.toUpperCase()+' export failed');return}download(filename,blob);toast(", "c.toBlob(async blob=>{if(!blob){toast(ext.toUpperCase()+' export failed');return}if(!await download(filename,blob))return;toast(")
replace("if(!filename)return;download(filename,blob);autoSaveExportedMap(filename);", "if(!filename)return;if(!await download(filename,blob))return;autoSaveExportedMap(filename);")
preview=(dst/'preview3d.js').read_text()
old="download(filename,blob);toast('3D screenshot exported')"
if preview.count(old)!=1: raise SystemExit('3D screenshot adapter needs review')
(dst/'preview3d.js').write_text(preview.replace(old,"if(await download(filename,blob))toast('3D screenshot exported')"))
# Avoid saving a huge session draft when there is no navigation.
start=html.index("box.querySelector('[data-continue]').onclick=()=>{try{const history=")
end=html.index('\nfunction showPremium(',start)
html=html[:start]+r'''box.querySelector('[data-continue]').onclick=()=>{box.remove();startAndroidPremiumLogin()}}
let androidLoginBusy=false;
async function startAndroidPremiumLogin(){
 if(androidLoginBusy){toast('Sign-in already in progress');return}
 androidLoginBusy=true;
 try {
  const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const verifier=b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge=b64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  if(!MMCNative.openPremiumLogin(challenge))throw Error('Could not open browser');
  toast('Complete Google sign-in in your browser, then return here');
  const deadline=Date.now()+10*60*1000;
  while(Date.now()<deadline){
   await new Promise(resolve=>setTimeout(resolve,2200));
   if(document.hidden)continue;
   let r;try{r=await fetch(PREMIUM_API+'app_exchange',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({verifier}),credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(6000)})}catch{continue}
   if(r.status===202)continue;
   if(!r.ok)throw Error('Sign-in unavailable. Check the APK Premium backend.');
   await activatePremium();return;
  }
  throw Error('Sign-in expired. Please try again.');
 }catch(e){toast(e.message||'Sign-in failed')}finally{androidLoginBusy=false}
}
'''+html[end:]
# Restrict network and subframes. Allow local image uploads and module loading.
replace('<head>', '''<head><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">''')
(dst/'index.html').write_text(html)
print(f'Packaged {len(required)} offline assets; Premium module and allowlist excluded.')
