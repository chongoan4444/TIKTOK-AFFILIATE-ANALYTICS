'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const folder = path.join(root, 'extension-moi');
test('installable folder contains manifest entry points and matches root source', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json')));
  const files = [manifest.background.service_worker, ...Object.values(manifest.action.default_icon || {}),
    ...(manifest.content_scripts || []).flatMap(s => [...(s.js || []), ...(s.css || [])]),
    ...(manifest.declarative_net_request?.rule_resources || []).map(r => r.path),
    'affiliate-panel.html', 'local-product-discovery.js', 'LICENSE', 'PROPRIETARY_NOTICE.txt'];
  for (const file of files) {
    assert.ok(fs.existsSync(path.join(folder, file)), `missing ${file}`);
    assert.deepEqual(fs.readFileSync(path.join(folder, file)), fs.readFileSync(path.join(root, file)), `outdated ${file}`);
  }
  assert.ok(fs.existsSync(path.join(folder, '_locales', manifest.default_locale, 'messages.json')));
  assert.equal(fs.existsSync(path.join(folder, '_metadata')), false);
});
