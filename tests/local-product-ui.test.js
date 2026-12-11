'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const tools = require('../tpt-product-tools.js');
globalThis.TPTMetrics = require('../tpt-metrics.js');
class Element {
  constructor(tag, props = {}) {
    this.tag = tag; this.children = []; this.listeners = {}; this.dataset = props.dataset || {};
    this.className = props.className || ''; this.hidden = !!props.hidden; this.textContent = props.text || '';
    this.value = ''; this.isConnected = true; this.classList = {toggle() {}};
  }
  append(...children) { for (const child of children.flat().filter(Boolean)) {this.children.push(child); if (typeof child === 'object') child.parentNode = this;} }
  appendChild(child) { this.append(child); return child; }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  setAttribute(key, value) { this[key] = value; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  attachShadow() { this.shadow = new Element('shadow'); return this.shadow; }
  focus() {}
  querySelector() { return null; }
}
const h = (tag, props, ...children) => {const e = new Element(tag, props); e.append(...children); return e;};
const all = e => [e, ...e.children.flatMap(all), ...(e.shadow ? all(e.shadow) : [])];

test('product local tools render for a free user without calling paid product APIs', async () => {
  let paidCalls = 0, errors = [], tracked = false, calls = 0;
  const win = {document: {createElement: tag => new Element(tag)}, setTimeout, clearTimeout,
    chrome: {extension: {inIncognitoContext: false}},
    TPTUI: {h}, TPTActivation: {isUserActivation: () => true},
    TPTTracking: {keyFor: (_, id) => `tiktok:${id}`, isTracked: async () => tracked, history: async () => ({ok: true, item: {}, snapshots: []}), track: async () => {calls++; tracked = true; return {ok: true};}, onChange() {}},
    TPTProClient: {status: async () => ({signedIn: false, plan: 'free'}), access: () => 'locked', products: () => {paidCalls++;}, onChange() {}},
    TPTLog: {warn: (...args) => errors.push(args)},
  };
  const container = new Element('main');
  tools.create(win).render(container, {productId: '123456789', name: 'Example', priceText: '100000', currency: 'VND'});
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(errors, []);
  const nodes = all(container);
  const body = nodes.find(e => e.className === 'tpt-product-tools-body');
  const locked = nodes.find(e => e.className === 'tpt-product-tools-locked');
  const toggle = nodes.find(e => e.className === 'tpt-product-tools-switch');
  assert.equal(body.hidden, false);
  assert.equal(locked.hidden, true);
  assert.equal(toggle.disabled, false);
  assert.ok(nodes.some(e => e.tag === 'input' && e.name === 'rate'));
  toggle.listeners.click({isTrusted: true});
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 1);
  assert.equal(toggle['aria-checked'], 'true');
  assert.deepEqual(errors, []);
  assert.equal(paidCalls, 0);
});
