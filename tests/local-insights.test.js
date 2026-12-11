'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const local = require('../local-grid-insights.js');
const insights = require('../tpt-grid-insights.js');
globalThis.TPTMetrics = require('../tpt-metrics.js');
const now = Date.UTC(2026, 11, 11, 12);
test('local insights compute sample medians and do not invent golden hours', () => {
  const rows = [10, 20, 30, 40].map((play, i) => ({play, createTime: Math.floor((now - i * 60000) / 1000), caption: '#fyp #Shoes', sound: {id: '123'}}));
  rows.push({play: 99999, createTime: Math.floor(now / 1000), caption: '#shoes', pinned: true});
  const result = local.calculate(rows, {now});
  assert.equal(result.baseline.median, 25);
  assert.equal(result.baseline.n, 4);
  assert.deepEqual(result.heatmap.golden, []);
  assert.equal(result.tagLift.find(x => x.key === '#shoes').n, 4);
  assert.equal(result.tagLift.some(x => x.key === '#fyp'), false);
  assert.equal(result.soundLift[0].lift, 1);
  assert.equal(insights.heatmapModel(result).n, 4);
  assert.equal(insights.liftModel(result, rows).hashtags[0].tag, '#shoes');
});
test('local insights leave sparse and invalid data unavailable rather than guessing', () => {
  const row = {play: 10, createTime: Math.floor(now / 1000), caption: '#x'};
  const result = local.calculate([row, {...row, play: 20}, {play: NaN, createTime: row.createTime}], {now});
  assert.equal(result.baseline, null);
  assert.equal(result.tagLift.length, 0);
  assert.equal(result.heatmap.cells[0].hidden, true);
  assert.equal(result.heatmap.cells[0].median, null);
  assert.equal(result.heatmap.top.length, 0);
});
test('locked insight tabs render local data without a Pro call', () => {
  class El {
    constructor(tag, props = {}) { this.tag = tag; this.props = props || {}; this.children = []; this.hidden = !!props?.hidden; this.textContent = props?.text || ''; this.listeners = {}; }
    append(...nodes) { this.children.push(...nodes.flat().filter(x => x != null && x !== false)); }
    prepend(...nodes) { this.children.unshift(...nodes.flat().filter(x => x != null && x !== false)); }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
    addEventListener(type, fn) {this.listeners[type] = fn;}
    setAttribute() {}
  }
  const h = (tag, props, ...children) => {const e = new El(tag, props); e.append(...children); return e;};
  globalThis.TPTUI = {h, emptyState: ({body}) => h('p', {text: body}), bars: () => h('div', {text: 'LOCAL_BARS'}), heatGrid: () => h('div', {text: 'LOCAL_HEAT'})};
  const f = {format: String}, fmt = {locale: 'en', number: f, count: f, date: f, multiple: f, weekday: f, weekdayLong: f};
  let remote = 0;
  const component = insights.create({formatters: () => fmt, client: () => ({insights: () => {remote++; throw Error('unexpected');}})});
  const rows = [10, 20, 30].map((play, i) => ({id: String(i), play, createTime: Math.floor((Date.now() - i * 60000) / 1000), caption: '#topic'}));
  const collect = n => typeof n === 'object' && n ? [n, ...(n.children || []).flatMap(collect)] : [];
  for (const tab of ['uploads', 'timing', 'lift']) {
    component.render(tab, rows, Date.now(), '', {access: 'locked', verify: false});
    const nodes = collect(component.panels[tab]);
    assert.ok(nodes.some(n => n.textContent.includes('Local analysis')));
    if (tab === 'uploads') assert.ok(nodes.some(n => n.textContent === 'LOCAL_BARS'));
    if (tab === 'timing') assert.ok(nodes.some(n => n.textContent === 'LOCAL_HEAT'));
    if (tab === 'lift') assert.ok(nodes.some(n => n.textContent.includes('#topic')));
  }
  assert.equal(remote, 0);
});
