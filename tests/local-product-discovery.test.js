'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const discovery = require('../local-product-discovery.js');
const now = Date.UTC(2026, 11, 11);
const video = (id, products, extra = {}) => ({videoId: id, platform: 'tiktok', accountId: 'creator', createdAt: Math.floor(now / 1000) - 60, stats: {views: 100}, products: products.map(productId => ({productId, name: 'Real product'})), ...extra});
test('ranking counts distinct observed videos and does not invent sales', () => {
  const a = '12345678901', b = '12345678902';
  const rows = [video('v1', [a, a, b]), video('v1', [a]), video('v2', [a], {accountId: 'other', stats: {}}), video('old', [b], {createdAt: (now - 8 * 86400000) / 1000}), video('future', [b], {createdAt: (now + 60000) / 1000})];
  const result = discovery.aggregate(rows, {now});
  assert.equal(result.videos, 2);
  assert.equal(result.products[0].id, a);
  assert.equal(result.products[0].videos, 2);
  assert.equal(result.products[0].views, 100);
  assert.equal(result.products[0].viewSamples, 1);
  assert.equal(result.products[0].channels, 2);
  assert.equal('sales' in result.products[0], false);
});
test('empty and invalid data do not produce sample products', () => {
  const result = discovery.aggregate([video('1', ['bad-id']), video('2', ['12345678901'], {createdAt: null})], {now});
  assert.equal(result.products.length, 0);
});
test('render labels the limited sample and uses a validated product link', () => {
  function h(tag, props, ...children) {return {tag, props, children, append(...nodes) {this.children.push(...nodes)}};}
  const panel = {replaceChildren(...nodes) {this.children = nodes;}};
  discovery.render(panel, {h, items: [video('v1', ['12345678901'])], now, locale: 'vi'});
  const all = node => [node, ...(node.children || []).flatMap(all)];
  const nodes = all(panel);
  assert.ok(nodes.some(node => node.props?.text?.includes('không phải bảng sản phẩm win')));
  assert.ok(nodes.some(node => node.props?.attrs?.href === 'https://www.tiktok.com/view/product/12345678901'));
});
