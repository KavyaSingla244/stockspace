// Firestore Security Rules tests — run against the local emulator.
//
//   npm run test:rules
//
// Each test seeds a fixed fixture with rules disabled, then acts as a specific
// user through the real rules. Writes mirror what the app's client code does
// (same batches, same transactions), so a rule change that breaks a real flow
// fails here too.

import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import {
  assertFails, assertSucceeds, initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

const { serverTimestamp } = firebase.firestore.FieldValue;

let env;

const USERS = {
  adminA:   { email: 'admin.a@example.com',   role: 'admin',   orgId: 'orgA' },
  managerA: { email: 'manager.a@example.com', role: 'manager', orgId: 'orgA' },
  viewerA:  { email: 'viewer.a@example.com',  role: 'viewer',  orgId: 'orgA' },
  adminB:   { email: 'admin.b@example.com',   role: 'admin',   orgId: 'orgB' },
};

const as = (uid, email = USERS[uid]?.email) =>
  env.authenticatedContext(uid, email ? { email } : {}).firestore();
const anon = () => env.unauthenticatedContext().firestore();

before(async () => {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({
    projectId: 'demo-stockspace',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host, port: Number(port) },
  });
});

after(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('organizations/orgA').set({ name: 'Org A', ownerId: 'adminA' });
    await db.doc('organizations/orgB').set({ name: 'Org B', ownerId: 'adminB' });
    for (const [uid, u] of Object.entries(USERS)) {
      await db.doc(`users/${uid}`).set({ name: uid, ...u });
    }
    await db.doc('products/pA').set({ orgId: 'orgA', name: 'Pen', group: 'Stationery', stock: 10, moq: 5 });
    await db.doc('products/pB').set({ orgId: 'orgB', name: 'Bolt', group: 'Hardware', stock: 3, moq: 1 });
    await db.doc('activityLog/logA').set({
      orgId: 'orgA', productId: 'pA', productName: 'Old Pen', userId: 'managerA',
      transactionType: 'restock', delta: 5, quantity: 5, oldStock: 5, newStock: 10,
      timestamp: new Date(),
    });
    await db.doc('invites/inviteToken123').set({
      email: 'new.hire@example.com', orgId: 'orgA', role: 'manager', invitedBy: 'adminA',
    });
  });
});

// Mirrors stockUtils.updateStock: one transaction, product update + log create.
function stockTxn(db, { productId = 'pA', orgId = 'orgA', uid = 'managerA', delta = -2, from = 10, logOverrides = {}, productOverrides = {} } = {}) {
  const logRef = db.collection('activityLog').doc();
  return db.runTransaction(async (t) => {
    await t.get(db.doc(`products/${productId}`));
    t.update(db.doc(`products/${productId}`), { stock: from + delta, lastLogId: logRef.id, ...productOverrides });
    t.set(logRef, {
      orgId, productId, productName: 'Pen', productGroup: 'Stationery',
      userId: uid, userName: uid, transactionType: delta < 0 ? 'sale' : 'restock',
      delta, quantity: Math.abs(delta), oldStock: from, newStock: from + delta,
      timestamp: serverTimestamp(), ...logOverrides,
    });
  });
}

// ── Tenant isolation ──────────────────────────────────────────────────────
describe('tenant isolation', () => {
  test('members read their own org data', async () => {
    await assertSucceeds(as('viewerA').doc('products/pA').get());
    await assertSucceeds(as('viewerA').collection('products').where('orgId', '==', 'orgA').get());
    await assertSucceeds(as('viewerA').collection('activityLog').where('orgId', '==', 'orgA').get());
    await assertSucceeds(as('viewerA').doc('organizations/orgA').get());
  });

  test('another org cannot read, query or write it', async () => {
    const db = as('adminB');
    await assertFails(db.doc('products/pA').get());
    await assertFails(db.collection('products').where('orgId', '==', 'orgA').get());
    await assertFails(db.collection('products').get());
    await assertFails(db.collection('activityLog').where('orgId', '==', 'orgA').get());
    await assertFails(db.doc('organizations/orgA').get());
    await assertFails(db.collection('users').where('orgId', '==', 'orgA').get());
    await assertFails(db.doc('products/pA').update({ name: 'pwned' }));
    await assertFails(db.collection('products').add({ orgId: 'orgA', name: 'x', stock: 1 }));
  });

  test('signed-out visitors get nothing', async () => {
    await assertFails(anon().doc('products/pA').get());
    await assertFails(anon().doc('users/adminA').get());
  });

  test('a signed-in user with no profile gets nothing', async () => {
    const db = as('stranger', 'stranger@example.com');
    await assertFails(db.doc('products/pA').get());
    await assertFails(db.collection('products').where('orgId', '==', 'orgA').get());
  });
});

