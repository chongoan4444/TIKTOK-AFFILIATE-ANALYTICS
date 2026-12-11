'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const products = require('../tpt-grid-products.js');
function node(tag, props = {}, ...children) {
  return {tag, props: props || {}, children: children.flat().filter(Boolean), listeners: {}, isConnected: false,
    addEventListener(type, fn) {this.listeners[type] = fn;}, append(...items) {this.children.push(...items.flat().filter(Boolean));},
    replaceChildren(...items) {this.children = items.flat().filter(Boolean);}, querySelector() {return null;}};
}
const all = e => [e, ...(e.children || []).flatMap(all)];
test('free users can see locally aggregated products without paid lookup', async () => {
  let lookups = 0;
  const f = {format: String};
  const comp = products.create({win: {}, h: node, tr: (key, fallback) => fallback, formatters: () => ({number: f, count: f, date: f, locale: 'en'}), client: () => ({status: async () => ({plan: 'free'}), products: () => {lookups++;}})});
  comp.render([{id: '1', play: 100, products: [{id: '12345678901', title: 'Real product', url: 'https://www.tiktok.com/view/product/12345678901'}]}], 'locked', '');
  await new Promise(resolve => setImmediate(resolve));
  const nodes = all(comp.panel);
  assert.ok(nodes.some(e => e.props?.text === 'Real product'));
  assert.equal(lookups, 0);
});
