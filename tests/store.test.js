import test from "node:test";
import assert from "node:assert/strict";
import {link,newProduct,load,active,removeProduct,merge,progress} from "../js/store.js";
import {I18N,PHD,EX,EXAMPLE} from "../js/content.js";

test("first visit starts with the example product",()=>{
  const d=load(null,()=>newProduct(EXAMPLE("tr")));
  assert.equal(d.products.length,1);assert.ok(active(d).meta.name);assert.ok(!d.broken);
});
test("products keep their data apart after saving and loading",()=>{
  const a=newProduct({meta:{name:"A"},steps:{p1s1:{done:true}}}),b=newProduct({meta:{name:"B"}});
  const d=load(JSON.stringify({active:b.id,products:[a,b]}),()=>newProduct());
  assert.equal(active(d).meta.name,"B");assert.deepEqual(active(d).steps,{});assert.equal(d.products[0].steps.p1s1.done,true);
});
test("unreadable data is marked, so the page can keep a copy",()=>{
  assert.ok(load("{oops",()=>newProduct()).broken);assert.ok(load("{}",()=>newProduct()).broken);
});
test("deleting the last product leaves an empty one",()=>{
  const d=load(null,()=>newProduct({meta:{name:"A"}}));removeProduct(d,d.active);
  assert.equal(d.products.length,1);assert.equal(active(d).meta.name,"");assert.equal(active(d).id,d.active);
});
test("loading a backup never overwrites a product",()=>{
  const d=load(null,()=>newProduct({meta:{name:"new"}})),old={products:[{id:d.active,meta:{name:"old"}}]};
  assert.equal(merge(d,old),1);assert.deepEqual(d.products.map(p=>p.meta.name),["new","old"]);assert.notEqual(d.products[0].id,d.products[1].id);
  assert.throws(()=>merge(d,{}));
});
test("wrong fields from a file are dropped",()=>{
  const p=newProduct({meta:{name:5,date:"soon"},steps:{evil:{done:true}},custom:[null,{ph:"p9",t:"x"}],notes:"no"});
  assert.equal(p.meta.name,"");assert.equal(p.meta.date,"");assert.deepEqual(p.steps,{});assert.equal(p.custom.length,0);assert.deepEqual(p.notes,[]);
});
test("only web addresses become links",()=>{
  assert.equal(link("example.com/a"),"https://example.com/a");assert.equal(link("http://x.de"),"http://x.de");
  for(const bad of ["javascript:alert(1)","data:text/html,x","",null,"https:// a"])assert.equal(link(bad),"");
});
test("progress counts own steps too",()=>{
  const n=PHD.flatMap(p=>p.s).length,p=newProduct({steps:{p1s1:{done:true}},custom:[{ph:"p1",t:"x",done:true}]});
  assert.equal(progress(p,PHD),Math.round(2/(n+1)*100));
});
test("steps saved in a removed phase do not change the progress",()=>{
  const p=newProduct({steps:{p7s1:{done:true}},custom:[{ph:"p7",t:"x",done:true}]});
  assert.equal(progress(p,PHD),0);assert.equal(p.custom.length,1);
});
test("Turkish and German have the same texts",()=>{
  assert.deepEqual(Object.keys(I18N.tr).sort(),Object.keys(I18N.de).sort());
  for(const p of PHD)for(const s of p.s)assert.equal(s.length,2);
  for(const e of EX)assert.equal(e[1].length,2);
});
