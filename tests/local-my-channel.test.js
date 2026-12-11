'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const mine = require('../tpt-my-channel.js');
class Elem {
  constructor(tag, props = {}) {this.tag = tag; this.props = props || {}; this.children = []; this.listeners = {}; this.isConnected = true; this.style = {}; this.value = props.attrs?.value || ''; this.textContent = props.text || '';}
  append(...nodes) {this.children.push(...nodes.flat().filter(Boolean));}
  replaceChildren(...nodes) {this.children = []; this.append(...nodes);}
  addEventListener(name, fn) {this.listeners[name] = fn;}
  setAttribute() {}
  querySelector() {return null;}
}
const h = (tag, props, ...children) => {const e = new Elem(tag, props); e.append(...children); return e;};
const all = n => [n, ...n.children.flatMap(all)];
test('free users can select and save a tracked channel and goals locally without remote change data', async () => {
  const root = new Elem('main');
  const row = {key: 'tiktok:person', id: 'person', latest: {followers: 100, followersExact: true, ts: Date.now(), sample: {median: 50, postsWeekly: 3}}, snapshotCount: 1};
  let settings = {key: '', goals: {followers: null, postsWeekly: null}}, remote = 0;
  const fmt = {format: String};
  const send = async req => req.action === 'get' ? {ok: true, settings} : (settings = req.settings, {ok: true, settings});
  mine.mount(root, [row], {h, t: x => x, ui: {emptyState: () => h('p')}, formatters: {locale: 'en', count: fmt, number: fmt, decimal: fmt}, access: 'locked', now: Date.now(), send, storage: {}, channelModel: mine.channelModel, openReport() {}, change: {comparable: () => false, fill: () => {remote++;}}});
  await new Promise(resolve => setImmediate(resolve));
  const select = all(root).find(e => e.tag === 'select'); select.value = row.key;
  await all(root).find(e => e.tag === 'button' && e.textContent === 'myChannelPickSave').listeners.click();
  assert.equal(settings.key, row.key);
  assert.ok(all(root).some(e => e.textContent === '@person'));
  const goal = all(root).find(e => e.tag === 'input' && e.props.attrs.id === 'mine-goal-followers');
  goal.value = '250'; await goal.listeners.change();
  assert.equal(settings.goals.followers, 250);
  assert.equal(remote, 0);
});
