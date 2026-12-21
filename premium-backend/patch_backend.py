"""Run against current Cloudflare function. Does not deploy or require secrets."""
from pathlib import Path
import sys
src=Path(sys.argv[1])
dest=Path(sys.argv[2])
s=src.read_text()
def rep(old,new):
    global s
    if s.count(old)!=1: raise SystemExit('Backend changed; inspect before applying patch: '+old[:80])
    s=s.replace(old,new,1)
rep("  if(path==='login'&&request.method==='GET'){", """  if((path==='login'||path==='app_login')&&request.method==='GET'){
   const appChallenge=path==='app_login'?url.searchParams.get('challenge'):'';
   if(path==='app_login'&&!/^[A-Za-z0-9_-]{43}$/.test(appChallenge||''))return json({error:'Invalid app challenge'},400);""")
rep("cookie('mmc_oauth_verifier',verifier,600)]);", "cookie('mmc_oauth_verifier',verifier,600),cookie('mmc_app_challenge',appChallenge||'',appChallenge?600:0)]);")
rep("const clearOauth=[cookie('mmc_oauth_state','',0),cookie('mmc_oauth_verifier','',0)];", "const clearOauth=[cookie('mmc_oauth_state','',0),cookie('mmc_oauth_verifier','',0),cookie('mmc_app_challenge','',0)];")
rep("const fail=()=>redirect(base+'?premium_error=1',clearOauth);", """const appChallenge=c.mmc_app_challenge||'';
   const fail=()=>appChallenge?appResult(false,clearOauth):redirect(base+'?premium_error=1',clearOauth);""")
rep("   const token=random(),expires=Date.now()+30*86400000;", """   if(appChallenge){
    if(!/^[A-Za-z0-9_-]{43}$/.test(appChallenge))return fail();
    await ensureHandoffs(env);
    await env.PREMIUM_DB.prepare('DELETE FROM premium_app_handoffs WHERE expires_at<=?').bind(Date.now()).run();
    await env.PREMIUM_DB.prepare('INSERT INTO premium_app_handoffs(challenge,email,subject,expires_at) VALUES(?,?,?,?) ON CONFLICT(challenge) DO NOTHING').bind(appChallenge,email,u.sub,Date.now()+5*60000).run();
    return appResult(true,clearOauth);
   }
   const token=random(),expires=Date.now()+30*86400000;""")
rep("  if(path==='logout'&&request.method==='POST'){", """  if(path==='app_exchange'&&request.method==='POST'){
   if(request.headers.get('Origin')!==origin)return json({error:'Invalid origin'},403);
   const payload=await request.text();
   if(payload.length>256)return json({error:'Invalid request'},400);
   let verifier;try{verifier=JSON.parse(payload).verifier}catch{return json({error:'Invalid request'},400)}
   if(typeof verifier!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(verifier))return json({error:'Invalid verifier'},400);
   await ensureHandoffs(env);
   const row=await env.PREMIUM_DB.prepare('DELETE FROM premium_app_handoffs WHERE challenge=? AND expires_at>? RETURNING email,subject').bind(await digest(verifier),Date.now()).first();
   if(!row)return json({pending:true},202);
   if(!await allowed(env,row.email))return json({error:'Account not approved'},403);
   const token=random(),expires=Date.now()+30*86400000;
   await env.PREMIUM_DB.prepare('CREATE TABLE IF NOT EXISTS premium_sessions (email TEXT PRIMARY KEY NOT NULL, subject TEXT NOT NULL, token_hash TEXT UNIQUE NOT NULL, expires_at INTEGER NOT NULL)').run();
   await env.PREMIUM_DB.prepare('INSERT INTO premium_sessions(email,subject,token_hash,expires_at) VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET subject=excluded.subject,token_hash=excluded.token_hash,expires_at=excluded.expires_at').bind(row.email,row.subject,await digest(token),expires).run();
   const h=new Headers({'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   h.append('Set-Cookie',cookie('mmc_premium_session',token,30*86400));
   h.append('Set-Cookie',cookie('mmc_premium_hint','1',30*86400,false));
   return new Response('{"active":true}',{headers:h});
  }
  if(path==='logout'&&request.method==='POST'){""")
rep("export async function onRequest({request,env}){", """async function ensureHandoffs(env){
 await env.PREMIUM_DB.prepare('CREATE TABLE IF NOT EXISTS premium_app_handoffs (challenge TEXT PRIMARY KEY NOT NULL,email TEXT NOT NULL,subject TEXT NOT NULL,expires_at INTEGER NOT NULL)').run();
}
function appResult(ok,cs){
 const h=new Headers({'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'});
 for(const c of cs)h.append('Set-Cookie',c);
 return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>MMC Map Studio</title><style>body{background:#0b0f16;color:#fff;font:18px system-ui;padding:2rem}h1{color:#ffb6c1}</style><h1>MMC Map Studio</h1><p>'+(ok?'Sign-in approved. Return to the Android app to finish.':'Sign-in failed or this email is not approved. Return to the app and try again.')+'</p>',{status:ok?200:403,headers:h});
}
export async function onRequest({request,env}){""")
rep("return path==='callback'?redirect(base+'?premium_error=1',[cookie('mmc_oauth_state','',0),cookie('mmc_oauth_verifier','',0)]):json({error:'Premium service unavailable'},503)", "return path==='callback'?(c.mmc_app_challenge?appResult(false,[cookie('mmc_oauth_state','',0),cookie('mmc_oauth_verifier','',0),cookie('mmc_app_challenge','',0)]):redirect(base+'?premium_error=1',[cookie('mmc_oauth_state','',0),cookie('mmc_oauth_verifier','',0),cookie('mmc_app_challenge','',0)])):json({error:'Premium service unavailable'},503)")
dest.write_text(s)
print('Patched existing Premium backend without changing encrypted module or Google settings.')
