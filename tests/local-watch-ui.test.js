'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const watch = require('../tpt-watch-videos.js');
function node(tag, props = {}, ...children) {
  return {tag, props: props || {}, children: children.flat().filter(Boolean), listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; }};
}
function all(root) { return [root, ...(root.children || []).flatMap(all)]; }
test('free users see local tracked videos, growth and add form without calling Pro', async () => {
  let requests = 0, added = null;
  const root = {replaceChildren(...children) { this.children = children; }, isConnected: true};
  const f = {format: String};
  const ctx = {
    h: node, t: (key, vars) => key + (vars?.n != null ? ':' + vars.n : ''),
    formatters: {count: f, number: f, dateTime: f},
    access: 'locked', ui: {sparkline: () => node('svg')},
    metrics: {recentVelocity: () => ({perHour: 10})},
    tracking: {track: async (...args) => {added = args; return {ok: true, results: [{created: true}]};}},
    platforms: {platformForUrl: () => 'tiktok', videoId: () => '123456789', profileId: () => 'test'},
    client: {grid: () => {requests++; return Promise.resolve({ok: true});}},
    untrack: () => {},
  };
  const row = {id: '123456789', key: 'tiktok:123456789', caption: 'real video', url: 'https://www.tiktok.com/@test/video/123456789', latest: {views: 120, exact: true}, series: [{ts: 1, views: 20}, {ts: 3600001, views: 120}]};
  watch.mount(root, [row], ctx);
  const nodes = all(root);
  assert.ok(nodes.some(n => n.props?.text === 'real video'));
  assert.ok(nodes.some(n => String(n.props?.text).startsWith('watchPerHour')));
  assert.ok(!nodes.some(n => n.props?.text === 'watchLocked'));
  const form = nodes.find(n => n.tag === 'form');
  assert.ok(form);
  const input = all(form).find(n => n.tag === 'input');
  input.value = row.url;
  await form.listeners.submit({preventDefault() {}});
  assert.equal(added?.[0], 'video');
  assert.equal(requests, 0);
});
