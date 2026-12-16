'use strict';
/**
 * Tests for the customer-movements sync path.
 * Runs the real js/app.js internals inside a VM with fake browser APIs.
 * Run: node tests/movements-sync.test.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');

const HOOK = 'globalThis.__csTest = { state, els, syncMovementsIndex, idbGetMovements, loadCustomerMovements, computeTrialBalanceClient, syncTimestampKey, clearLocalAppData };';
const patched = source.replace('document.addEventListener("DOMContentLoaded", init);', HOOK);
if (patched === source) throw new Error('Could not inject test hook into app.js');

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    keys() { return [...map.keys()]; },
    _map: map,
  };
}

function makeFakeIdb(options = {}) {
  const databases = new Map();
  const clone = (v) => JSON.parse(JSON.stringify(v));

  function makeStore(keyPath) {
    const rows = new Map();
    return {
      rows,
      keyPath,
      put(value, explicitKey) {
        if (options.failWrites) throw new Error('simulated IDB write failure');
        const key = explicitKey !== undefined ? explicitKey : value[keyPath];
        rows.set(key, clone(value));
      },
      clear() { rows.clear(); },
      get(key) {
        const req = {};
        queueMicrotask(() => {
          req.result = rows.has(key) ? clone(rows.get(key)) : undefined;
          if (req.onsuccess) req.onsuccess();
        });
        return req;
      },
      getAll() {
        const req = {};
        queueMicrotask(() => {
          req.result = [...rows.values()].map(clone);
          if (req.onsuccess) req.onsuccess();
        });
        return req;
      },
    };
  }

  function makeDb(name) {
    const stores = new Map();
    return {
      version: 1,
      objectStoreNames: { contains: (n) => stores.has(n) },
      createObjectStore(n, opts) { stores.set(n, makeStore(opts && opts.keyPath)); },
      transaction(names, mode) {
        const list = Array.isArray(names) ? names : [names];
        const tx = {
          oncomplete: null,
          onerror: null,
          objectStore: (n) => stores.get(n),
        };
        queueMicrotask(() => {
          if (options.failTx && mode === 'readwrite') {
            if (tx.onerror) tx.onerror(new Error('simulated tx failure'));
          } else if (tx.oncomplete) {
            tx.oncomplete();
          }
        });
        return tx;
      },
      close() {},
    };
  }

  return {
    open(name, version) {
      const req = {};
      queueMicrotask(() => {
        let db = databases.get(name);
        if (!db) {
          db = makeDb(name);
          databases.set(name, db);
          req.result = db;
          if (req.onupgradeneeded) req.onupgradeneeded();
          if (req.onsuccess) req.onsuccess();
        } else {
          req.result = db;
          if (version && version > db.version) {
            db.version = version;
            if (req.onupgradeneeded) req.onupgradeneeded();
          }
          if (req.onsuccess) req.onsuccess();
        }
      });
      return req;
    },
    deleteDatabase(name) {
      const req = {};
      queueMicrotask(() => {
        databases.delete(name);
        if (req.onsuccess) req.onsuccess();
      });
      return req;
    },
    _databases: databases,
  };
}

function fakeElement() {
  return {
    innerHTML: '',
    textContent: '',
    value: '',
    disabled: false,
    classList: { toggle() {}, add() {}, remove() {} },
  };
}

function setupContext(idbOptions = {}) {
  const localStorage = makeMemoryStorage();
  const indexedDB = makeFakeIdb(idbOptions);
  const document = { getElementById: () => null, querySelectorAll: () => [] };
  const ctx = {
    console,
    setTimeout,
    clearTimeout,
    queueMicrotask,
    Promise,
    Date,
    Math,
    JSON,
    Number,
    String,
    Object,
    Array,
    Error,
    navigator: { onLine: true },
    document,
    window: {
      confirm: () => true,
      addEventListener() {},
    },
    localStorage,
    indexedDB,
    api: {
      movementsIndex: async () => ({ ok: true, byAccount: {}, summaries: {} }),
    },
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(patched, ctx, { filename: 'app.js' });
  const t = ctx.__csTest;
  t.els.trialBalance = fakeElement();
  t.els.movementSummary = fakeElement();
  t.els.movementList = fakeElement();
  t.els.trialFromDate = fakeElement();
  t.els.trialToDate = fakeElement();
  t.state.session = { token: 't', user: { username: 'tester' } };
  return { t, ctx, localStorage, indexedDB };
}

const tuple = (date, amount, code, type, voucher, invoice, desc, worker) =>
  [date, amount, code, type, voucher, invoice, desc, worker];

let passed = 0;
let failed = 0;
function test(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => { passed++; console.log(`PASS  ${name}`); })
    .catch((err) => { failed++; console.log(`FAIL  ${name}\n      ${err.message}`); });
}

async function main() {
  await test('sync stores tuples with correct field mapping', async () => {
    const { t, ctx } = setupContext();
    ctx.api.movementsIndex = async () => ({
      ok: true,
      byAccount: { '123': [tuple('2026-01-02', 100, 'CUSI', 'Sales order', 'V1', 'I1', 'sale', 'worker')] },
      summaries: { '123': { paymentCount: 3 } },
    });
    await t.syncMovementsIndex(true);
    const row = await t.idbGetMovements('123');
    assert.ok(row, 'expected a cached row');
    assert.strictEqual(row.items.length, 1);
    assert.deepStrictEqual(row.items[0], {
      date: '2026-01-02', amount: 100, mvoucher: 'CUSI', type: 'Sales order',
      voucher: 'V1', invoice: 'I1', description: 'sale', workerName: 'worker',
    });
    assert.strictEqual(row.summary.paymentCount, 3);
  });

  await test('summary lookup works when account key is uppercase', async () => {
    const { t, ctx } = setupContext();
    ctx.api.movementsIndex = async () => ({
      ok: true,
      byAccount: { 'C123': [tuple('2026-01-02', 10, 'CUST', 'Payment', '', '', '', '')] },
      summaries: { c123: { paymentCount: 1 } },
    });
    await t.syncMovementsIndex(true);
    const row = await t.idbGetMovements('C123');
    assert.ok(row);
    assert.strictEqual(row.summary.paymentCount, 1);
  });

  await test('case mismatch between movements account and selected customer still finds data', async () => {
    const { t, ctx } = setupContext();
    ctx.api.movementsIndex = async () => ({
      ok: true,
      byAccount: { 'C123': [tuple('2026-01-02', 10, 'CUST', 'Payment', '', '', '', '')] },
      summaries: { c123: { paymentCount: 1 } },
    });
    await t.syncMovementsIndex(true);
    t.state.selectedCustomer = { account: 'c123' };
    await t.loadCustomerMovements('c123');
    assert.ok(t.state.customerMovements, 'movements should load for c123');
    assert.strictEqual(t.state.customerMovements.length, 1);
  });

  await test('fresh sync timestamp with empty IndexedDB re-fetches instead of showing empty', async () => {
    const { t, ctx, localStorage } = setupContext();
    let calls = 0;
    localStorage.setItem(t.syncTimestampKey('movementsSyncedAt'), String(Date.now()));
    ctx.api.movementsIndex = async () => {
      calls++;
      return {
        ok: true,
        byAccount: { '123': [tuple('2026-01-02', 10, 'CUST', 'Payment', '', '', '', '')] },
        summaries: {},
      };
    };
    await t.syncMovementsIndex();
    t.state.selectedCustomer = { account: '123' };
    await t.loadCustomerMovements('123');
    assert.strictEqual(calls, 1, 'sync should recover when IDB has no rows');
    assert.ok(t.state.customerMovements, 'movements should be available');
  });

  await test('failed IndexedDB write does not mark sync as complete', async () => {
    const { t, ctx, localStorage } = setupContext({ failWrites: true });
    ctx.api.movementsIndex = async () => ({ ok: true, byAccount: { '123': [] }, summaries: {} });
    await t.syncMovementsIndex(true);
    const key = t.syncTimestampKey('movementsSyncedAt');
    assert.strictEqual(localStorage.getItem(key), null, 'timestamp must not be saved on write failure');
  });

  await test('legacy rows with mixed-case account are still found', async () => {
    const { t, indexedDB } = setupContext();
    const db = await new Promise((resolve) => {
      const req = indexedDB.open('csmatching-db', 2);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('movements')) {
          d.createObjectStore('movements', { keyPath: 'account' });
        }
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
      };
      req.onsuccess = () => resolve(req.result);
    });
    db.transaction('movements', 'readwrite').objectStore('movements').put({
      account: 'C123', items: [tuple('2026-01-02', 10, 'CUST', 'Payment', '', '', '', '')],
      summary: { paymentCount: 1 }, cachedAt: Date.now(),
    });
    const row = await t.idbGetMovements('c123');
    assert.ok(row, 'legacy mixed-case row should be found');
    assert.strictEqual(row.items.length, 1);
  });

  await test('cached sync within TTL does not call the API again', async () => {
    const { t, ctx } = setupContext();
    let calls = 0;
    ctx.api.movementsIndex = async () => {
      calls++;
      return { ok: true, byAccount: { '123': [] }, summaries: {} };
    };
    await t.syncMovementsIndex(true);
    await t.syncMovementsIndex();
    assert.strictEqual(calls, 1, 'second sync should read the local meta/timestamp');
  });

  await test('force sync refreshes even when a fresh cache exists', async () => {
    const { t, ctx } = setupContext();
    let calls = 0;
    ctx.api.movementsIndex = async () => {
      calls++;
      return { ok: true, byAccount: { '123': [] }, summaries: {} };
    };
    await t.syncMovementsIndex(true);
    await t.syncMovementsIndex(true);
    assert.strictEqual(calls, 2, 'forced sync must always fetch');
  });

  await test('malformed tuple entries do not break the sync', async () => {
    const { t, ctx } = setupContext();
    ctx.api.movementsIndex = async () => ({
      ok: true,
      byAccount: { '123': [{ date: '2026-01-01', amount: 10, mvoucher: 'CUSI' }] },
      summaries: {},
    });
    await t.syncMovementsIndex(true);
    const row = await t.idbGetMovements('123');
    assert.ok(row);
    assert.strictEqual(row.items[0].mvoucher, 'CUSI');
  });

  await test('trial balance classification from synced tuples', async () => {
    const { t } = setupContext();
    // Credit-type rows are stored as negative amounts in the movements sheet.
    const tb = t.computeTrialBalanceClient([
      { date: '2026-01-01', amount: 1000, mvoucher: 'OB00' },
      { date: '2026-01-02', amount: 200, mvoucher: 'CUSI' },
      { date: '2026-01-03', amount: -50, mvoucher: 'CUST' },
      { date: '2026-01-04', amount: -30, mvoucher: 'SCNV' },
    ], '', '');
    assert.strictEqual(tb.opening, 1000);
    assert.strictEqual(tb.sales, 200);
    assert.strictEqual(tb.returns, 30);
    assert.strictEqual(tb.cashCollection, 50);
    assert.strictEqual(tb.closing, 1120);
  });

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
