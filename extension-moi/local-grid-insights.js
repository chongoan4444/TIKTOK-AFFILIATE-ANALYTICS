(function (root) {
  'use strict';
  const generic = new Set(['#fyp', '#foryou', '#foryoupage', '#xuhuong', '#xuhuongtiktok', '#viral']);
  const finite = n => typeof n === 'number' && Number.isFinite(n);
  function median(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    if (!sorted.length) return null;
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }
  function calculate(rows, {blockHours = 3, hideGeneric = true, now = Date.now()} = {}) {
    const hours = blockHours === 1 ? 1 : 3;
    const valid = (Array.isArray(rows) ? rows : []).filter(row => row && !row.pinned && finite(row.play) && row.play >= 0 && finite(row.createTime) && row.createTime >= 1e9 && row.createTime * 1000 <= now + 86400000);
    const buckets = new Map(), tags = new Map(), sounds = new Map();
    const add = (map, key, value) => { if (!map.has(key)) map.set(key, []); map.get(key).push(value); };
    for (const row of valid) {
      const date = new Date(row.createTime * 1000);
      add(buckets, `${(date.getDay() + 6) % 7}:${Math.floor(date.getHours() / hours)}`, row.play);
      const rowTags = Array.isArray(row.hashtags) ? row.hashtags : (String(row.caption || row.desc || '').match(/#[\p{L}\p{M}\p{N}_]+/gu) || []);
      for (const tag of new Set(rowTags.filter(x => typeof x === 'string').map(x => x.toLowerCase()))) {
        if (tag && !(hideGeneric && generic.has(tag))) add(tags, tag, row.play);
      }
      const sound = row.sound?.id ?? row.musicId;
      if (sound != null && String(sound)) add(sounds, String(sound), row.play);
    }
    const baselineMedian = median(valid.map(x => x.play));
    const baseline = valid.length >= 3 && baselineMedian > 0 ? {n: valid.length, median: baselineMedian} : null;
    const lift = map => !baseline ? [] : [...map].filter(([, values]) => values.length >= 3).map(([key, values]) => ({key, n: values.length, median: median(values), lift: median(values) / baseline.median}));
    const cells = [...buckets].map(([key, values]) => {
      const [day, block] = key.split(':').map(Number), value = median(values), hidden = values.length < 3;
      return {day, block, n: values.length, median: hidden ? null : value, hidden, level: null};
    });
    const visible = cells.filter(cell => !cell.hidden);
    if (visible.length) {
      const min = Math.min(...visible.map(cell => cell.median));
      const max = Math.max(...visible.map(cell => cell.median));
      for (const cell of visible) cell.level = min === max ? 2 : Math.round(4 * (cell.median - min) / (max - min));
    }
    const top = visible.sort((a, b) => b.median - a.median || b.n - a.n || a.day - b.day || a.block - b.block).slice(0, 3);
    return {ok: true, n: valid.length, baseline, heatmap: {blockHours: hours, n: valid.length, cells, top, golden: []}, tagLift: lift(tags), soundLift: lift(sounds)};
  }
  const api = Object.freeze({calculate, median});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TPTLocalGridInsights = api;
})(globalThis);
