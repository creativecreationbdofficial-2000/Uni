const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const now=()=>new Date().toISOString();
async function body(req){try{return await req.json()}catch{return {}}}
async function tables(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS promo_codes (code TEXT PRIMARY KEY,discount INTEGER NOT NULL,active INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS promo_redemptions (code TEXT PRIMARY KEY,redeemed_at TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS store_categories (id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL UNIQUE,slug TEXT NOT NULL UNIQUE,description TEXT NOT NULL DEFAULT '',image_url TEXT NOT NULL DEFAULT '',active INTEGER NOT NULL DEFAULT 1,sort_order INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS store_products (id INTEGER PRIMARY KEY AUTOINCREMENT,sku TEXT NOT NULL UNIQUE,name TEXT NOT NULL,category_id INTEGER,description TEXT NOT NULL DEFAULT '',price INTEGER NOT NULL CHECK(price>=0),compare_at_price INTEGER,stock INTEGER NOT NULL DEFAULT 0 CHECK(stock>=0),image_url TEXT NOT NULL DEFAULT '',tag TEXT NOT NULL DEFAULT '',color TEXT NOT NULL DEFAULT '#547568',bg TEXT NOT NULL DEFAULT '#e9eff4',shape TEXT NOT NULL DEFAULT 'classic',sort_order INTEGER NOT NULL DEFAULT 0,featured INTEGER NOT NULL DEFAULT 0,active INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)").run();
 await db.prepare("ALTER TABLE store_products ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0").run().catch(()=>{});
 await db.prepare("CREATE TABLE IF NOT EXISTS store_customers (id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,phone TEXT NOT NULL UNIQUE,email TEXT NOT NULL DEFAULT '',district TEXT NOT NULL DEFAULT '',address TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,updated_at TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS store_orders (id INTEGER PRIMARY KEY AUTOINCREMENT,order_number TEXT NOT NULL UNIQUE,customer_id INTEGER,customer_name TEXT NOT NULL,phone TEXT NOT NULL,email TEXT NOT NULL DEFAULT '',district TEXT NOT NULL,address TEXT NOT NULL,notes TEXT NOT NULL DEFAULT '',subtotal INTEGER NOT NULL,discount INTEGER NOT NULL DEFAULT 0,delivery_charge INTEGER NOT NULL DEFAULT 0,total INTEGER NOT NULL,promo_code TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',stock_committed INTEGER NOT NULL DEFAULT 1,payment_status TEXT NOT NULL DEFAULT 'unpaid',created_at TEXT NOT NULL,updated_at TEXT NOT NULL)").run();
 await db.prepare("ALTER TABLE store_orders ADD COLUMN stock_committed INTEGER NOT NULL DEFAULT 1").run().catch(()=>{});
 await db.prepare("CREATE TABLE IF NOT EXISTS store_order_items (id INTEGER PRIMARY KEY AUTOINCREMENT,order_id INTEGER NOT NULL,product_id INTEGER,product_name TEXT NOT NULL,sku TEXT NOT NULL DEFAULT '',quantity INTEGER NOT NULL,unit_price INTEGER NOT NULL,line_total INTEGER NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS store_stock_movements (id INTEGER PRIMARY KEY AUTOINCREMENT,product_id INTEGER NOT NULL,quantity_change INTEGER NOT NULL,reason TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS store_returns (id INTEGER PRIMARY KEY AUTOINCREMENT,order_id INTEGER NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'requested',note TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,updated_at TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS store_campaigns (id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,message TEXT NOT NULL DEFAULT '',details_message TEXT NOT NULL DEFAULT '',starts_at TEXT,ends_at TEXT,active INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL)").run();
 await db.prepare("ALTER TABLE store_campaigns ADD COLUMN details_message TEXT NOT NULL DEFAULT ''").run().catch(()=>{});
 await db.prepare("CREATE TABLE IF NOT EXISTS store_settings (setting_key TEXT PRIMARY KEY,setting_value TEXT NOT NULL,updated_at TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS admin_activity (id INTEGER PRIMARY KEY AUTOINCREMENT,actor TEXT NOT NULL DEFAULT 'admin',action TEXT NOT NULL,entity_type TEXT NOT NULL,entity_id TEXT NOT NULL DEFAULT '',details TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL)").run();
 const seeds=[["Category 01","category-01"],["Category 02","category-02"],["Category 03","category-03"],["Category 04","category-04"],["Category 05","category-05"],["Category 06","category-06"]];
 for(let i=0;i<seeds.length;i++)await db.prepare("INSERT OR IGNORE INTO store_categories(id,name,slug,created_at,updated_at,sort_order) VALUES(?1,?2,?3,?4,?4,?1)").bind(i+1,seeds[i][0],seeds[i][1],now()).run();
 await db.prepare("INSERT OR IGNORE INTO store_categories(id,name,slug,description,created_at,updated_at,sort_order) VALUES(7,'Premium','premium','Signature marble collection',?1,?1,7)").bind(now()).run();
 for(const [code,discount] of [["3A052K",5],["8B074M",7],["2C086R",8],["5D103T",10],["9A157Y",15]])await db.prepare("INSERT OR IGNORE INTO promo_codes(code,discount,active,created_at) VALUES(?1,?2,1,?3)").bind(code,discount,now()).run();
 const products=[[1,"UB-001","Everyday Classic",1,690,"A simple everyday companion.","EVERYDAY","#547568","#e9eff4","classic"],[2,"UB-002","City Compact",2,850,"Compact style for days on the go.","COMPACT","#c8794b","#f8ebd4","compact"],[3,"UB-003","Breeze Wind Guard",3,1190,"A sturdy style for breezy days.","WIND READY","#3f7868","#e2eee8","wind"],[4,"UB-004","Clear Day Dome",4,990,"A fresh, transparent-inspired look.","CLEAR VIEW","#9ab8c4","#f2e6e6","dome"],[5,"UB-005","Sunshade UV Style",5,1050,"A stylish pick for sunny outings.","SUNSHIELD","#8b719f","#e9e6f1","sun"],[6,"UB-006","Junior Happy Rain",6,590,"A cheerful design for little days.","PLAYFUL","#e4a63d","#f4eadb","junior"],[7,"UB-007","Metro Auto Open",1,1250,"A smart choice for busy commutes.","AUTO OPEN","#263f58","#e9eff4","auto"],[8,"UB-008","Weekend Fold",2,780,"Easy-to-carry everyday style.","TRAVEL PICK","#b76d71","#f8ebd4","compact"]];
 for(const p of products)await db.prepare("INSERT OR IGNORE INTO store_products(id,sku,name,category_id,price,description,tag,color,bg,shape,stock,created_at,updated_at) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,25,?11,?11)").bind(...p,now()).run();
 const premiumProducts=[[9,"UB-PR-01","Ruby Marble",7,1690,"A rich burgundy marble canopy with distinctive natural veining.","PREMIUM · RUBY","#6b2734","#f4eeee","classic",""],[10,"UB-PR-02","Silver Marble",7,1690,"A refined silver-grey marble pattern with elegant veining.","PREMIUM · SILVER","#777b7b","#eeeeec","classic",""],[11,"UB-PR-03","Golden Onyx",7,1790,"Warm ivory and golden onyx-inspired marble detailing.","PREMIUM · GOLD","#b89b70","#f5f0e7","classic",""],[12,"UB-PR-04","Midnight Marble",7,1790,"Deep midnight black with striking golden marble veins.","PREMIUM · MIDNIGHT","#20242c","#ecebea","classic",""],[13,"UB-PR-05","Emerald Marble",7,1790,"Deep emerald-green marble with rich flowing texture.","PREMIUM · EMERALD","#174b48","#e8efec","classic",""],[14,"UB-PR-06","Sage Marble",7,1690,"Soft sage-green and ivory marble for a subtle premium look.","PREMIUM · SAGE","#8c9b88","#edf0e9","classic",""]];
 for(const p of premiumProducts)await db.prepare("INSERT OR IGNORE INTO store_products(id,sku,name,category_id,price,description,tag,color,bg,shape,image_url,stock,created_at,updated_at) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,25,?12,?12)").bind(...p,now()).run();
 const premiumImages=[["UB-PR-01","/images/premium-ruby.webp"],["UB-PR-02","/images/premium-silver.webp"],["UB-PR-03","/images/premium-golden.webp"],["UB-PR-04","/images/premium-midnight.webp"],["UB-PR-05","/images/premium-emerald.webp"],["UB-PR-06","/images/premium-sage.webp"]];
 for(const [sku,image] of premiumImages)await db.prepare("UPDATE store_products SET category_id=7,image_url=?1,updated_at=?2 WHERE sku=?3").bind(image,now(),sku).run();
}
async function log(db,action,type,id="",details=""){await db.prepare("INSERT INTO admin_activity(actor,action,entity_type,entity_id,details,created_at) VALUES('admin',?1,?2,?3,?4,?5)").bind(action,type,String(id),String(details).slice(0,500),now()).run()}
export async function handleStoreAdmin(request,env,validSession){
 const u=new URL(request.url),p=u.pathname,m=request.method;
 if(!p.startsWith("/api/admin/store/")&&!p.startsWith("/api/store/products")&&p!=="/api/store/categories"&&p!=="/api/store/campaigns"&&p!=="/api/orders"&&p!=="/api/orders/status"&&p!=="/api/orders/history"&&p!=="/api/orders/cancel"&&p!=="/api/orders/return")return null;
 if(!env.PROMO_DB)return json({error:"D1 database binding PROMO_DB is missing."},503);
 if(p.startsWith("/api/admin/store/")){
  if(!env.ADMIN_SESSION_SECRET||!await validSession(request,env.ADMIN_SESSION_SECRET))return json({error:"Unauthorized"},401);
  try{await tables(env.PROMO_DB)}catch(e){return json({error:"Store tables could not be initialized."},503)}
  const db=env.PROMO_DB;
  if(p==="/api/admin/store/dashboard"&&m==="GET"){
   const q=async sql=>(await db.prepare(sql).first())||{};
   const thresholdRow=await db.prepare("SELECT setting_value FROM store_settings WHERE setting_key='inventory.low_stock_threshold'").first();
   const thresholdValue=Number(thresholdRow?.setting_value??5),lowStockThreshold=Number.isInteger(thresholdValue)&&thresholdValue>=0?thresholdValue:5;
   const [orders,sales,products,low,customers,returns]=await Promise.all([
    q("SELECT COUNT(*) total,SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) pending FROM store_orders WHERE status IN ('confirmed','processing','shipped','delivered')"),
    q("SELECT COALESCE(SUM(total),0) total FROM store_orders WHERE status IN ('confirmed','processing','shipped','delivered')"),
    q("SELECT COUNT(*) total FROM store_products WHERE active=1"),
    db.prepare("SELECT COUNT(*) total FROM store_products WHERE active=1 AND stock<=?1").bind(lowStockThreshold).first(),
    q("SELECT COUNT(DISTINCT customer_id) total FROM store_orders WHERE status IN ('confirmed','processing','shipped','delivered')"),
    q("SELECT COUNT(*) total FROM store_returns WHERE status='requested'")
   ]);
   const promo=await db.prepare("SELECT COUNT(*) total,SUM(CASE WHEN active=1 THEN 1 ELSE 0 END) active FROM promo_codes").first().catch(()=>({}));
   const recentResult=await db.prepare("SELECT id,order_number,customer_name,total,status,created_at,updated_at FROM store_orders WHERE status IN ('confirmed','processing','shipped','delivered') ORDER BY updated_at DESC LIMIT 10").all();
   const recentOrders=recentResult.results||[];if(recentOrders.length){const ids=recentOrders.map(x=>x.id),marks=ids.map(()=>"?" ).join(",");const itemRows=await db.prepare("SELECT order_id,product_name,quantity FROM store_order_items WHERE order_id IN ("+marks+") ORDER BY id").bind(...ids).all();const itemMap={};for(const item of itemRows.results||[])(itemMap[item.order_id]||(itemMap[item.order_id]=[])).push(item.product_name+" × "+item.quantity);for(const order of recentOrders)order.items_summary=(itemMap[order.id]||[]).join(" · ")}
   return json({orders:orders.total||0,pendingOrders:orders.pending||0,sales:sales.total||0,products:products.total||0,lowStock:low?.total||0,lowStockThreshold,customers:customers.total||0,returnRequests:returns.total||0,promoCodes:promo?.total||0,activePromoCodes:promo?.active||0,recentOrders});
  }
  if(p==="/api/admin/store/products"&&m==="GET"){const r=await db.prepare("SELECT p.*,c.name category FROM store_products p LEFT JOIN store_categories c ON c.id=p.category_id ORDER BY c.sort_order,p.sort_order,p.id").all();return json({products:r.results||[]})}
  if(p==="/api/admin/store/products"&&m==="POST"){
   const b=await body(request),sku=String(b.sku||"").trim().toUpperCase(),name=String(b.name||"").trim(),price=Number(b.price),stock=Number(b.stock||0);
   if(!/^[A-Z0-9_-]{2,32}$/.test(sku)||!name||!Number.isInteger(price)||price<0||!Number.isInteger(stock)||stock<0)return json({error:"Valid SKU, product name, price and stock are required."},400);
   try{const r=await db.prepare("INSERT INTO store_products(sku,name,category_id,description,price,compare_at_price,stock,image_url,tag,sort_order,featured,active,created_at,updated_at) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,1,?12,?12)").bind(sku,name,b.category_id||null,String(b.description||""),price,b.compare_at_price||null,stock,String(b.image_url||""),String(b.tag||""),Number((await db.prepare("SELECT COALESCE(MAX(sort_order),0)+1 AS n FROM store_products WHERE category_id=?1").bind(b.category_id||null).first())?.n||1),b.featured?1:0,now()).run();await log(db,"created","product",r.meta?.last_row_id,name);return json({ok:true,id:r.meta?.last_row_id})}catch{return json({error:"SKU already exists or product could not be saved."},409)}
  }
  if(p==="/api/admin/store/products/reorder"&&m==="POST"){
   const b=await body(request),categoryId=Number(b.category_id),ids=Array.isArray(b.ids)?b.ids.map(Number):[];
   if(!Number.isInteger(categoryId)||categoryId<1)return json({error:"A valid category is required."},400);
   const rows=await db.prepare("SELECT id FROM store_products WHERE category_id=?1 AND active=1 ORDER BY sort_order,id").bind(categoryId).all(),expected=(rows.results||[]).map(x=>Number(x.id));
   if(ids.length!==expected.length||new Set(ids).size!==ids.length||ids.some(id=>!expected.includes(id)))return json({error:"Product list changed. Refresh and try again."},409);
   try{for(let i=0;i<ids.length;i++)await db.prepare("UPDATE store_products SET sort_order=?1,updated_at=?2 WHERE id=?3 AND category_id=?4").bind(i+1,now(),ids[i],categoryId).run();await log(db,"reordered","product",categoryId,ids.join(","));return json({ok:true})}catch{return json({error:"Product order could not be saved."},500)}
  }
  const product=p.match(/^\/api\/admin\/store\/products\/(\d+)$/);
  if(product&&m==="PATCH"){
   const id=Number(product[1]),b=await body(request),fields=["sku","name","description","price","compare_at_price","stock","image_url","tag","featured","active","category_id"],sets=[],vals=[];
   for(const k of fields)if(b[k]!==undefined){if(k==="sku"){const sku=String(b[k]||"").trim().toUpperCase();if(!/^[A-Z0-9_-]{2,32}$/.test(sku))return json({error:"Valid SKU is required."},400);sets.push("sku=?");vals.push(sku)}else{sets.push(k+"=?");vals.push(["featured","active"].includes(k)?(b[k]?1:0):b[k])}}
   if(!sets.length)return json({error:"No changes supplied."},400);sets.push("updated_at=?");vals.push(now(),id);
   try{await db.prepare("UPDATE store_products SET "+sets.join(",")+" WHERE id=?").bind(...vals).run();await log(db,"updated","product",id,JSON.stringify(b));return json({ok:true})}catch{return json({error:"Product update failed."},400)}
  }
  if(p==="/api/admin/store/categories"&&m==="GET"){const r=await db.prepare("SELECT c.*,(SELECT COUNT(*) FROM store_products p WHERE p.category_id=c.id AND p.active=1) AS product_count FROM store_categories c ORDER BY c.sort_order,c.id").all();return json({categories:r.results||[]})}
  if(p==="/api/admin/store/categories"&&m==="POST"){
   const b=await body(request),name=String(b.name||"").trim(),slug=String(b.slug||name.toLowerCase().replace(/[^a-z0-9]+/g,"-")).replace(/^-|-$/g,"");if(!name||!slug)return json({error:"Category name is required."},400);
   try{const next=await db.prepare("SELECT COALESCE(MAX(sort_order),0)+1 AS next_order FROM store_categories WHERE active=1").first();const r=await db.prepare("INSERT INTO store_categories(name,slug,description,image_url,sort_order,created_at,updated_at) VALUES(?1,?2,?3,?4,?5,?6,?6)").bind(name,slug,String(b.description||""),String(b.image_url||""),Number(next?.next_order||1),now()).run();await log(db,"created","category",r.meta?.last_row_id,name);return json({ok:true,id:r.meta?.last_row_id})}catch{return json({error:"Category name or slug already exists."},409)}
  }
  if(p==="/api/admin/store/categories/reorder"&&m==="POST"){
   const b=await body(request),ids=Array.isArray(b.ids)?b.ids.map(Number):[];
   const current=await db.prepare("SELECT id FROM store_categories WHERE active=1 ORDER BY sort_order,id").all();
   const expected=(current.results||[]).map(x=>Number(x.id));
   if(ids.length!==expected.length||new Set(ids).size!==ids.length||ids.some(id=>!expected.includes(id)))return json({error:"The category list changed. Refresh the Categories section and try again."},409);
   try{for(let i=0;i<ids.length;i++)await db.prepare("UPDATE store_categories SET sort_order=?1,updated_at=?2 WHERE id=?3 AND active=1").bind(i+1,now(),ids[i]).run();await log(db,"reordered","category","",ids.join(","));return json({ok:true,ids})}catch{return json({error:"Category order could not be saved."},500)}
  }
  const category=p.match(/^\/api\/admin\/store\/categories\/(\d+)$/);
  if(category&&m==="PATCH"){
   const id=Number(category[1]),b=await body(request),name=String(b.name||"").trim();
   if(!name)return json({error:"A category name is required."},400);
   const slug=name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
   if(!slug)return json({error:"Use a category name containing English letters or numbers."},400);
   try{const r=await db.prepare("UPDATE store_categories SET name=?1,slug=?2,updated_at=?3 WHERE id=?4").bind(name,slug,now(),id).run();if(!r.meta?.changes)return json({error:"Category not found."},404);await log(db,"renamed","category",id,name);return json({ok:true})}catch{return json({error:"Category name already exists or could not be saved."},409)}
  }
  if(category&&m==="DELETE"){const id=Number(category[1]);const cat=await db.prepare("SELECT id,name FROM store_categories WHERE id=?1 AND active=1").bind(id).first();if(!cat)return json({error:"Category not found or already removed."},404);const count=await db.prepare("SELECT COUNT(*) AS n FROM store_products WHERE category_id=?1 AND active=1").bind(id).first();const removedProducts=Number(count?.n||0);try{await db.batch([db.prepare("UPDATE store_products SET active=0,updated_at=?1 WHERE category_id=?2 AND active=1").bind(now(),id),db.prepare("UPDATE store_categories SET active=0,updated_at=?1 WHERE id=?2 AND active=1").bind(now(),id)]);await log(db,"removed","category",id,"Category and "+removedProducts+" active products removed");return json({ok:true,removed_products:removedProducts,category:cat.name})}catch{return json({error:"Category and its products could not be removed. Please try again."},500)}}
  if(p==="/api/admin/store/orders/bulk-delete"&&m==="POST"){
   const b=await body(request),raw=Array.isArray(b.ids)?b.ids:[],ids=[...new Set(raw.map(Number).filter(id=>Number.isSafeInteger(id)&&id>0))];
   if(!ids.length)return json({error:"Select at least one order to delete."},400);
   if(ids.length>50)return json({error:"You can delete up to 50 orders at a time."},400);
   let deleted=0;
   try{
    for(const id of ids){
     const order=await db.prepare("SELECT id,customer_id,order_number,stock_committed FROM store_orders WHERE id=?1").bind(id).first();
     if(!order)continue;
     const items=await db.prepare("SELECT product_id,quantity FROM store_order_items WHERE order_id=?1").bind(id).all();
     const statements=[];
     if(Number(order.stock_committed)===1)for(const item of items.results||[])if(item.product_id&&Number(item.quantity)>0){
      statements.push(db.prepare("UPDATE store_products SET stock=stock+?1,updated_at=?2 WHERE id=?3").bind(Number(item.quantity),now(),item.product_id));
      statements.push(db.prepare("INSERT INTO store_stock_movements(product_id,quantity_change,reason,note,created_at) VALUES(?1,?2,'order_deleted',?3,?4)").bind(item.product_id,Number(item.quantity),"Deleted order "+order.order_number,now()));
     }
     statements.push(db.prepare("DELETE FROM store_returns WHERE order_id=?1").bind(id));
     statements.push(db.prepare("DELETE FROM store_order_items WHERE order_id=?1").bind(id));
     statements.push(db.prepare("DELETE FROM store_orders WHERE id=?1").bind(id));
     if(order.customer_id)statements.push(db.prepare("DELETE FROM store_customers WHERE id=?1 AND NOT EXISTS (SELECT 1 FROM store_orders WHERE customer_id=?1)").bind(order.customer_id));
     await db.batch(statements);
     await log(db,"deleted","order",id,"Order "+order.order_number+" permanently deleted by admin");
     deleted++;
    }
    return json({ok:true,deleted,requested:ids.length});
   }catch{return json({error:"Some orders could not be deleted. Refresh the Orders list and check which remain.",deleted,requested:ids.length},500)}
  }
  if(p==="/api/admin/store/orders"&&m==="GET"){const r=await db.prepare("SELECT * FROM store_orders ORDER BY created_at DESC LIMIT 500").all();const orders=r.results||[];if(!orders.length)return json({orders:[]});const ids=orders.map(o=>o.id),marks=ids.map(()=>"?" ).join(",");const ir=await db.prepare("SELECT order_id,product_id,product_name,sku,quantity,unit_price,line_total FROM store_order_items WHERE order_id IN ("+marks+") ORDER BY id").bind(...ids).all();const grouped={};for(const item of ir.results||[])(grouped[item.order_id]||(grouped[item.order_id]=[])).push(item);return json({orders:orders.map(o=>({...o,items:grouped[o.id]||[]}))})}
  const order=p.match(/^\/api\/admin\/store\/orders\/(\d+)$/);
  if(order&&m==="PATCH"){
   const id=Number(order[1]),b=await body(request),status=String(b.status||""),stamp=now();
   if(!["pending","confirmed","processing","shipped","delivered","cancelled","returned"].includes(status))return json({error:"Invalid order status."},400);
   const current=await db.prepare("SELECT id,status,stock_committed FROM store_orders WHERE id=?1").bind(id).first();if(!current)return json({error:"Order not found."},404);
   if(current.status===status)return json({ok:true,status});
   const allowedTransitions={pending:["confirmed","cancelled"],confirmed:["processing","shipped","delivered","cancelled"],processing:["shipped","delivered"],shipped:["delivered"],delivered:["returned"],cancelled:[],returned:[]};
   if(!(allowedTransitions[current.status]||[]).includes(status))return json({error:"Confirm the Pending order first. This status change is not allowed."},409);
   if(status==="confirmed"&&current.status==="pending"){
    const items=await db.prepare("SELECT product_id,quantity,product_name FROM store_order_items WHERE order_id=?1").bind(id).all();
    if(!Number(current.stock_committed)){
     for(const item of items.results||[]){if(!item.product_id)continue;const stock=await db.prepare("SELECT stock FROM store_products WHERE id=?1").bind(item.product_id).first();if(!stock||Number(stock.stock)<Number(item.quantity))return json({error:"Insufficient stock for "+item.product_name+". Update stock before confirming this order."},409)}
     const changed=await db.prepare("UPDATE store_orders SET status='confirmed',stock_committed=1,updated_at=?1 WHERE id=?2 AND status='pending' AND stock_committed=0").bind(stamp,id).run();if(Number(changed.meta?.changes||0)!==1)return json({error:"Order status changed. Refresh and try again."},409);
     const statements=[];for(const item of items.results||[])if(item.product_id){statements.push(db.prepare("UPDATE store_products SET stock=stock-?1,updated_at=?2 WHERE id=?3 AND stock>=?1").bind(Number(item.quantity),stamp,item.product_id));statements.push(db.prepare("INSERT INTO store_stock_movements(product_id,quantity_change,reason,note,created_at) VALUES(?1,?2,'order',?3,?4)").bind(item.product_id,-Number(item.quantity),String(id),stamp))}if(statements.length)await db.batch(statements);
    }else{const changed=await db.prepare("UPDATE store_orders SET status='confirmed',updated_at=?1 WHERE id=?2 AND status='pending'").bind(stamp,id).run();if(Number(changed.meta?.changes||0)!==1)return json({error:"Order status changed. Refresh and try again."},409)}
   }else if(status==="cancelled"){
    if(!["pending","confirmed"].includes(current.status))return json({error:"Only Pending or Confirmed orders can be cancelled here."},409);
    const changed=await db.prepare("UPDATE store_orders SET status='cancelled',updated_at=?1 WHERE id=?2 AND status=?3").bind(stamp,id,current.status).run();if(Number(changed.meta?.changes||0)!==1)return json({error:"Order status changed. Refresh and try again."},409);
    if(Number(current.stock_committed)===1){const items=await db.prepare("SELECT product_id,quantity FROM store_order_items WHERE order_id=?1").bind(id).all();const statements=[];for(const item of items.results||[])if(item.product_id){statements.push(db.prepare("UPDATE store_products SET stock=stock+?1,updated_at=?2 WHERE id=?3").bind(Number(item.quantity),stamp,item.product_id));statements.push(db.prepare("INSERT INTO store_stock_movements(product_id,quantity_change,reason,note,created_at) VALUES(?1,?2,'order_cancelled',?3,?4)").bind(item.product_id,Number(item.quantity),String(id),stamp))}if(statements.length)await db.batch(statements)}
   }else{
    if(current.status==="cancelled"&&status!=="cancelled")return json({error:"Cancelled orders cannot be reopened from this control."},409);
    await db.prepare("UPDATE store_orders SET status=?1,updated_at=?2 WHERE id=?3").bind(status,stamp,id).run();
   }
   await log(db,"status_changed","order",id,status);return json({ok:true,status});
  }
  if(p==="/api/admin/store/customers"&&m==="GET"){
   const r=await db.prepare("SELECT c.id,c.name,c.phone,c.email,c.district,c.address,COUNT(o.id) order_count,COALESCE(SUM(CASE WHEN o.status IN ('confirmed','processing','shipped','delivered') THEN o.total ELSE 0 END),0) lifetime_value,MAX(o.created_at) last_order_at FROM store_customers c JOIN store_orders o ON o.customer_id=c.id GROUP BY c.id ORDER BY MAX(o.created_at) DESC LIMIT 1000").all();
   const rows=r.results||[],parent=rows.map((_,i)=>i);
   const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};
   const join=(a,b)=>{a=root(a);b=root(b);if(a!==b)parent[b]=a};
   const seen=new Map();
   rows.forEach((x,i)=>{for(const [kind,value] of [["phone",x.phone],["name",x.name],["email",x.email]]){const key=String(value||"").trim().toLocaleLowerCase();if(!key)continue;const token=kind+":"+key;if(seen.has(token))join(i,seen.get(token));else seen.set(token,i)}});
   const groups=new Map();
   rows.forEach((x,i)=>{const k=root(i),g=groups.get(k);if(g){g.order_count+=Number(x.order_count||0);g.lifetime_value+=Number(x.lifetime_value||0);if(String(x.last_order_at||"")>String(g.last_order_at||"")){g.last_order_at=x.last_order_at;g.name=x.name||g.name;g.phone=x.phone||g.phone;g.email=x.email||g.email}}else groups.set(k,{...x,order_count:Number(x.order_count||0),lifetime_value:Number(x.lifetime_value||0)})});
   const customers=[...groups.values()].sort((a,b)=>b.order_count-a.order_count||String(b.last_order_at||"").localeCompare(String(a.last_order_at||"")));
   return json({customers});
  }
  if(p==="/api/admin/store/stock"&&m==="GET"){const r=await db.prepare("SELECT s.*,p.name product,p.sku FROM store_stock_movements s JOIN store_products p ON p.id=s.product_id ORDER BY s.created_at DESC LIMIT 300").all();return json({movements:r.results||[]})}
  if(p==="/api/admin/store/stock"&&m==="POST"){const b=await body(request),productKey=String(b.product_id||"").trim(),change=Number(b.quantity_change);if(!productKey||!Number.isInteger(change)||!change)return json({error:"Product ID and stock adjustment are required."},400);const product=await db.prepare("SELECT id FROM store_products WHERE CAST(id AS TEXT)=?1 OR UPPER(sku)=UPPER(?1) LIMIT 1").bind(productKey).first();if(!product)return json({error:"Product ID/SKU not found. Please check and try again."},404);const id=Number(product.id);const r=await db.prepare("UPDATE store_products SET stock=stock+?1,updated_at=?2 WHERE id=?3 AND stock+?1>=0").bind(change,now(),id).run();if(r.meta?.changes!==1)return json({error:"Stock adjustment failed or would make stock negative."},400);await db.prepare("INSERT INTO store_stock_movements(product_id,quantity_change,reason,note,created_at) VALUES(?1,?2,?3,?4,?5)").bind(id,change,String(b.reason||"").trim(),String(b.note||""),now()).run();await log(db,"stock_adjusted","product",id,String(change));return json({ok:true})}
  if(p==="/api/admin/store/returns"&&m==="GET"){const r=await db.prepare("SELECT r.*,o.order_number,o.customer_name FROM store_returns r JOIN store_orders o ON o.id=r.order_id ORDER BY r.created_at DESC").all();return json({returns:r.results||[]})}
  if(p==="/api/admin/store/returns"&&m==="POST"){const b=await body(request),id=Number(b.order_id),reason=String(b.reason||"").trim();if(!id||!reason)return json({error:"Order and return reason are required."},400);const r=await db.prepare("INSERT INTO store_returns(order_id,reason,created_at,updated_at) VALUES(?1,?2,?3,?3)").bind(id,reason,now()).run();await log(db,"return_requested","order",id,reason);return json({ok:true,id:r.meta?.last_row_id})}
  if(p==="/api/admin/store/settings"&&m==="GET"){const r=await db.prepare("SELECT setting_key,setting_value,updated_at FROM store_settings ORDER BY setting_key").all();return json({settings:r.results||[]})}
  if(p==="/api/admin/store/settings"&&m==="PUT"){const b=await body(request);if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"Settings object required."},400);for(const [k,v] of Object.entries(b)){if(!/^[a-z0-9_.-]{2,60}$/i.test(k))continue;await db.prepare("INSERT INTO store_settings(setting_key,setting_value,updated_at) VALUES(?1,?2,?3) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=excluded.updated_at").bind(k,String(v),now()).run()}await log(db,"updated","settings","",Object.keys(b).join(","));return json({ok:true})}
  if(p==="/api/admin/store/campaigns"&&m==="GET"){const r=await db.prepare("SELECT * FROM store_campaigns ORDER BY created_at DESC").all();return json({campaigns:r.results||[]})}
  if(p==="/api/admin/store/campaigns"&&m==="POST"){const b=await body(request),title=String(b.title||"").trim();if(!title)return json({error:"Campaign title is required."},400);const r=await db.prepare("INSERT INTO store_campaigns(title,message,details_message,starts_at,ends_at,active,created_at) VALUES(?1,?2,?3,?4,?5,1,?6)").bind(title,String(b.message||""),String(b.details_message||""),b.starts_at||null,b.ends_at||null,now()).run();await log(db,"created","campaign",r.meta?.last_row_id,title);return json({ok:true,id:r.meta?.last_row_id})}
  if(p==="/api/admin/store/campaigns/stop-all"&&m==="POST"){const r=await db.prepare("UPDATE store_campaigns SET active=0 WHERE active=1").run();await log(db,"stopped_all","campaign","","Stopped "+Number(r.meta?.changes||0)+" active campaigns");return json({ok:true,stopped:Number(r.meta?.changes||0)})}
  const campaignMatch=p.match(/^\\/api\\/admin\\/store\\/campaigns\\/(\\d+)$/);
  if(campaignMatch&&m==="PATCH"){const id=Number(campaignMatch[1]),b=await body(request),fields=[],values=[];if(typeof b.active==="boolean"){fields.push("active=?");values.push(b.active?1:0)}if(b.title!==undefined){const title=String(b.title||"").trim();if(!title)return json({error:"Campaign title is required."},400);fields.push("title=?");values.push(title)}if(b.message!==undefined){fields.push("message=?");values.push(String(b.message||""))}if(b.details_message!==undefined){fields.push("details_message=?");values.push(String(b.details_message||""))}if(b.starts_at!==undefined){fields.push("starts_at=?");values.push(b.starts_at||null)}if(b.ends_at!==undefined){fields.push("ends_at=?");values.push(b.ends_at||null)}if(!fields.length)return json({error:"No campaign changes supplied."},400);values.push(id);const r=await db.prepare("UPDATE store_campaigns SET "+fields.join(",")+" WHERE id=?").bind(...values).run();if(!Number(r.meta?.changes||0))return json({error:"Campaign not found."},404);await log(db,"updated","campaign",id,"Campaign updated");return json({ok:true})}
  if(campaignMatch&&m==="DELETE"){const id=Number(campaignMatch[1]),r=await db.prepare("DELETE FROM store_campaigns WHERE id=?1").bind(id).run();if(!Number(r.meta?.changes||0))return json({error:"Campaign not found."},404);await log(db,"deleted","campaign",id,"Campaign deleted");return json({ok:true})}
  if(p==="/api/admin/store/activity"&&m==="GET"){const r=await db.prepare("SELECT * FROM admin_activity ORDER BY created_at DESC LIMIT 300").all();return json({activity:r.results||[]})}
  return json({error:"Store admin endpoint not found."},404);
 }
 if(p==="/api/store/products"&&m==="GET"){
  try{await tables(env.PROMO_DB);const r=await env.PROMO_DB.prepare("SELECT p.id,p.sku,p.name,p.category_id,p.description,p.price,p.compare_at_price,p.stock,p.image_url,p.tag,p.color,p.bg,p.shape,p.featured,p.active,p.sort_order FROM store_products p LEFT JOIN store_categories c ON c.id=p.category_id WHERE p.active=1 ORDER BY c.sort_order,p.sort_order,p.id").all();return json({products:r.results||[]})}catch{return json({error:"Store catalogue unavailable."},503)}
 }
 if(p==="/api/store/categories"&&m==="GET"){
  try{await tables(env.PROMO_DB);const r=await env.PROMO_DB.prepare("SELECT id,name,description,image_url,sort_order FROM store_categories WHERE active=1 ORDER BY sort_order,id").all();return json({categories:r.results||[]})}catch{return json({error:"Store categories unavailable."},503)}
 }
 if(p==="/api/store/campaigns"&&m==="GET"){
  try{await tables(env.PROMO_DB);const stamp=now();const r=await env.PROMO_DB.prepare("SELECT id,title,message,details_message,starts_at,ends_at FROM store_campaigns WHERE active=1 AND (starts_at IS NULL OR starts_at='' OR starts_at<=?1) AND (ends_at IS NULL OR ends_at='' OR ends_at>?1) ORDER BY created_at DESC LIMIT 1").bind(stamp).first();return json({campaign:r||null})}catch{return json({campaign:null})}
 }
 if(p==="/api/orders/history"&&m==="POST"){
  try{await tables(env.PROMO_DB)}catch{return json({error:"Order history service unavailable."},503)}
  const b=await body(request),phone=String(b.phone||"").trim(),customerName=String(b.customer_name||"").trim(),phoneDigits=phone.replace(/\D/g,"");
  if(!phone&&!customerName)return json({error:"নাম অথবা মোবাইল নম্বর—যেকোনো একটি দিন।"},400);
  let found;
  if(phone&&customerName)found=await env.PROMO_DB.prepare("SELECT id,order_number,customer_name,phone,subtotal,discount,delivery_charge,total,promo_code,status,payment_status,created_at FROM store_orders WHERE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone,' ',''),'-',''),'+',''),'(',''),')',''),'.',''),'/','')=?1 AND LOWER(TRIM(customer_name))=LOWER(TRIM(?2)) ORDER BY created_at DESC LIMIT 100").bind(phoneDigits,customerName).all();
  else if(customerName)found=await env.PROMO_DB.prepare("SELECT id,order_number,customer_name,phone,subtotal,discount,delivery_charge,total,promo_code,status,payment_status,created_at FROM store_orders WHERE LOWER(TRIM(customer_name))=LOWER(TRIM(?1)) ORDER BY created_at DESC LIMIT 100").bind(customerName).all();
  else found=await env.PROMO_DB.prepare("SELECT id,order_number,customer_name,phone,subtotal,discount,delivery_charge,total,promo_code,status,payment_status,created_at FROM store_orders WHERE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone,' ',''),'-',''),'+',''),'(',''),')',''),'.',''),'/','')=?1 ORDER BY created_at DESC LIMIT 100").bind(phoneDigits).all();
  const orders=found.results||[];if(!orders.length)return json({error:"এই নাম ও মোবাইল নম্বরে কোনো অর্ডার পাওয়া যায়নি। তথ্য মিলিয়ে আবার চেষ্টা করুন।"},404);
  const ids=orders.map(x=>x.id),marks=ids.map(()=>"?").join(",");
  const itemRows=await env.PROMO_DB.prepare("SELECT order_id,product_name,sku,quantity,unit_price,line_total FROM store_order_items WHERE order_id IN ("+marks+") ORDER BY id").bind(...ids).all();
  const grouped={};for(const item of itemRows.results||[]){(grouped[item.order_id]||(grouped[item.order_id]=[])).push(item)}
  const returnRows=await env.PROMO_DB.prepare("SELECT r.id,r.order_id,r.reason,r.status,r.created_at FROM store_returns r WHERE r.order_id IN ("+marks+") ORDER BY r.created_at DESC").bind(...ids).all();const returnByOrder={};for(const row of returnRows.results||[])if(!returnByOrder[row.order_id])returnByOrder[row.order_id]=row;return json({ok:true,customer:{name:orders[0].customer_name,phone:orders[0].phone},orders:orders.map(o=>({...o,items:grouped[o.id]||[],return_request:returnByOrder[o.id]||null}))});
 }
 if(p==="/api/orders/cancel"&&m==="POST"){
  try{await tables(env.PROMO_DB)}catch{return json({error:"Order service unavailable."},503)}
  const b=await body(request),id=Number(b.order_id),phone=String(b.phone||"").trim(),customerName=String(b.customer_name||"").trim();
  if(!Number.isInteger(id)||id<1||!phone||!customerName)return json({error:"অর্ডারের তথ্য সঠিকভাবে দিন।"},400);
  const db=env.PROMO_DB,stamp=now(),order=await db.prepare("SELECT id,status,stock_committed FROM store_orders WHERE id=?1 AND phone=?2 AND LOWER(TRIM(customer_name))=LOWER(TRIM(?3))").bind(id,phone,customerName).first();
  if(!order)return json({error:"এই অর্ডারটি আপনার তথ্যের সঙ্গে মেলেনি।"},404);
  if(order.status!=="pending")return json({error:"শুধু Pending অবস্থায় অর্ডার বাতিল করা যাবে।"},409);
  const changed=await db.prepare("UPDATE store_orders SET status='cancelled',updated_at=?1 WHERE id=?2 AND status='pending' AND phone=?3 AND LOWER(TRIM(customer_name))=LOWER(TRIM(?4))").bind(stamp,id,phone,customerName).run();if(Number(changed.meta?.changes||0)!==1)return json({error:"অর্ডারের অবস্থা বদলে গেছে। আবার Order History দেখুন।"},409);
  if(Number(order.stock_committed)===1){const items=await db.prepare("SELECT product_id,quantity FROM store_order_items WHERE order_id=?1").bind(id).all();const statements=[];for(const item of items.results||[])if(item.product_id){statements.push(db.prepare("UPDATE store_products SET stock=stock+?1,updated_at=?2 WHERE id=?3").bind(Number(item.quantity)||0,stamp,item.product_id));statements.push(db.prepare("INSERT INTO store_stock_movements(product_id,quantity_change,reason,note,created_at) VALUES(?1,?2,'order_cancelled',?3,?4)").bind(item.product_id,Number(item.quantity)||0,String(id),stamp))}if(statements.length)await db.batch(statements)}
  await log(db,"customer_cancelled_order","order",id,"Customer cancelled while pending");return json({ok:true,message:"আপনার Pending অর্ডারটি বাতিল হয়েছে।"});
 }
 if(p==="/api/orders/return"&&m==="POST"){
  try{await tables(env.PROMO_DB)}catch{return json({error:"Order service unavailable."},503)}
  const b=await body(request),id=Number(b.order_id),phone=String(b.phone||"").trim(),customerName=String(b.customer_name||"").trim(),reason=String(b.reason||"").trim().slice(0,1000);
  if(!Number.isInteger(id)||id<1||!phone||!customerName||!reason)return json({error:"অর্ডারের তথ্য ও Return-এর কারণ দিন।"},400);
  const db=env.PROMO_DB,order=await db.prepare("SELECT id,status FROM store_orders WHERE id=?1 AND phone=?2 AND LOWER(TRIM(customer_name))=LOWER(TRIM(?3))").bind(id,phone,customerName).first();
  if(!order)return json({error:"এই অর্ডারটি আপনার তথ্যের সঙ্গে মেলেনি।"},404);
  if(order.status!=="delivered")return json({error:"শুধু Delivered অর্ডারের জন্য Return Request করা যাবে।"},409);
  const existing=await db.prepare("SELECT id,status FROM store_returns WHERE order_id=?1 ORDER BY created_at DESC LIMIT 1").bind(id).first();
  if(existing&&!["rejected","cancelled"].includes(String(existing.status||"").toLowerCase()))return json({error:"এই অর্ডারের Return Request আগে থেকেই রয়েছে।"},409);
  const stamp=now(),created=await db.prepare("INSERT INTO store_returns(order_id,reason,created_at,updated_at) VALUES(?1,?2,?3,?3)").bind(id,reason,stamp).run();
  await log(db,"customer_return_requested","order",id,reason);return json({ok:true,return_id:created.meta?.last_row_id,message:"আপনার Return Request গ্রহণ করা হয়েছে। Admin যাচাই করে পরবর্তী ব্যবস্থা নেবে।"});
 }
 if(p==="/api/orders/status"&&m==="POST"){
  try{await tables(env.PROMO_DB)}catch{return json({error:"Order service unavailable."},503)}
  const b=await body(request),orderNumber=String(b.order_number||"").trim().toUpperCase(),phone=String(b.phone||"").trim(),customerName=String(b.customer_name||"").trim();
  if(orderNumber){if(phone||customerName)return json({error:"Order ID দিয়ে খুঁজলে শুধু Order ID দিন।"},400);const row=await env.PROMO_DB.prepare("SELECT order_number,status,created_at FROM store_orders WHERE UPPER(order_number)=?1 LIMIT 1").bind(orderNumber).first();if(!row)return json({error:"এই Order ID-তে কোনো অর্ডার পাওয়া যায়নি।"},404);return json({ok:true,orders:[row]})}
  if(!phone)return json({error:"Phone Number দিন।"},400);
  let rows;
  if(customerName)rows=await env.PROMO_DB.prepare("SELECT order_number,status,created_at FROM store_orders WHERE phone=?1 AND LOWER(TRIM(customer_name))=LOWER(?2) ORDER BY created_at DESC LIMIT 20").bind(phone,customerName).all();
  else rows=await env.PROMO_DB.prepare("SELECT order_number,status,created_at FROM store_orders WHERE phone=?1 ORDER BY created_at DESC LIMIT 20").bind(phone).all();
  const orders=rows.results||[];if(!orders.length)return json({error:"এই তথ্য দিয়ে কোনো অর্ডার পাওয়া যায়নি। নাম ও ফোন নম্বর ঠিক আছে কি না দেখুন।"},404);return json({ok:true,orders});
 }
 if(p==="/api/orders"&&m==="POST"){
  try{await tables(env.PROMO_DB)}catch{return json({error:"Order service unavailable."},503)}
  const b=await body(request),items=Array.isArray(b.items)?b.items:[],name=String(b.customer_name||"").trim(),phone=String(b.phone||"").trim(),district=String(b.district||"").trim(),address=String(b.address||"").trim();
  if(!name||!phone||!district||!address||!items.length)return json({error:"Customer details and at least one item are required."},400);\n  if(!/^01[0-9]{9}$/.test(phone))return json({error:"সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন, 01 দিয়ে শুরু হতে হবে।"},400);
  const db=env.PROMO_DB,valid=[];let subtotal=0;
  for(const item of items){const id=Number(item.product_id),qty=Number(item.quantity);if(!Number.isInteger(id)||!Number.isInteger(qty)||qty<1||qty>50)return json({error:"Invalid order item."},400);const p=await db.prepare("SELECT id,sku,name,price,stock FROM store_products WHERE id=?1 AND active=1").bind(id).first();if(!p||p.stock<qty)return json({error:"A product is unavailable or has insufficient stock."},409);subtotal+=p.price*qty;valid.push({...p,quantity:qty,line_total:p.price*qty})}
  const code=String(b.promo_code||"").trim().replace(/\\s+/g,"").replace(/^#/,"").toUpperCase();let discount=0,service=5;if(code==="4D5E6F5")discount=Math.round(subtotal*0.05);else if(["1A2B3C","4D5E6F","7G8H9I"].includes(code)){}else if(code){const pr=await db.prepare("SELECT discount,active FROM promo_codes WHERE code=?1").bind(code).first();const used=await db.prepare("SELECT code FROM promo_redemptions WHERE code=?1").bind(code).first();if(!pr||Number(pr.active)!==1||used)return json({error:"Promo code is invalid or has already been redeemed."},400);discount=Math.round(subtotal*Number(pr.discount)/100)}const delivery=Math.max(0,Number(b.delivery_charge)||0)+service,total=subtotal-discount+delivery,stamp=now(),orderNo="UB-"+Date.now().toString(36).toUpperCase();
  try{
   const existing=await db.prepare("SELECT id FROM store_customers WHERE phone=?1").bind(phone).first();let customerId=existing?.id;
   if(customerId)await db.prepare("UPDATE store_customers SET name=?1,email=?2,district=?3,address=?4,updated_at=?5 WHERE id=?6").bind(name,String(b.email||""),district,address,stamp,customerId).run();
   else{const cr=await db.prepare("INSERT INTO store_customers(name,phone,email,district,address,created_at,updated_at) VALUES(?1,?2,?3,?4,?5,?6,?6)").bind(name,phone,String(b.email||""),district,address,stamp).run();customerId=cr.meta?.last_row_id}
   const or=await db.prepare("INSERT INTO store_orders(order_number,customer_id,customer_name,phone,email,district,address,notes,subtotal,discount,delivery_charge,total,promo_code,status,stock_committed,payment_status,created_at,updated_at) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,'pending',0,'unpaid',?14,?14)").bind(orderNo,customerId,name,phone,String(b.email||""),district,address,String(b.notes||""),subtotal,discount,delivery,total,String(b.promo_code||""),stamp).run();const orderId=or.meta?.last_row_id;
   for(const p of valid){await db.prepare("INSERT INTO store_order_items(order_id,product_id,product_name,sku,quantity,unit_price,line_total) VALUES(?1,?2,?3,?4,?5,?6,?7)").bind(orderId,p.id,p.name,p.sku,p.quantity,p.price,p.line_total).run()}
   if(code&&["3A052K","8B074M","2C086R","5D103T","9A157Y"].includes(code))await db.prepare("INSERT INTO promo_redemptions(code,redeemed_at) VALUES(?1,?2)").bind(code,stamp).run();await log(db,"order_created","order",orderId,orderNo);return json({ok:true,order_number:orderNo,order_id:orderId,total});
  }catch{return json({error:"Order could not be saved. Please retry."},503)}
 }
 return null;
}
