const CUSTOMER_CODES = {"3A052K":5,"8B074M":7,"2C086R":8,"5D103T":10,"9A157Y":15};
const ADMIN_CODES = new Set(["1A2B3C","4D5E6F","7G8H9I"]);
const ADMIN_DISCOUNT_CODES = new Set(["4D5E6F5"]);
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
async function readCode(request){try{const body=await request.json();return String(body.code||"").trim().replace(/\s+/g,"").replace(/^#/,"").toUpperCase()}catch{return ""}}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==="/api/rewards/check"&&request.method==="POST"){
   const code=await readCode(request);
   if(!code)return json({valid:false});
   if(ADMIN_DISCOUNT_CODES.has(code))return json({valid:true,kind:"admin_discount",discount:5,label:"FOR ADMIN 5% OFF",unlimited:true});
   if(ADMIN_CODES.has(code))return json({valid:true,kind:"admin",label:"SPECIALLY FOR ADMIN",serviceRate:0.5});
   const discount=CUSTOMER_CODES[code];if(!discount)return json({valid:false});
   if(!env.PROMO_DB)return json({error:"Promo service is not configured yet."},503);
   try{const used=await env.PROMO_DB.prepare("SELECT code FROM promo_redemptions WHERE code=?1").bind(code).first();return used?json({valid:false,used:true}):json({valid:true,kind:"customer",discount})}
   catch{return json({error:"Promo service is temporarily unavailable."},503)}
  }
  if(url.pathname==="/api/rewards/redeem"&&request.method==="POST"){
   const code=await readCode(request);
   if(ADMIN_CODES.has(code)||ADMIN_DISCOUNT_CODES.has(code))return json({ok:true,kind:ADMIN_DISCOUNT_CODES.has(code)?"admin_discount":"admin"});
   if(!Object.prototype.hasOwnProperty.call(CUSTOMER_CODES,code))return json({ok:false,valid:false},400);
   if(!env.PROMO_DB)return json({error:"Promo service is not configured yet."},503);
   try{const result=await env.PROMO_DB.prepare("INSERT INTO promo_redemptions(code,redeemed_at) VALUES(?1,?2) ON CONFLICT(code) DO NOTHING").bind(code,new Date().toISOString()).run();if(!result.meta||result.meta.changes!==1)return json({ok:false,valid:false,used:true},409);return json({ok:true,kind:"customer"})}
   catch{return json({error:"Promo redemption could not be recorded."},503)}
  }
  if(url.pathname.startsWith("/api/"))return json({error:"Not found"},404);
  return env.ASSETS.fetch(request);
 }
};
