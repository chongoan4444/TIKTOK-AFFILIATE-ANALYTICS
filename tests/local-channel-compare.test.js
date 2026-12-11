'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {renderChannels} = require('../affiliate-panel.js');
class Elem {
  constructor(tag, props = {}) {this.tag = tag; this.props = props || {}; this.children = []; this.listeners = {}; this.dataset = props.dataset || {}; this.isConnected = true; this.textContent = props.text || ''; this.value = props.attrs?.value || ''; this.checked = false;}
  append(...c) {this.children.push(...c.flat().filter(Boolean));}
  appendChild(c) {this.append(c); return c;}
  replaceChildren(...c) {this.children = []; this.append(...c);}
  addEventListener(type, fn) {this.listeners[type] = fn;}
  setAttribute() {}
  querySelector() {return null;}
  focus() {}
}
const h = (tag, props, ...children) => {const e = new Elem(tag, props); e.append(...children); return e;};
const all = e => [e, ...e.children.flatMap(all)];
test('free user can compare locally stored channel snapshots without remote metrics', () => {
  let remote = 0;
  const root = new Elem('main'), fmt = {format: String};
  const ctx = {access: 'locked', ui: {h, sparkline: () => h('svg'), emptyState: () => h('p')}, t: key => key,
    formatters: {locale: 'en', count: fmt, number: fmt, decimal: fmt, date: fmt, dateTime: fmt}, now: Date.now(),
    client: {channelChanges: () => {remote++;}}, tab: {}, untrack() {}, watchList() {}};
  const rows = ['alpha', 'beta'].map((id, i) => ({key: `tiktok:${id}`, id, url: `https://www.tiktok.com/@${id}`, latest: {ts: 1000 + i, followers: 10 + i, sample: {n: 1, median: 100 + i}}, snapshotCount: 1}));
  renderChannels(root, rows, ctx);
  const nodes = all(root), boxes = nodes.filter(e => e.tag === 'input' && e.props.attrs?.type === 'checkbox');
  assert.equal(boxes.length, 2);
  for (const box of boxes) {assert.equal(box.disabled, false); box.checked = true; box.listeners.change();}
  const button = nodes.find(e => e.props.className === 'watchlist-compare');
  assert.equal(button.disabled, false);
  button.listeners.click();
  assert.ok(all(root).some(e => e.props.className === 'watchlist-compare-view'));
  assert.equal(remote, 0);
});
test('free user sees local follower change and can sort by change without remote metrics', () => {
  let remote = 0;
  const root = new Elem('main'), fmt = {format: String};
  const ctx = {access: 'locked', ui: {h, sparkline: () => h('svg'), emptyState: () => h('p')}, t: key => key,
    formatters: {locale: 'en', count: fmt, number: fmt, decimal: fmt, date: fmt, dateTime: fmt}, now: Date.now(),
    client: {channelChanges: () => {remote++;}}, tab: {}, untrack() {}, watchList() {}};
  const rows = [{key: 'tiktok:gamma', id: 'gamma', previous: {ts: 1000, followers: 100, followersExact: true}, latest: {ts: 3601000, followers: 125, followersExact: true}, snapshotCount: 2}];
  renderChannels(root, rows, ctx);
  const nodes = all(root);
  assert.ok(nodes.some(e => e.props.className?.includes('watchlist-change') && e.textContent.includes('+25')));
  assert.ok(nodes.some(e => e.tag === 'option' && e.props.attrs?.value === 'change'));
  assert.equal(remote, 0);
});
