import test from 'node:test';
import assert from 'node:assert/strict';
import { ROLE_CONFIG, DEMO_USERS, canAccess, permittedPage, authenticate } from '../src/roles.js';

test('four roles have separate and exact page access', () => {
  assert.equal(Object.keys(ROLE_CONFIG).length, 4);
  assert.deepEqual(ROLE_CONFIG.owner.pages, ['ringkasan', 'stok', 'pemasaran', 'aktivitas', 'laporan', 'pengaturan']);
  assert.deepEqual(ROLE_CONFIG.cashier.pages, ['aktivitas']);
  assert.deepEqual(ROLE_CONFIG.logistics.pages, ['stok']);
  assert.deepEqual(ROLE_CONFIG.marketing.pages, ['pemasaran', 'laporan']);
  for (const [role, config] of Object.entries(ROLE_CONFIG)) {
    assert.equal(canAccess(role, config.home), true);
    assert.equal(permittedPage(role, 'unknown'), config.home);
  }
});

test('login matches role, email, and password together', () => {
  for (const account of DEMO_USERS) {
    assert.equal(authenticate(account.role, account.email, account.password)?.id, account.id);
    assert.equal(authenticate(account.role, account.email.toUpperCase(), account.password)?.id, account.id);
    assert.equal(authenticate(account.role, account.email, 'wrong'), null);
    for (const other of DEMO_USERS.filter(other => other.id !== account.id)) {
      assert.equal(authenticate(other.role, account.email, account.password), null);
    }
  }
});
