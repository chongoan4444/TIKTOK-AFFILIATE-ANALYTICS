'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {proLine} = require('../affiliate-panel.js');
test('free and offline states do not falsely claim local tracking requires Pro', () => {
  for (const state of ['locked', 'offline', 'paused', 'pro']) assert.equal(proLine(state), null);
});
test('real remote busy and daily limit errors remain visible', () => {
  assert.equal(proLine('locked', {state: 'busy', retryAfter: 30}).key, 'trackingProBusy');
  assert.equal(proLine('pro', {state: 'daily-limit', retryAfter: 3600}).key, 'proDailyLimit');
});
