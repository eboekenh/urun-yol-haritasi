// Data layer without any page access, so it can be tested with Node.
// Shape: {v:1, active:"id", products:[{id, meta, steps, custom, notes, links}]}
export const KEY="urunYolHaritasi.v1";
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

const str=(v,max=5000)=>typeof v==="string"?v.slice(0,max):"";
const num=v=>Number.isFinite(v)?v:0;
const arr=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==="object"):[];
const obj=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
// Only web addresses become links; "example.com" is completed to https.
export const link=v=>{const u=str(v,500).trim();if(!u)return "";const full=/^[a-z][a-z\d+.-]*:/i.test(u)?u:"https://"+u;return /^https?:\/\/[^\s/]+/i.test(full)?full:""};
const status=s=>({done:!!s.done,doing:!!s.doing&&!s.done,at:num(s.at),note:str(s.note)});

// Every product goes through here, also one from a backup file, so the page can trust its fields.
export function newProduct(p={}){
  const m=obj(p.meta),steps={};
  for(const [k,s] of Object.entries(obj(p.steps)))if(/^p[1-7]s\d+$/.test(k))steps[k]=status(obj(s));
  return {id:str(p.id,40)||uid(),
    meta:{name:str(m.name,80),pitch:str(m.pitch),roles:str(m.roles),split:str(m.split),date:/^\d{4}-\d\d-\d\d$/.test(m.date)?m.date:"",demo:link(m.demo),repo:link(m.repo)},
    steps,
    custom:arr(p.custom).filter(c=>/^p[1-7]$/.test(c.ph)).map(c=>({id:str(c.id,40)||uid(),ph:c.ph,t:str(c.t,300),ts:num(c.ts),...status(c)})),
    notes:arr(p.notes).map(n=>({id:str(n.id,40)||uid(),text:str(n.text,20000),tag:str(n.tag,20),ts:num(n.ts)||Date.now(),...(n.editedAt?{editedAt:num(n.editedAt)}:{})})),
    links:arr(p.links).map(l=>({id:str(l.id,40)||uid(),title:str(l.title,300),url:str(l.url,2000),note:str(l.note),ts:num(l.ts)}))};
}

export function load(raw,first){
  let d=null,broken=false;
  if(raw)try{d=JSON.parse(raw)}catch(e){broken=true}
  const products=arr(d?.products).map(newProduct);
  if(raw&&!broken&&!Array.isArray(d?.products))broken=true;
  if(!products.length)products.push(first());
  const data={v:1,active:products.some(p=>p.id===d?.active)?d.active:products[0].id,products};
  if(broken)data.broken=true;
  return data;
}

export const active=d=>d.products.find(p=>p.id===d.active)||d.products[0];

// There is always at least one product, so the page never has nothing to show.
export function removeProduct(d,id){
  d.products=d.products.filter(p=>p.id!==id);
  if(!d.products.length)d.products.push(newProduct());
  if(!d.products.some(p=>p.id===d.active))d.active=d.products[0].id;
}

// Adds the products of a backup. A product that already exists here is kept and the backup is added beside it.
export function merge(d,backup){
  const list=arr(backup?.products);
  if(!list.length)throw new Error("no products");
  for(const raw of list){const p=newProduct(raw);if(d.products.some(x=>x.id===p.id))p.id=uid();d.products.push(p)}
  return list.length;
}

export function progress(p,phases){
  const ids=phases.flatMap(f=>f.s.map((_,i)=>`${f.id}s${i+1}`));
  // Own steps saved in a phase that no longer exists stay in the data but do not count.
  const own=p.custom.filter(c=>phases.some(f=>f.id===c.ph));
  const all=ids.length+own.length,done=ids.filter(i=>p.steps[i]?.done).length+own.filter(c=>c.done).length;
  return all?Math.round(done/all*100):0;
}
