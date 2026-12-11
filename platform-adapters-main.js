// Generated from platform-adapters.js for a distinct MAIN-world script identity.
/* global module */
/* Shared site identities and normalization. No network or account mutations. */
(function (root) {
  'use strict';
  const SITES = Object.freeze({
    tiktok: { origin: 'https://www.tiktok.com', domains: ['tiktok.com'],
      mediaDomains: ['tiktok.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokcdn-eu.com', 'tiktokv.com', 'muscdn.com', 'tikcdn.io', 'byteoversea.com', 'ibytedtos.com', 'tikmate.app', 'tikwm.com'] },
    douyin: { origin: 'https://www.douyin.com', domains: ['douyin.com', 'iesdouyin.com'],
      mediaDomains: ['douyin.com', 'iesdouyin.com', 'douyinvod.com', 'zjcdn.com', 'douyinpic.com', 'byteimg.com', 'pstatp.com', 'amemv.com'] }
  });
  const onDomain = (host, domains) => domains.some(domain => host === domain || host.endsWith('.' + domain));
  function safeUrl(value, base) {
    try {
      const url = new URL(value, base);
      if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
      return url;
    } catch (_) { return null; }
  }
  function platformForUrl(value) {
    const url = safeUrl(value);
    return url ? Object.keys(SITES).find(key => onDomain(url.hostname, SITES[key].domains)) || null : null;
  }
  function mediaUrl(value, platform) {
    const url = safeUrl(value);
    return url && SITES[platform] && onDomain(url.hostname, SITES[platform].mediaDomains) ? url.href : '';
  }
  function id(value) {
    // Numeric IDs must arrive as strings; a rounded JS number cannot be repaired.
    return typeof value === 'string' && /^\d{1,25}$/.test(value) ? value : '';
  }
  function videoId(value, platform = platformForUrl(value)) {
    const url = safeUrl(value);
    if (!url || platformForUrl(url.href) !== platform) return '';
    const match = platform === 'douyin' ? url.pathname.match(/\/(?:video|note)\/(\d{8,25})(?:\/|$)/)
      : url.pathname.match(/^\/(?:@[^/]+\/)?(?:video|photo)\/(\d{8,25})(?:\/|$)/);
    return match?.[1] || (platform === 'douyin' ? id(url.searchParams.get('modal_id')) : '');
  }
  function profileId(value, platform = platformForUrl(value)) {
    const url = safeUrl(value);
    if (!url || platformForUrl(url.href) !== platform) return '';
    const match = platform === 'douyin' ? url.pathname.match(/^\/user\/([A-Za-z0-9._-]+)(?:\/|$)/)
      : url.pathname.match(/^\/@([\w.-]+)(?:\/|$)/);
    return match?.[1] || '';
  }
  function videoUrl(platform, value, author = '', photo = false) {
    const video = id(value);
    if (!video || !SITES[platform]) return '';
    if (platform === 'douyin') return `${SITES.douyin.origin}/${photo ? 'note' : 'video'}/${video}`;
    const username = String(author).replace(/^@/, '');
    return /^[\w.-]+$/.test(username) ? `${SITES.tiktok.origin}/@${username}/${photo ? 'photo' : 'video'}/${video}` : '';
  }
  // A sound's page. TikTok reads the id after the last dash of the path and moves
  // to its own address for that sound; a path of the id alone lands on the feed.
  function musicUrl(platform, value) {
    const sound = id(value);
    if (!sound || !SITES[platform]) return '';
    return platform === 'douyin' ? `${SITES.douyin.origin}/music/${sound}` : `${SITES.tiktok.origin}/music/sound-${sound}`;
  }
  // How many videos use a sound, from the answer behind that sound's page; video lists do not
  // carry it. Douyin's lists say user_count 0, and a sound some video uses cannot have 0, so 0 is unknown.
  function soundCount(payload, platform) {
    const info = platform === 'douyin' ? payload?.music_info : payload?.musicInfo;
    const soundId = id(platform === 'douyin' ? info?.id_str : info?.music?.id);
    const count = platform === 'douyin' ? info?.user_count : info?.stats?.videoCount;
    return soundId && Number.isSafeInteger(count) && count > 0 ? { soundId, count } : null;
  }
  function urls(value, platform) {
    if (!value) return [];
    if (typeof value === 'string') return [mediaUrl(value, platform)].filter(Boolean);
    if (Array.isArray(value)) return [...new Set(value.flatMap(entry => urls(entry, platform)))];
    return urls(value.url_list || value.urlList || value.UrlList || value.url || [], platform);
  }
  function metric(value) {
    if (value == null || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
  }
  const text = value => typeof value === 'string' ? value.slice(0, 20000) : '';
  // TikTok Shop anchors: type 33 is one product, type 35 a set of them.
  const shopAnchor = anchor => !!anchor && typeof anchor === 'object' && [33, 35].includes(Number(anchor.type));
  const PRODUCT_ID = /^\d{8,25}$/;
  function parsedExtra(value) {
    if (typeof value === 'string') {
      if (value.length > 20000) return null;
      try { value = JSON.parse(value); } catch (_) { return null; }
    }
    return value && typeof value === 'object' ? value : null;
  }
  // Long numeric ids lose digits in JSON.parse, so they are read from the raw
  // JSON text; a value that only exists as a parsed number is not trusted.
  function rawIds(source, key, limit = 1) {
    if (typeof source !== 'string' || source.length > 20000) return [];
    const found = [];
    for (const match of source.matchAll(new RegExp('"' + key + '"\\s*:\\s*"?(\\d{1,25})"?', 'g'))) {
      if (!found.includes(match[1])) found.push(match[1]);
      if (found.length >= limit) break;
    }
    return found;
  }
  function productImage(value) {
    const url = safeUrl(value);
    return url && /(^|\.)(ibyteimg|tiktokcdn|tiktokcdn-us|tiktokcdn-eu)\.com$/i.test(url.hostname) ? url.href : '';
  }
  // The products tagged in a video. A type-35 anchor lists type-33 entries in
  // its JSON `extra`; each entry's own JSON `extra` carries the seller, the
  // category path and the SKUs. Product links are rebuilt from the id.
  function shopProducts(anchors, limit = 40) {
    const products = [];
    for (const anchor of (Array.isArray(anchors) ? anchors : []).slice(0, 40)) {
      if (!shopAnchor(anchor)) continue;
      const outer = parsedExtra(anchor.extra);
      const entries = Array.isArray(outer) ? outer.slice(0, 50) : outer ? [outer] : [];
      for (const entry of entries) {
        if (products.length >= limit) return products;
        if (!entry || typeof entry !== 'object' || (entry.type != null && Number(entry.type) !== 33)) continue;
        const raw = typeof entry.extra === 'string' ? entry.extra : !Array.isArray(outer) && typeof anchor.extra === 'string' ? anchor.extra : '';
        const inner = parsedExtra(entry.extra) || {};
        const productId = [entry.id, entry.product_id, inner.product_id].find(value => typeof value === 'string' && PRODUCT_ID.test(value))
          || rawIds(raw, 'product_id')[0] || '';
        if (!PRODUCT_ID.test(productId) || products.some(product => product.productId === productId)) continue;
        const skuIds = rawIds(raw, 'sku_id', 100);
        const category = (Array.isArray(inner.categories) ? inner.categories : []).slice(0, 3)
          .map(entry => ({ id: String(entry?.category_id ?? ''), name: text(entry?.category_name).slice(0, 120) }))
          .filter(entry => /^\d{1,15}$/.test(entry.id) && entry.name);
        products.push({
          productId,
          title: text(inner.title || entry.title || entry.keyword).trim().slice(0, 500),
          url: 'https://www.tiktok.com/view/product/' + productId,
          sellerId: rawIds(raw, 'seller_id')[0] || '',
          category, skuIds, skuCount: skuIds.length,
          cover: productImage(inner.cover_url || (Array.isArray(inner.img_url) ? inner.img_url[0] : ''))
        });
      }
    }
    return products;
  }
  function normalizeItem(item, platform, source = 'native-response') {
    if (!item || typeof item !== 'object' || !SITES[platform]) return null;
    const video = id(item.aweme_id || item.id || item.itemId);
    if (!video) return null;
    const author = item.author || {};
    const authorName = text(author.uniqueId || author.unique_id || author.short_id || author.sec_uid);
    const media = item.video || {};
    const stat = item.stats || item.statistics || {};
    // statsV2 carries TikTok's exact counts as strings; stats may be rounded. A
    // statsV2 0 beside a positive rounded count is a placeholder, not a count.
    const exact = item.statsV2 && typeof item.statsV2 === 'object' ? item.statsV2 : {};
    const count = (camel, snake) => {
      const precise = metric(exact[camel]);
      const shown = metric(stat[camel] ?? stat[snake]);
      return precise === null || (precise === 0 && shown > 0) ? shown : precise;
    };
    const music = item.music || {};
    const anchors = Array.isArray(item.anchors) ? item.anchors : item.anchor_info ? [item.anchor_info] : [];
    const imageEntries = Array.isArray(item.images) ? item.images : item.imagePost?.images || [];
    const images = imageEntries.map(entry => urls(entry.displayImage || entry, platform)).filter(entry => entry.length);
    const playUrls = urls([media.playAddr, media.play_addr, media.downloadAddr, media.download_addr,
      ...(Array.isArray(media.bit_rate) ? media.bit_rate.map(rate => rate.play_addr) : [])], platform);
    // The addresses of one play file on different CDN hosts. The rest of
    // playUrls can be another bitrate or the watermarked download.
    const playMirrors = urls([media.playAddr, media.play_addr], platform);
    const captionEntries = media.subtitleInfos || media.cla_info?.caption_infos || item.subtitle_infos || [];
    const subtitles = (Array.isArray(captionEntries) ? captionEntries : []).map(track => ({
      language: text(track.LanguageCodeName || track.language || track.lang),
      format: text(track.Format || track.format || 'webvtt'),
      url: mediaUrl(track.Url || track.url || track.url_list?.[0], platform)
    })).filter(track => track.url);
    const createdAt = metric(item.createTime ?? item.create_time);
    const rawDuration = metric(media.duration);
    return {
      platform, videoId: video, awemeId: video, source, collectedAt: Date.now(),
      url: videoUrl(platform, video, authorName, images.length > 0), caption: text(item.desc),
      author: { id: text(author.id || author.uid || author.sec_uid), username: authorName, name: text(author.nickname) },
      createdAt, duration: rawDuration == null ? null : (platform === 'douyin' ? rawDuration / 1000 : rawDuration),
      playUrls, playMirrors, images, cover: urls(media.cover || media.origin_cover || media.dynamicCover, platform)[0] || '',
      // Douyin sends the sound's id as a number, already rounded, and exactly in id_str.
      music: { id: id(music.id) || id(music.id_str), title: text(music.title), author: text(music.authorName || music.author), urls: urls(music.playUrl || music.play_url, platform) },
      stats: { views: count('playCount', 'play_count'), likes: count('diggCount', 'digg_count'),
        comments: count('commentCount', 'comment_count'), shares: count('shareCount', 'share_count'),
        saves: count('collectCount', 'collect_count') },
      subtitles,
      anchors: [...anchors, ...(Array.isArray(item.promotions) ? item.promotions : [])].slice(0, 40),
      products: shopProducts(anchors),
      ad: item.isAd === true,
      pinned: item.isPinnedItem === true || item.is_top === 1 || item.is_top === true || item.isTop === 1 || item.isTop === true,
      shop: anchors.slice(0, 40).some(shopAnchor) || !!(item.isECVideo || item.is_ec_video)
    };
  }
  function extractItems(payload, platform, source) {
    const found = new Map();
    const seen = new WeakSet();
    const queue = [{ value: payload, depth: 0 }];
    let count = 0;
    while (queue.length && count++ < 20000) {
      const { value, depth } = queue.pop();
      if (!value || typeof value !== 'object' || seen.has(value) || depth > 12) continue;
      seen.add(value);
      if ((value.video || value.images || value.imagePost) && (value.aweme_id || value.id)) {
        const item = normalizeItem(value, platform, source);
        if (item) found.set(item.videoId, item);
      }
      for (const child of Object.values(value)) if (child && typeof child === 'object') queue.push({ value: child, depth: depth + 1 });
    }
    return Array.from(found.values());
  }
  function pagination(payload, platform) {
    const body = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
    if (!body || typeof body !== 'object') return null;
    const list = body.aweme_list || body.itemList || body.item_list;
    if (!Array.isArray(list)) return null;
    const raw = body.has_more ?? body.hasMore;
    const hasMore = raw === 0 || raw === false ? false : raw === 1 || raw === true ? true : null;
    const rawCursor = body.max_cursor ?? body.cursor;
    return { platform, hasMore, cursor: typeof rawCursor === 'string' ? text(rawCursor) : Number.isSafeInteger(rawCursor) && rawCursor >= 0 ? String(rawCursor) : '',
      videoIds: list.map(item => id(item.aweme_id || item.id)).filter(Boolean) };
  }
  function browserCapabilities(scope = root) {
    return { sidePanel: typeof scope.chrome?.sidePanel?.open === 'function',
      offscreen: typeof scope.chrome?.offscreen?.createDocument === 'function',
      documentPip: typeof scope.documentPictureInPicture?.requestWindow === 'function',
      videoPip: !!scope.document?.pictureInPictureEnabled,
      fileWriter: typeof scope.showSaveFilePicker === 'function' };
  }
  // The site's own verification (CAPTCHA) containers. They are only detected:
  // the extension never solves, automates or forwards a verification. A Google
  // reCAPTCHA frame is never one: TikTok's video pages load Google's ad tag,
  // whose traffic-quality script adds a hidden reCAPTCHA frame to the page.
  const VERIFICATION_SELECTOR = ['#captcha_container', '#captcha-verify-container', '.captcha-verify-container', '.captcha_verify_container',
    '[id^="captcha-verify"]', '[class*="captcha-verify"]', '[class*="secsdk-captcha"]', '[data-e2e="captcha"]', '#verify-container',
    'iframe[src*="captcha"]:not([src*="recaptcha"])'].join(',');
  // Only a rendered container counts: Douyin keeps a hidden captcha iframe on its pages.
  function verificationShown(doc) {
    return [...doc.querySelectorAll(VERIFICATION_SELECTOR)].some(node => {
      const box = node.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    });
  }
  const api = Object.freeze({ SITES, safeUrl, platformForUrl, mediaUrl, videoId, profileId, videoUrl, musicUrl, soundCount,
    shopProducts, normalizeItem, extractItems, pagination, browserCapabilities, verificationShown });
  root.TPTPlatforms = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