// ── Roles ─────────────────────────────────────────────────────────────────
describe('roles', () => {
  test('viewers cannot change inventory', async () => {
    const db = as('viewerA');
    await assertFails(db.collection('products').add({ orgId: 'orgA', name: 'x', stock: 1 }));
    await assertFails(db.doc('products/pA').update({ minStock: 3 }));
    await assertFails(stockTxn(db, { uid: 'viewerA' }));
  });

  test('only admins delete products', async () => {
    await assertFails(as('managerA').doc('products/pA').delete());
    await assertSucceeds(as('adminA').doc('products/pA').delete());
  });

  test('nobody can change their own role or org', async () => {
    await assertFails(as('viewerA').doc('users/viewerA').update({ role: 'admin' }));
    await assertFails(as('viewerA').doc('users/viewerA').update({ orgId: 'orgB' }));
    await assertFails(as('adminA').doc('users/adminA').update({ role: 'viewer' }));
    await assertSucceeds(as('viewerA').doc('users/viewerA').update({ name: 'Vee' }));
  });

  test('admins change roles only within their org', async () => {
    await assertSucceeds(as('adminA').doc('users/viewerA').update({ role: 'manager' }));
    await assertFails(as('adminA').doc('users/viewerA').update({ role: 'superuser' }));
    await assertFails(as('adminA').doc('users/viewerA').update({ orgId: 'orgB' }));
    await assertFails(as('managerA').doc('users/viewerA').update({ role: 'admin' }));
    await assertFails(as('adminB').doc('users/viewerA').update({ role: 'admin' }));
  });

  test('a removed member immediately loses access', async () => {
    await assertSucceeds(as('adminA').doc('users/managerA').delete());
    await assertFails(as('managerA').doc('products/pA').get());
    await assertFails(stockTxn(as('managerA')));
  });

  test('admins of another org cannot remove members', async () => {
    await assertFails(as('adminB').doc('users/managerA').delete());
    await assertFails(as('managerA').doc('users/viewerA').delete());
  });
});

// ── Signup: founding an org ───────────────────────────────────────────────
describe('signup', () => {
  // Mirrors accountUtils.provisionAccount for a new org.
  function foundOrg(db, uid, { orgId, role = 'admin', withUser = true, withOrg = true, ownerId = uid } = {}) {
    const orgRef = orgId ? db.doc(`organizations/${orgId}`) : db.collection('organizations').doc();
    const batch = db.batch();
    if (withOrg) batch.set(orgRef, { name: 'New Co', ownerId, createdAt: new Date() });
    if (withUser) batch.set(db.doc(`users/${uid}`), { name: 'N', email: 'n@example.com', role, orgId: orgRef.id, createdAt: new Date() });
    return batch.commit();
  }

  test('a new account founds an org and becomes its admin', async () => {
    await assertSucceeds(foundOrg(as('newbie', 'n@example.com'), 'newbie'));
  });

  test('cannot make yourself admin of an existing org', async () => {
    const db = as('attacker', 'evil@example.com');
    await assertFails(db.doc('users/attacker').set({ name: 'x', email: 'evil@example.com', role: 'admin', orgId: 'orgA' }));
    await assertFails(db.doc('users/attacker').set({ name: 'x', email: 'evil@example.com', role: 'viewer', orgId: 'orgA' }));
    await assertFails(foundOrg(db, 'attacker', { orgId: 'orgA' }));
  });

  test('the org and profile must be created together', async () => {
    await assertFails(foundOrg(as('n1', 'n1@example.com'), 'n1', { withUser: false }));
    await assertFails(foundOrg(as('n2', 'n2@example.com'), 'n2', { withOrg: false }));
  });

  test('cannot found an org on someone else\u2019s behalf, or as a non-admin', async () => {
    await assertFails(foundOrg(as('n3', 'n3@example.com'), 'n3', { ownerId: 'someoneElse' }));
    await assertFails(foundOrg(as('n4', 'n4@example.com'), 'n4', { role: 'manager' }));
    await assertFails(foundOrg(as('n5', 'n5@example.com'), 'someoneElse'));
  });

  test('existing members cannot found a second org or overwrite their profile', async () => {
    await assertFails(foundOrg(as('viewerA'), 'viewerA'));
  });
});

