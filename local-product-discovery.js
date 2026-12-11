(function (root) {
  'use strict';
  const ID = /^\d{8,25}$/;
  function aggregate(items, {now = Date.now(), days = 7, limit = 30} = {}) {
    const map = new Map(), seen = new Set();
    let videos = 0;
    for (const item of Array.isArray(items) ? items : []) {
      if (!item || typeof item !== 'object' || (item.platform && item.platform !== 'tiktok')) continue;
      const timestamp = Number(item.createdAt);
      const ms = timestamp < 1e12 ? timestamp * 1000 : timestamp;
      if (!Number.isFinite(ms) || ms > now || ms < now - days * 86400000) continue;
      const id = String(item.videoId || '');
      if (!id || !Array.isArray(item.products) || !item.products.length) continue;
      const key = `${item.platform || 'tiktok'}:${id}`;
      if (seen.has(key)) continue;
      seen.add(key); videos++;
      const views = Number.isFinite(item.stats?.views) && item.stats.views >= 0 ? item.stats.views : null;
      const unique = new Set();
      for (const product of item.products) {
        const pid = String(product?.productId || '');
        if (!ID.test(pid) || unique.has(pid)) continue;
        unique.add(pid);
        if (!map.has(pid)) map.set(pid, {id: pid, name: '', videos: 0, views: 0, viewSamples: 0, channels: new Set(), latest: 0});
        const entry = map.get(pid);
        if (!entry.name && typeof product.name === 'string') entry.name = product.name.slice(0, 200);
        entry.videos++;
        if (views !== null) {entry.views += views; entry.viewSamples++;}
        if (item.accountId) entry.channels.add(String(item.accountId));
        entry.latest = Math.max(entry.latest, ms);
      }
    }
    const products = [...map.values()].map(p => ({...p, channels: p.channels.size}));
    products.sort((a, b) => b.videos - a.videos || b.views - a.views || a.id.localeCompare(b.id));
    return {videos, total: products.length, products: products.slice(0, limit)};
  }
  function render(container, {h, items, locale = 'vi', now = Date.now()}) {
    const vi = String(locale).toLowerCase().startsWith('vi');
    const fmt = new Intl.NumberFormat(locale.replace('_', '-'));
    const result = aggregate(items, {now});
    const title = vi ? 'Sản phẩm xuất hiện trong video đã quét' : 'Products in your scanned videos';
    const note = vi ? 'Dữ liệu cục bộ từ tối đa 200 lượt quét đã lưu, video đăng trong 7 ngày qua; xếp theo số video, sau đó lượt xem. Lượt xem thuộc video, không phải doanh số sản phẩm. Đây không phải bảng sản phẩm win toàn thị trường.' : 'Local data from up to 200 saved scans, videos posted in the last 7 days, ranked by video count then views. Views belong to videos, not product sales. This is not a market-wide winning-products ranking.';
    const list = h('ol', {className: 'tracking-list'});
    for (const p of result.products) {
      const link = h('a', {text: p.name || p.id, attrs: {href: `https://www.tiktok.com/view/product/${p.id}`, target: '_blank', rel: 'noopener noreferrer'}});
      const views = p.viewSamples ? fmt.format(p.views) : '—';
      const stats = vi ? `${fmt.format(p.videos)} video · ${views} lượt xem video (${fmt.format(p.viewSamples)}/${fmt.format(p.videos)} video có số liệu) · ${fmt.format(p.channels)} kênh` : `${fmt.format(p.videos)} videos · ${views} video views (${fmt.format(p.viewSamples)}/${fmt.format(p.videos)} with data) · ${fmt.format(p.channels)} channels`;
      list.append(h('li', {}, link, h('p', {className: 'muted', text: stats})));
    }
    container.replaceChildren(h('section', {className: 'card'}, h('h3', {text: title}), h('p', {className: 'muted', text: note}), h('p', {className: 'muted', text: vi ? `${fmt.format(result.videos)} video có sản phẩm trong mẫu; ${fmt.format(result.total)} sản phẩm.` : `${fmt.format(result.videos)} product videos in sample; ${fmt.format(result.total)} products.`}), result.products.length ? list : h('p', {className: 'muted', text: vi ? 'Chưa có dữ liệu phù hợp. Hãy quét kênh có video gắn sản phẩm rồi quay lại.' : 'No matching data yet. Scan channels with product videos and return here.'})));
  }
  const api = Object.freeze({aggregate, render});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TPTLocalProductDiscovery = api;
})(globalThis);
