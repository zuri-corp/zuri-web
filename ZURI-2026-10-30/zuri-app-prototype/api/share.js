import config from '../src/data/publicBackend.json' with {type:'json'};
const kinds=new Set(['space','society','event','ping','channel']);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const escape=value=>String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function loadPublic(id,kind,fetcher=fetch){
 if(!uuid.test(id)||!kinds.has(kind))return null;
 const params=new URLSearchParams({select:'id,kind,title,description,visibility,status,starts_at,details',id:'eq.'+id,kind:'eq.'+kind,visibility:'eq.public',status:'eq.published',limit:'1'});
 const response=await fetcher(config.url+'/rest/v1/zuri_entities?'+params,{headers:{apikey:config.publishableKey,Authorization:'Bearer '+config.publishableKey},signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw new Error('Public information unavailable');
 const rows=await response.json();const row=Array.isArray(rows)?rows[0]:null;
 return row&&row.id===id&&row.kind===kind&&row.visibility==='public'&&row.status==='published'?row:null;
}
export function renderPublic(row,origin){
 const title=escape(row.title),kind=escape(row.kind),desc=escape(String(row.description||'').slice(0,400)),location=escape(String(row.details?.location||'').slice(0,200));
 const urls={space:'aura/spaces',society:'aura/societies',event:'motion/events',ping:'motion/pings',channel:'rizz/channels'};
 const href=origin+'/#/'+urls[row.kind]+'?kind='+encodeURIComponent(row.kind)+'&id='+encodeURIComponent(row.id);
 const canonical=origin+'/share?kind='+encodeURIComponent(row.kind)+'&id='+encodeURIComponent(row.id);
 const date=row.starts_at&&!Number.isNaN(Date.parse(row.starts_at))?escape(new Date(row.starts_at).toLocaleString('en-UG',{dateStyle:'full',timeStyle:'short',timeZone:'Africa/Kampala'})+' EAT'):'';
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · ZURI</title><meta name="description" content="${desc}"><meta property="og:type" content="website"><meta property="og:title" content="${title} · ZURI"><meta property="og:description" content="${desc}"><meta property="og:url" content="${escape(canonical)}"><meta property="og:image" content="${origin}/icon.svg"><meta name="twitter:card" content="summary"><style> *{box-sizing:border-box}body{margin:0;min-height:100vh;background:#090d1a;color:#fff;font-family:system-ui,sans-serif}main{max-width:580px;margin:auto;padding:24px}header{color:#b8adff;font-weight:800;letter-spacing:.14em}.card{margin:48px 0 20px;padding:32px 26px;border:1px solid #a991ff44;border-radius:28px;background:radial-gradient(circle at 85% 10%,#a035c877,transparent 45%),linear-gradient(135deg,#103b42,#211836 70%,#101420);box-shadow:0 20px 60px #0006}.tag{font-size:12px;text-transform:uppercase;letter-spacing:.14em;color:#bfe8e9}h1{font-size:clamp(32px,9vw,52px);line-height:1.04;overflow-wrap:anywhere}p{line-height:1.6;color:#eee9f6;white-space:pre-wrap;overflow-wrap:anywhere}.fact{color:#9ee5e5}a{display:inline-block;background:#d7c4ff;color:#21143e;padding:14px 22px;border-radius:14px;font-weight:700;text-decoration:none}footer{font-size:13px;color:#9f9bad}</style></head><body><main><header>✦ ZURI</header><section class="card"><span class="tag">${kind} · Public</span><h1>${title}</h1>${desc?`<p>${desc}</p>`:''}${date?`<p class="fact">◷ ${date}</p>`:''}${location?`<p class="fact">⌖ ${location}</p>`:''}<a href="${escape(href)}">Open in ZURI ↗</a></section><footer>Your world, connected ✦</footer></main></body></html>`;
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const kind=typeof req.query.kind==='string'?req.query.kind:'',id=typeof req.query.id==='string'?req.query.id:'';
 try{const row=await loadPublic(id,kind);if(!row){res.status(404).send('This ZURI page is unavailable.');return;}res.setHeader('Content-Type','text/html; charset=utf-8');res.status(200).send(renderPublic(row,'https://zuri-app-prototype.vercel.app'));}catch{res.status(503).send('This ZURI page is temporarily unavailable.');}
}
