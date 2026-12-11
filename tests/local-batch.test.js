'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const batch = require('../creator-batch-worker.js');

function setup(plan = 'free') {
  const lists = new Map();
  const store = {
    async listJobs() { return []; },
    async listScanLists() { return [...lists.values()]; },
    async getScanList(id) { return lists.get(id); },
    async putScanList(list) { lists.set(list.listId, list); return list; },
  };
  const chrome = { runtime: { id: 'test', getURL: p => 'chrome-extension://test/' + p, sendMessage: async () => {} }, storage: {session: {get: async () => ({}), set: async () => {}}} };
  const platforms = {
    platformForUrl(url) { return /^https:\/\/www\.tiktok\.com\//.test(url) ? 'tiktok' : null; },
    videoId() { return ''; },
    profileId(url) { return /\/@([\w.]+)/.exec(url)?.[1] || ''; },
  };
  const service = batch.createService({store, chrome, platforms, creator: {}, planOf: async () => plan, trustedSender: sender => sender?.id === 'test', uuid: () => 'list-1'});
  const sender = {id: 'test', url: 'chrome-extension://test/creator-panel.html'};
  return {service, sender};
}
const channels = n => Array.from({length: n}, (_, i) => `channel${i}`);

test('local lists allow up to 50 channels without altering plan status', async () => {
  assert.equal(batch.planKey({signedIn: false, plan: 'free'}), 'free');
  const {service, sender} = setup();
  const result = await service.handle({type: 'TPT_BATCH_LIST_SAVE', name: 'test', channels: channels(50)}, sender);
  assert.equal(result.limit, 50);
  assert.equal(result.list.channels.length, 50);
  await assert.rejects(service.handle({type: 'TPT_BATCH_LIST_SAVE', name: 'test', channels: channels(51)}, sender), e => e.code === 'limit' && e.limit === 50);
});

test('adding channels to a watch list enforces the same local limit', async () => {
  const {service, sender} = setup();
  const result = await service.handle({type: 'TPT_BATCH_LIST_ADD', newListName: 'test', channels: channels(51)}, sender);
  assert.equal(result.added, 50);
  assert.equal(result.skipped, 1);
  assert.equal(result.full, true);
  await assert.rejects(service.handle({type: 'TPT_BATCH_LIST_ADD', newListName: 'private', channels: channels(1)}, {...sender, tab: {incognito: true}}), e => e.code === 'incognito');
});