// ── Invites ───────────────────────────────────────────────────────────────
describe('invites', () => {
  // Mirrors accountUtils.provisionAccount for an invite.
  function accept(db, uid, { role = 'manager', orgId = 'orgA', consume = true, inviteId = 'inviteToken123' } = {}) {
    const batch = db.batch();
    batch.set(db.doc(`users/${uid}`), { name: 'Hire', email: 'new.hire@example.com', role, orgId, inviteId, createdAt: new Date() });
    if (consume) batch.delete(db.doc(`invites/${inviteId}`));
    return batch.commit();
  }

  test('only an org admin can invite, and only into their own org', async () => {
    const invite = { email: 'x@example.com', orgId: 'orgA', role: 'viewer', createdAt: new Date() };
    await assertSucceeds(as('adminA').collection('invites').add({ ...invite, invitedBy: 'adminA', orgName: 'Org A' }));
    await assertFails(as('managerA').collection('invites').add({ ...invite, invitedBy: 'managerA' }));
    await assertFails(as('adminB').collection('invites').add({ ...invite, invitedBy: 'adminB' }));
    await assertFails(as('adminA').collection('invites').add({ ...invite, invitedBy: 'adminA', role: 'owner' }));
    await assertFails(as('adminA').collection('invites').add({ ...invite, invitedBy: 'adminA', email: 'X@Example.com' }));
  });

  test('the link holder can read the invite before signing up, but nobody can enumerate invites', async () => {
    await assertSucceeds(anon().doc('invites/inviteToken123').get());
    await assertFails(anon().collection('invites').get());
    await assertFails(as('adminB').collection('invites').get());
  });

  test('admins can list their pending invites; others cannot', async () => {
    await assertSucceeds(as('adminA').collection('invites').where('orgId', '==', 'orgA').get());
    await assertFails(as('managerA').collection('invites').where('orgId', '==', 'orgA').get());
    await assertFails(as('adminB').collection('invites').where('orgId', '==', 'orgA').get());
  });

  test('the invitee joins with exactly the invited role, consuming the invite', async () => {
    await assertSucceeds(accept(as('hire', 'New.Hire@example.com'), 'hire'));
  });

  test('cannot upgrade the invited role or switch org', async () => {
    await assertFails(accept(as('hire', 'new.hire@example.com'), 'hire', { role: 'admin' }));
    await assertFails(accept(as('hire', 'new.hire@example.com'), 'hire', { orgId: 'orgB' }));
  });

  test('the invite must be consumed in the same batch (single use)', async () => {
    await assertFails(accept(as('hire', 'new.hire@example.com'), 'hire', { consume: false }));
  });

  test('someone else holding the link cannot use it', async () => {
    await assertFails(accept(as('other', 'other@example.com'), 'other'));
    await assertFails(accept(as('noemail'), 'noemail'));
    await assertFails(as('other', 'other@example.com').doc('invites/inviteToken123').delete());
  });

  test('a bogus invite id is rejected', async () => {
    await assertFails(accept(as('hire', 'new.hire@example.com'), 'hire', { inviteId: 'doesNotExist' }));
  });

  test('admins can revoke, invites cannot be edited', async () => {
    await assertFails(as('adminA').doc('invites/inviteToken123').update({ role: 'admin' }));
    await assertFails(as('adminB').doc('invites/inviteToken123').delete());
    await assertSucceeds(as('adminA').doc('invites/inviteToken123').delete());
  });
});

// ── Stock changes and the audit trail ─────────────────────────────────────
describe('stock and audit trail', () => {
  test('a stock change with a matching log entry in the same transaction succeeds', async () => {
    await assertSucceeds(stockTxn(as('managerA')));
  });

  test('stock cannot change without an audit entry', async () => {
    await assertFails(as('managerA').doc('products/pA').update({ stock: 500 }));
    await assertFails(as('adminA').doc('products/pA').update({ stock: 500, lastLogId: 'logA' }));
  });

  test('the audit entry must match the change it records', async () => {
    const db = as('managerA');
    await assertFails(stockTxn(db, { logOverrides: { newStock: 9 } }));
    await assertFails(stockTxn(db, { logOverrides: { oldStock: 99, delta: -91 } }));
    await assertFails(stockTxn(db, { logOverrides: { productId: 'pB' } }));
  });

  test('stock can never go negative', async () => {
    await assertFails(stockTxn(as('managerA'), { delta: -11 }));
  });

  test('non-stock edits need no log entry, but the tenant is fixed', async () => {
    await assertSucceeds(as('managerA').doc('products/pA').update({ minStock: 4, name: 'Blue Pen' }));
    await assertFails(as('managerA').doc('products/pA').update({ orgId: 'orgB' }));
  });

  test('log entries cannot be forged', async () => {
    const db = as('managerA');
    await assertFails(stockTxn(db, { logOverrides: { userId: 'adminA' } }));
    await assertFails(stockTxn(db, { logOverrides: { timestamp: new Date('2020-01-01') } }));
    await assertFails(stockTxn(db, { logOverrides: { transactionType: 'teleport' } }));
    await assertFails(stockTxn(db, { logOverrides: { orgId: 'orgB' } }));
  });

  test('the log is append-only — even admins cannot edit or delete entries', async () => {
    await assertFails(as('adminA').doc('activityLog/logA').update({ delta: 500 }));
    await assertFails(as('adminA').doc('activityLog/logA').update({ userId: 'adminA' }));
    await assertFails(as('adminA').doc('activityLog/logA').delete());
  });

  test('product names in the log can only be synced to the real current name', async () => {
    await assertFails(as('managerA').doc('activityLog/logA').update({ productName: 'Anything' }));
    await assertSucceeds(as('managerA').doc('activityLog/logA').update({ productName: 'Pen' }));
    await assertFails(as('viewerA').doc('activityLog/logA').update({ productName: 'Pen' }));
  });

  test('deleting a product is logged in the same transaction (admin only)', async () => {
    const del = (db, uid) => {
      const logRef = db.collection('activityLog').doc();
      return db.runTransaction(async (t) => {
        await t.get(db.doc('products/pA'));
        t.delete(db.doc('products/pA'));
        t.set(logRef, {
          orgId: 'orgA', productId: 'pA', productName: 'Pen', productGroup: 'Stationery',
          userId: uid, userName: uid, transactionType: 'delete',
          delta: -10, quantity: 10, oldStock: 10, newStock: 0, timestamp: serverTimestamp(),
        });
      });
    };
    await assertFails(del(as('managerA'), 'managerA'));
    await assertSucceeds(del(as('adminA'), 'adminA'));
  });
});

