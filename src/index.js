import { handleStoreAdmin } from "./store-admin.js";
const CUSTOMER_CODES = {"3A052K":5,"8B074M":7,"2C086R":8,"5D103T":10,"9A157Y":15};
const ADMIN_CODES = new Set(["1A2B3C","4D5E6F","7G8H9I"]);
const ADMIN_DISCOUNT_CODES = new Set(["4D5E6F5"]);
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
const encoder=new TextEncoder();
const b64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64url=value=>Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4)),c=>c.charCodeAt(0));
async function hmacKey(secret){return crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])}
async function makeSession(secret){const payload=b64url(encoder.encode(JSON.stringify({role:"admin",exp:Date.now()+8*60*60*1000})));const key=await hmacKey(secret);const sig=await crypto.subtle.sign("HMAC",key,encoder.encode(payload));return payload+"."+b64url(sig)}
async function validSession(request,secret){try{const cookie=request.headers.get("Cookie")||"";const token=cookie.split(";").map(x=>x.trim()).find(x=>x.startsWith("ub_admin="))?.slice(9);if(!token)return false;const [payload,signature]=token.split(".");if(!payload||!signature)return false;const key=await hmacKey(secret);if(!await crypto.subtle.verify("HMAC",key,fromB64url(signature),encoder.encode(payload)))return false;const data=JSON.parse(new TextDecoder().decode(fromB64url(payload)));return data.role==="admin"&&data.exp>Date.now()}catch{return false}}
async function readJson(request){try{return await request.json()}catch{return {}}}
async function readCode(request){const body=await readJson(request);return String(body.code||"").trim().replace(/\s+/g,"").replace(/^#/,"").toUpperCase()}
async function customerDiscount(env,code){if(env.PROMO_DB){try{const row=await env.PROMO_DB.prepare("SELECT discount,active FROM promo_codes WHERE code=?1 AND active=1").bind(code).first();return row&&Number(row.active)===1?Number(row.discount):0}catch{}}return CUSTOMER_CODES[code]||0}
function cookie(value,maxAge){return "ub_admin="+value+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+maxAge}
async function ensureAdminTables(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS site_owner_device (id INTEGER PRIMARY KEY CHECK(id=1), token_hash TEXT NOT NULL, created_at TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS promo_codes (code TEXT PRIMARY KEY, discount INTEGER NOT NULL CHECK(discount BETWEEN 1 AND 90), active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)), created_at TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS promo_redemptions (code TEXT PRIMARY KEY, redeemed_at TEXT NOT NULL)").run();
 for(const [code,discount] of Object.entries(CUSTOMER_CODES))await db.prepare("INSERT OR IGNORE INTO promo_codes(code,discount,active,created_at) VALUES(?1,?2,1,?3)").bind(code,discount,new Date(0).toISOString()).run();
}

export default {
 async fetch(request,env){
  const url=new URL(request.url);
  const storeAdminResponse=await handleStoreAdmin(request,env,validSession);
  if(storeAdminResponse)return storeAdminResponse;
  if(url.pathname==="/api/admin/diagnostics"&&request.method==="GET"){
   const checks={worker:"admin-env-check-v1",adminPasswordConfigured:Boolean(env.ADMIN_PASSWORD),sessionSecretConfigured:Boolean(env.ADMIN_SESSION_SECRET),promoDbBound:Boolean(env.PROMO_DB),promoDbReachable:false};
   if(env.PROMO_DB){try{const probe=await env.PROMO_DB.prepare("SELECT 1 AS ok").first();checks.promoDbReachable=Number(probe?.ok)===1}catch{checks.promoDbReachable=false}}
   return json(checks);
  }
  if(url.pathname==="/api/device/status"&&request.method==="GET"){
   if(!env.PROMO_DB)return json({isOwner:false,enrolled:false});
   try{
    await env.PROMO_DB.prepare("CREATE TABLE IF NOT EXISTS site_owner_device (id INTEGER PRIMARY KEY CHECK(id=1), token_hash TEXT NOT NULL, created_at TEXT NOT NULL)").run();
    const row=await env.PROMO_DB.prepare("SELECT token_hash FROM site_owner_device WHERE id=1").first();
    const token=new URL(request.url).searchParams.get("token")||"";
    if(!row)return json({isOwner:false,enrolled:false});
    if(!token||token.length<20||token.length>100)return json({isOwner:false,enrolled:true});
    const digest=await crypto.subtle.digest("SHA-256",encoder.encode(token));
    const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
    return json({isOwner:hash===row.token_hash,enrolled:true});
   }catch{return json({isOwner:false,enrolled:false})}
  }
  if(url.pathname==="/api/admin/login"&&request.method==="POST"){
   if(!env.ADMIN_PASSWORD||!env.ADMIN_SESSION_SECRET)return json({error:"Admin login is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET in Worker secrets."},503);
   const body=await readJson(request);const deviceToken=String(body.deviceToken||"");if(deviceToken.length<20||deviceToken.length>100)return json({error:"Device verification failed. Refresh and try again."},400);const supplied=encoder.encode(String(body.password||""));const expected=encoder.encode(env.ADMIN_PASSWORD);
   const a=await crypto.subtle.digest("SHA-256",supplied),b=await crypto.subtle.digest("SHA-256",expected);const aa=new Uint8Array(a),bb=new Uint8Array(b);let diff=aa.length^bb.length;for(let i=0;i<Math.max(aa.length,bb.length);i++)diff|=(aa[i%aa.length]||0)^(bb[i%bb.length]||0);
   if(diff!==0)return json({error:"Incorrect admin password."},401);
   const deviceDigest=await crypto.subtle.digest("SHA-256",encoder.encode(deviceToken));const deviceHash=Array.from(new Uint8Array(deviceDigest),b=>b.toString(16).padStart(2,"0")).join("");try{if(!env.PROMO_DB)return json({error:"Admin Device registration requires the configured database."},503);await env.PROMO_DB.prepare("CREATE TABLE IF NOT EXISTS site_owner_device (id INTEGER PRIMARY KEY CHECK(id=1), token_hash TEXT NOT NULL, created_at TEXT NOT NULL)").run();await env.PROMO_DB.prepare("INSERT OR IGNORE INTO site_owner_device(id,token_hash,created_at) VALUES(1,?1,?2)").bind(deviceHash,new Date().toISOString()).run()}catch{return json({error:"Could not register the Admin Device. Check the database connection."},503)}
   const token=await makeSession(env.ADMIN_SESSION_SECRET);return json({ok:true},200,{"set-cookie":cookie(token,28800)});
  }
  if(url.pathname==="/api/admin/logout"&&request.method==="POST")return json({ok:true},200,{"set-cookie":cookie("",0)});
  if(url.pathname.startsWith("/api/admin/")){
   if(!env.ADMIN_SESSION_SECRET||!await validSession(request,env.ADMIN_SESSION_SECRET))return json({error:"Unauthorized"},401);
   if(!env.PROMO_DB)return json({error:"Admin database is not configured."},503);
   try{await ensureAdminTables(env.PROMO_DB)}catch{return json({error:"Admin database setup failed. Check the PROMO_DB binding."},503)}
   if(url.pathname==="/api/admin/session"&&request.method==="GET")return json({ok:true,role:"admin"});
   if(url.pathname==="/api/admin/overview"&&request.method==="GET"){
    try{const [codes,redeemed]=await Promise.all([env.PROMO_DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN active=1 THEN 1 ELSE 0 END) AS active FROM promo_codes").first(),env.PROMO_DB.prepare("SELECT COUNT(*) AS total FROM promo_redemptions").first()]);return json({codes:codes?.total||0,activeCodes:codes?.active||0,redeemed:redeemed?.total||0,ordersAvailable:false,productsAvailable:false})}catch{return json({error:"Admin tables are not ready. Apply the UniBrella admin D1 migration."},503)}
   }
   if(url.pathname==="/api/admin/codes"&&request.method==="GET"){
    try{const result=await env.PROMO_DB.prepare("SELECT code,discount,active,created_at FROM promo_codes ORDER BY created_at DESC").all();return json({codes:result.results||[]})}catch{return json({error:"Admin tables are not ready. Apply the UniBrella admin D1 migration."},503)}
   }
   if(url.pathname==="/api/admin/codes"&&request.method==="POST"){
    const body=await readJson(request);const code=String(body.code||"").trim().replace(/\s+/g,"").replace(/^#/,"").toUpperCase();const discount=Number(body.discount);
    if(!/^[A-Z0-9]{4,20}$/.test(code)||!Number.isInteger(discount)||discount<1||discount>90)return json({error:"Enter a 4–20 character code and a discount from 1% to 90%."},400);
    try{await env.PROMO_DB.prepare("INSERT INTO promo_codes(code,discount,active,created_at) VALUES(?1,?2,1,?3)").bind(code,discount,new Date().toISOString()).run();return json({ok:true})}catch{return json({error:"This code already exists or the promo table is unavailable."},409)}
   }
   const codeMatch=url.pathname.match(/^\/api\/admin\/codes\/([A-Z0-9]{4,20})$/);
   if(codeMatch&&request.method==="DELETE"){
    try{await env.PROMO_DB.prepare("UPDATE promo_codes SET active=0 WHERE code=?1").bind(codeMatch[1]).run();return json({ok:true})}catch{return json({error:"Could not deactivate this code."},503)}
   }
   if(url.pathname==="/api/admin/redemptions"&&request.method==="GET"){
    try{const result=await env.PROMO_DB.prepare("SELECT code,redeemed_at FROM promo_redemptions ORDER BY redeemed_at DESC LIMIT 200").all();return json({redemptions:result.results||[]})}catch{return json({error:"Redemption history is unavailable."},503)}
   }
   return json({error:"Not found"},404);
  }
  if(url.pathname==="/api/rewards/check"&&request.method==="POST"){
   const code=await readCode(request);if(!code)return json({valid:false});
   if(ADMIN_DISCOUNT_CODES.has(code))return json({valid:true,kind:"admin_discount",discount:5,label:"FOR ADMIN 5% OFF",unlimited:true});
   if(ADMIN_CODES.has(code))return json({valid:true,kind:"admin",label:"SPECIALLY FOR ADMIN",serviceRate:0.5});
   const discount=await customerDiscount(env,code);if(!discount)return json({valid:false});
   if(!env.PROMO_DB)return json({error:"Promo service is not configured yet."},503);
   try{const used=await env.PROMO_DB.prepare("SELECT code FROM promo_redemptions WHERE code=?1").bind(code).first();return used?json({valid:false,used:true}):json({valid:true,kind:"customer",discount})}
   catch{return json({error:"Promo service is temporarily unavailable."},503)}
  }
  if(url.pathname==="/api/rewards/redeem"&&request.method==="POST"){
   const code=await readCode(request);if(ADMIN_CODES.has(code)||ADMIN_DISCOUNT_CODES.has(code))return json({ok:true,kind:ADMIN_DISCOUNT_CODES.has(code)?"admin_discount":"admin"});
   const discount=await customerDiscount(env,code);if(!discount)return json({ok:false,valid:false},400);
   if(!env.PROMO_DB)return json({error:"Promo service is not configured yet."},503);
   try{const result=await env.PROMO_DB.prepare("INSERT INTO promo_redemptions(code,redeemed_at) VALUES(?1,?2) ON CONFLICT(code) DO NOTHING").bind(code,new Date().toISOString()).run();if(!result.meta||result.meta.changes!==1)return json({ok:false,valid:false,used:true},409);return json({ok:true,kind:"customer"})}
   catch{return json({error:"Promo redemption could not be recorded."},503)}
  }
  if(url.pathname.startsWith("/api/"))return json({error:"Not found"},404);
  return env.ASSETS.fetch(request);
 }
};
