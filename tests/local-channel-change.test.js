'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const hub = require('../affiliate-panel.js');
const row = (old, latest, oldExact = true, newExact = true) => ({key:'tiktok:a', id:'a', previous:{ts:1000,followers:old,followersExact:oldExact}, latest:{ts:3601000,followers:latest,followersExact:newExact}});
test('compute follower changes directly from stored snapshots including decreases and approximate counts', () => {
  assert.deepEqual(hub.localChannelChange(row(100,120)), {followersDelta:20,spanH:1,approximate:false});
  assert.deepEqual(hub.localChannelChange(row(100,90,false,true)), {followersDelta:-10,spanH:1,approximate:true});
  assert.equal(hub.localChannelChange(row(null,100)), null);
  assert.equal(hub.localChannelChange({...row(1,2), latest:{ts:1000,followers:2}}), null);
});
test('channel CSV includes local follower change without Pro', () => {
  const data = hub.channelsCsv([row(100,120)], {access:'locked'});
  assert.equal(data.rows[0][4], 20);
  assert.equal(data.rows[0][5], 0.04);
});