// ── Batch sizes the app actually uses ─────────────────────────────────────
// Rules may only make a limited number of document lookups per request, so
// these guard against a rule change that would break bulk flows.
describe('bulk operations', () => {
  test('bulk import: 249 products + 249 created-log entries in one batch', async () => {
    const db = as('managerA');
    const batch = db.batch();
    for (let i = 0; i < 249; i++) {
      const p = db.collection('products').doc();
      const logRef = db.collection('activityLog').doc();
      batch.set(p, { orgId: 'orgA', name: `Item ${i}`, group: 'G', stock: i, moq: 1, lastLogId: logRef.id, createdAt: new Date() });
      batch.set(logRef, {
        orgId: 'orgA', productId: p.id, productName: `Item ${i}`, productGroup: 'G',
        userId: 'managerA', userName: 'managerA', transactionType: 'created',
        delta: i, quantity: i, oldStock: 0, newStock: i, timestamp: serverTimestamp(),
      });
    }
    await assertSucceeds(batch.commit());
  });

  test('product rename: syncing 499 log entries in one batch (the size syncProductNameInLogs uses)', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const b = ctx.firestore().batch();
      for (let i = 0; i < 499; i++) {
        b.set(ctx.firestore().doc(`activityLog/old${i}`), {
          orgId: 'orgA', productId: 'pA', productName: 'Old', userId: 'managerA',
          transactionType: 'sale', delta: -1, oldStock: 11, newStock: 10, timestamp: new Date(),
        });
      }
      await b.commit();
    });
    const db = as('managerA');
    const batch = db.batch();
    for (let i = 0; i < 499; i++) batch.update(db.doc(`activityLog/old${i}`), { productName: 'Pen' });
    await assertSucceeds(batch.commit());
  });
});

// ── Forecast cache ────────────────────────────────────────────────────────
describe('forecast cache', () => {
  test('members read (even on a cache miss) and write their own org\u2019s forecasts', async () => {
    const db = as('viewerA');
    await assertSucceeds(db.doc('forecasts/orgA_pA').get());
    await assertSucceeds(db.doc('forecasts/orgA_pA').set({ orgId: 'orgA', productId: 'pA', result: {}, cachedAt: new Date() }));
  });

  test('other orgs cannot read or poison them', async () => {
    const db = as('adminB');
    await assertFails(db.doc('forecasts/orgA_pA').get());
    await assertFails(db.doc('forecasts/orgA_pA').set({ orgId: 'orgA', productId: 'pA', result: {} }));
    await assertFails(db.doc('forecasts/orgB_pA').set({ orgId: 'orgB', productId: 'pX', result: {} }));
  });
});

// ── Account deletion ──────────────────────────────────────────────────────
describe('account deletion', () => {
  test('the owning admin deletes their profile and org together', async () => {
    const db = as('adminA');
    const batch = db.batch();
    batch.delete(db.doc('organizations/orgA'));
    batch.delete(db.doc('users/adminA'));
    await assertSucceeds(batch.commit());
  });

  test('non-owners cannot delete the org', async () => {
    await assertFails(as('managerA').doc('organizations/orgA').delete());
    await assertFails(as('adminB').doc('organizations/orgA').delete());
  });
});
