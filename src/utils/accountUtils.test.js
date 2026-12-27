import { doc, getDoc, collection, writeBatch, addDoc, deleteDoc } from 'firebase/firestore';
import {
  provisionAccount, getInvite, createInvite, revokeInvite, removeMember,
  deleteAccountData, inviteLink, InviteError,
} from './accountUtils';

// These check that each flow issues the exact writes firestore.rules expects.
// The rules themselves are tested against the emulator in rules-tests/.

jest.mock('../firebase');
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(), getDoc: jest.fn(), collection: jest.fn(),
  writeBatch: jest.fn(), addDoc: jest.fn(), deleteDoc: jest.fn(),
}));

let batch;
let docs; // path -> data, for getDoc

beforeEach(() => {
  jest.resetAllMocks();
  docs = {};
  collection.mockImplementation((_db, name) => ({ __name: name }));
  doc.mockImplementation((first, col, id) =>
    col === undefined
      ? { id: 'newOrgId', path: `${first.__name}/newOrgId` }
      : { id, path: `${col}/${id}` });
  getDoc.mockImplementation(async (ref) => ({
    id: ref.id,
    ref,
    exists: () => ref.path in docs,
    data: () => docs[ref.path],
  }));
  batch = { set: jest.fn(), delete: jest.fn(), commit: jest.fn().mockResolvedValue(undefined) };
  writeBatch.mockReturnValue(batch);
});

const user = { uid: 'u1', email: 'Rahul@Example.com', displayName: 'Rahul' };
const setCalls = () => batch.set.mock.calls.map(([ref, data]) => [ref.path, data]);

describe('provisionAccount', () => {
  test('does nothing for a user who already has a profile', async () => {
    docs['users/u1'] = { role: 'manager', orgId: 'orgA' };
    expect(await provisionAccount(user)).toEqual({ created: false, role: 'manager', orgId: 'orgA' });
    expect(writeBatch).not.toHaveBeenCalled();
  });

  test('founds a new org and its admin profile in one batch', async () => {
    const res = await provisionAccount(user, { name: ' Rahul S ', orgName: ' Sharma Traders ' });

    expect(res).toEqual({ created: true, role: 'admin', orgId: 'newOrgId' });
    expect(setCalls()).toEqual([
      ['organizations/newOrgId', expect.objectContaining({ name: 'Sharma Traders', ownerId: 'u1' })],
      ['users/u1', expect.objectContaining({ name: 'Rahul S', role: 'admin', orgId: 'newOrgId' })],
    ]);
    expect(batch.commit).toHaveBeenCalledTimes(1);
  });

  test('gives OAuth sign-ups a default org name', async () => {
    await provisionAccount(user);
    expect(batch.set.mock.calls[0][1].name).toBe("Rahul's Organisation");
  });

  test('joins via invite with the invite\u2019s org and role, consuming it in the same batch', async () => {
    docs['invites/inv1'] = { email: 'rahul@example.com', orgId: 'orgA', role: 'viewer' };
    const res = await provisionAccount(user, { name: 'Rahul', inviteId: 'inv1' });

    expect(res).toEqual({ created: true, role: 'viewer', orgId: 'orgA' });
    expect(setCalls()).toEqual([
      ['users/u1', expect.objectContaining({ role: 'viewer', orgId: 'orgA', inviteId: 'inv1' })],
    ]);
    expect(batch.delete.mock.calls[0][0].path).toBe('invites/inv1');
    expect(batch.commit).toHaveBeenCalledTimes(1);
  });

  test('rejects a missing or used invite', async () => {
    await expect(provisionAccount(user, { inviteId: 'gone' })).rejects.toThrow(InviteError);
    expect(batch.commit).not.toHaveBeenCalled();
  });

  test('rejects an invite addressed to someone else', async () => {
    docs['invites/inv1'] = { email: 'someone@example.com', orgId: 'orgA', role: 'admin' };
    await expect(provisionAccount(user, { inviteId: 'inv1' })).rejects.toThrow('someone@example.com');
    expect(batch.commit).not.toHaveBeenCalled();
  });
});

describe('invites', () => {
  test('getInvite returns null for no id or an unknown id', async () => {
    expect(await getInvite(null)).toBeNull();
    expect(await getInvite('nope')).toBeNull();
  });

  test('createInvite normalises the email and records who invited', async () => {
    addDoc.mockResolvedValue({ id: 'tok123' });
    const id = await createInvite({ email: ' New@Example.COM ', role: 'manager', orgId: 'orgA', orgName: 'A', invitedBy: 'u1' });
    expect(id).toBe('tok123');
    expect(addDoc).toHaveBeenCalledWith({ __name: 'invites' }, expect.objectContaining({
      email: 'new@example.com', role: 'manager', orgId: 'orgA', orgName: 'A', invitedBy: 'u1',
    }));
  });

  test('createInvite validates email and role', async () => {
    await expect(createInvite({ email: 'nope', role: 'viewer' })).rejects.toThrow(InviteError);
    await expect(createInvite({ email: 'a@b.co', role: 'owner' })).rejects.toThrow(InviteError);
    expect(addDoc).not.toHaveBeenCalled();
  });

  test('inviteLink builds a signup URL', () => {
    expect(inviteLink('a b', 'https://x.app')).toBe('https://x.app/signup?invite=a%20b');
  });

  test('revokeInvite and removeMember delete the right documents', async () => {
    await revokeInvite('tok123');
    await removeMember('u9');
    expect(deleteDoc.mock.calls.map(([ref]) => ref.path)).toEqual(['invites/tok123', 'users/u9']);
  });
});

describe('deleteAccountData', () => {
  test('deletes the org with the profile when the user owns it', async () => {
    docs['organizations/orgA'] = { ownerId: 'u1' };
    await deleteAccountData('u1', 'orgA');
    expect(batch.delete.mock.calls.map(([ref]) => ref.path)).toEqual(['organizations/orgA', 'users/u1']);
    expect(batch.commit).toHaveBeenCalledTimes(1);
  });

  test('deletes only the profile when someone else owns the org', async () => {
    docs['organizations/orgA'] = { ownerId: 'other' };
    await deleteAccountData('u1', 'orgA');
    expect(batch.delete.mock.calls.map(([ref]) => ref.path)).toEqual(['users/u1']);
  });
});
