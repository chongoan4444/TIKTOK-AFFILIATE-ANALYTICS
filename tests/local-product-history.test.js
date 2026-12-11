'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const hub = require('../affiliate-panel.js');
const metrics = require('../tpt-metrics.js');
const exact = value => ({value, low: value, high: value, precision:'exact'});
const snap = (ts, sold, price = 100) => ({ts, sold, price:{value:price,currency:'VND'}});
const older = snap(1700000000000, exact(100)), latest = snap(1700086400000, exact(120), 110);
const item = {id:'12345678901', key:'tiktok:12345678901', url:'https://www.tiktok.com/view/product/12345678901', name:'Actual', previous:older, latest, series:[older,latest], commission:{rate:10,price:100}, snapshotCount:2};
test('saved product snapshots yield conservative local deltas', () => {
  assert.deepEqual(hub.localProductChange(item), {soldDelta:{low:20, high:20},priceDelta:10,spanH:24});
  const rounded = {...item,previous:snap(older.ts,{value:100,low:95,high:104,precision:'rounded'}),latest:snap(latest.ts,{value:120,low:115,high:124,precision:'rounded'})};
  assert.deepEqual(hub.localProductChange(rounded).soldDelta, {low:11,high:29});
  assert.equal(hub.localProductChange({...item,latest:snap(latest.ts,exact(90),100)}).soldDelta, null);
  assert.equal(hub.localProductChange({...item,latest:{...latest,price:{value:20,currency:'USD'}}}).priceDelta, null);
  assert.equal(hub.localProductChange({...item,previous:{...older,ts:latest.ts}}), null);
});
test('local product CSV includes estimated rate and income without a Pro request', () => {
  const csv = hub.productsCsv([item], {access:'locked',metrics});
  assert.equal(csv.rows[0][11],20);
  assert.equal(csv.rows[0][13],20);
  assert.equal(csv.rows[0][19],200);
});
test('free product list displays history estimates without remote changes', () => {
  class E {constructor(tag,p={}){this.tag=tag;this.p=p||{};this.children=[];this.textContent=p?.text||'';this.isConnected=true;} append(...c){this.children.push(...c.flat().filter(Boolean));} appendChild(c){this.append(c);} replaceChildren(...c){this.children=[];this.append(...c);} addEventListener(){} }
  const h=(t,p,...c)=>{const e=new E(t,p);e.append(...c);return e;};const all=e=>[e,...e.children.flatMap(all)];
  const root=new E('div'),f={format:String};let requests=0;
  hub.renderProducts(root,[item],{access:'locked',language:'en',ui:{h,sparkline:()=>h('svg')},metrics,formatters:{locale:'en',number:f,decimal:f},t:(key,args)=>key==='cardSignalPerDay'?`${args.value}/day`:key,tab:{},client:{changes:()=>{requests++}},untrack(){}});
  const nodes=all(root);
  assert.ok(nodes.some(x=>x.textContent.includes('+20')));
  assert.ok(nodes.some(x=>x.textContent==='20/day'));
  assert.ok(nodes.some(x=>x.textContent.includes('public totals')));
  assert.equal(requests,0);
});
