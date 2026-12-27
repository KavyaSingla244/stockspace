import {
  doc, getDoc, collection, writeBatch, addDoc, deleteDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { AppUser, Invite, Role } from '../types';

// Account and membership writes. Each function issues exactly the writes that
// firestore.rules expects (see rules-tests/), so keep the two in step.

export const ROLES: readonly Role[] = ['admin', 'manager', 'viewer'];

export class InviteError extends Error {}

export function inviteLink(inviteId: string, origin: string = window.location.origin): string {
  return `${origin}/signup?invite=${encodeURIComponent(inviteId)}`;
}

// Reads an invite before an account exists, so the signup page can show who
// it's for and reject a bad link before creating a login.
export async function getInvite(inviteId: string | null | undefined): Promise<Invite | null> {
  if (!inviteId) return null;
  const snap = await getDoc(doc(db, 'invites', inviteId));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Invite) : null;
}

// Creates the Firestore profile for a newly signed-in user, exactly once.
//  - With an invite: joins the invite's org with the invite's role and
//    consumes the invite, all in one batch.
//  - Without: founds a new org with this user as its admin, in one batch.
// Returns { created, role, orgId }.
export interface ProvisionOptions { name?: string; orgName?: string; inviteId?: string | null }
export interface ProvisionResult { created: boolean; role: Role; orgId: string }

export async function provisionAccount(
  user: AppUser,
  { name, orgName, inviteId }: ProvisionOptions = {},
): Promise<ProvisionResult> {
  const userRef = doc(db, 'users', user.uid);
  const existing = await getDoc(userRef);
  if (existing.exists()) {
    const { role, orgId } = existing.data();
    return { created: false, role, orgId };
  }

  const displayName = (name ?? user.displayName ?? '').trim().slice(0, 100);
  const email = user.email ?? '';
  const batch = writeBatch(db);

  if (inviteId) {
    const invite = await getInvite(inviteId);
    if (!invite) throw new InviteError('This invite link is invalid or has already been used.');
    if (email.toLowerCase() !== invite.email) {
      throw new InviteError(`This invite is for ${invite.email}. Sign up with that email address.`);
    }
    batch.set(userRef, {
      name: displayName, email, role: invite.role, orgId: invite.orgId,
      inviteId, createdAt: new Date(),
    });
    batch.delete(doc(db, 'invites', inviteId));
    await batch.commit();
    return { created: true, role: invite.role, orgId: invite.orgId };
  }

  const orgRef = doc(collection(db, 'organizations'));
  const orgDisplayName = (orgName?.trim() || `${displayName || email || 'My'}'s Organisation`).slice(0, 100);
  batch.set(orgRef, { name: orgDisplayName, ownerId: user.uid, createdAt: new Date() });
  batch.set(userRef, {
    name: displayName, email, role: 'admin', orgId: orgRef.id, createdAt: new Date(),
  });
  await batch.commit();
  return { created: true, role: 'admin', orgId: orgRef.id };
}

export async function createInvite(
  { email, role, orgId, orgName, invitedBy }:
  { email: string; role: Role; orgId: string; orgName?: string; invitedBy: string },
): Promise<string> {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new InviteError('Enter a valid email address.');
  if (!ROLES.includes(role)) throw new InviteError('Choose a valid role.');
  const ref = await addDoc(collection(db, 'invites'), {
    email: normalized, role, orgId, orgName: orgName || '', invitedBy, createdAt: new Date(),
  });
  return ref.id;
}

export async function revokeInvite(inviteId: string): Promise<void> {
  await deleteDoc(doc(db, 'invites', inviteId));
}

export async function removeMember(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid));
}

// Deletes the user's profile, plus the org itself if they own it, in one
// batch (the rules check ownership against the profile as it was before).
export async function deleteAccountData(uid: string, orgId: string | null | undefined): Promise<void> {
  const batch = writeBatch(db);
  if (orgId) {
    const org = await getDoc(doc(db, 'organizations', orgId));
    if (org.exists() && org.data().ownerId === uid) batch.delete(org.ref);
  }
  batch.delete(doc(db, 'users', uid));
  await batch.commit();
}
