'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const actions = require('../tpt-card-actions.js');
test('batch actions can run locally without a Pro client', async () => {
  const registered = {};
  const grid = {onPass() {}, registerBatchAction(action) {registered[action.key] = action;}, schedule() {}};
  const win = {TPTGrid: grid, TPTPlatforms: {}, document: {}, location: {href: 'https://www.tiktok.com/'}, addEventListener() {}, setTimeout, chrome: {storage: {onChanged: {addListener() {}}, sync: {get(defaults, cb) {cb(defaults);}}}}};
  actions.start(win);
  for (const name of ['downloadVideo', 'downloadSound', 'saveLibrary']) {
    assert.ok(registered[name]);
    const result = await registered[name].run([], {});
    assert.equal(result.done, 0);
    assert.equal(result.skipped, 0);
    assert.notEqual(result.message, 'Batch actions need a Pro plan.');
  }
});
