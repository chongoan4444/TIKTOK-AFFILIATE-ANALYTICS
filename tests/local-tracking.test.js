'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createService } = require('../affiliate-worker.js');
const tracking = require('../tpt-tracking.js');

function setup() {
  const data = {};
  const records = new Map();
  const snapshots = [];
  const local = {
    async get(keys) { return Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map(k => [k, data[k]])); },
    async set(values) { Object.assign(data, values); },
    async remove(key) { delete data[key]; },
  };
  const chrome = { storage: { local }, runtime: { id: 'test', getURL: p => 'chrome-extension://test/' + p, sendMessage: async () => {} } };
  const store = {
    async putTracked(kind, record) { records.set(record.key, record); return {created: true}; },
    async putSnapshot(kind, snapshot) { snapshots.push(snapshot); return {merged: false}; },
    async importTracking() { return {tracked: 0, snapshots: 0, skipped: 0}; },
  };
  const service = createService({store, chrome, platforms: {platformForUrl: url => /^https:\/\/www\.tiktok\.com\//.test(url || '') ? 'tiktok' : null}, trustedSender: () => true, pro: () => ({status: async () => ({signedIn: false, plan: 'free'})})});
  const sender = {id: 'test', url: 'https://www.tiktok.com/@x', tab: {url: 'https://www.tiktok.com/@x'}};
  const msg = {type: 'TPT_TRACK_ADD', kind: 'channel', source: 'channel-summary', entries: [{item: {id: 'example'}}]};
  return {data, records, snapshots, service, sender, msg, chrome};
}

test('local tracking requires consent but not a paid account', async () => {
  const {data, records, service, sender, msg} = setup();
  assert.equal((await service.handle(msg, sender)).code, 'consent-required');
  data.tpt_tracking_consent = {version: 1, acceptedAt: Date.now()};
  assert.equal((await service.handle(msg, sender)).ok, true);
  assert.equal(records.has('tiktok:example'), true);
  assert.equal((await service.handle(msg, {...sender, tab: {...sender.tab, incognito: true}})).code, 'incognito');
  assert.equal((await service.handle(msg, {...sender, tab: {url: 'https://example.com/'}})).code, 'untrusted');
});

test('snapshot still respects network and consent controls', async () => {
  const {data, snapshots, service, sender} = setup();
  const msg = {type: 'TPT_TRACK_SNAPSHOT', kind: 'video', key: 'tiktok:123456789', snapshot: {source: 'grid', observedAt: Date.now(), views: 12}};
  data.tpt_feature_flags = {enableNetworkHook: false};
  assert.equal((await service.handle(msg, sender)).code, 'network-off');
  data.tpt_feature_flags.enableNetworkHook = true;
  assert.equal((await service.handle(msg, sender)).code, 'consent-required');
  data.tpt_tracking_consent = {version: 1, acceptedAt: Date.now()};
  assert.equal((await service.handle(msg, sender)).ok, true);
  assert.equal(snapshots.length, 1);
});

test('tracking client sends local requests without requiring Pro status', async () => {
  let sent;
  const window = {location: {href: 'https://www.tiktok.com/'}, chrome: {runtime: {getURL: () => 'chrome-extension://test/', sendMessage(message, callback) {sent = message; callback({ok: true});}}, storage: {onChanged: {addListener() {}}}}};
  const client = tracking.create(window);
  assert.equal((await client.track('channel', [{item: {id: 'example'}}], {source: 'channel-summary'})).ok, true);
  assert.equal(sent.type, 'TPT_TRACK_ADD');
});
