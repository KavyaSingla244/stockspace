// Shapes of the Firestore documents. firestore.rules enforces the same
// fields server-side; keep the two in step.
import type { Timestamp, FieldValue } from 'firebase/firestore';

export type Role = 'admin' | 'manager' | 'viewer';

export type TransactionType =
  | 'restock' | 'sale' | 'writeoff' | 'return' | 'adjustment' | 'created' | 'delete';

export interface Product {
  id: string;
  orgId: string;
  name: string;
  group: string;
  stock: number;
  moq: number;
  minStock?: number;
  costPrice?: number;
  sellingPrice?: number;
  supplier?: string;
  notes?: string;
  lastLogId?: string;
  createdAt?: Date | Timestamp;
}

/** A product as entered in the add/import form, before it has an id. */
export type NewProduct = Omit<Product, 'id' | 'orgId' | 'lastLogId' | 'createdAt'>;

export interface ActivityLogEntry {
  id?: string;
  orgId: string;
  productId: string;
  productName: string;
  productGroup: string;
  userId: string;
  userName: string;
  transactionType: TransactionType;
  delta: number;
  quantity: number;
  oldStock: number;
  newStock: number;
  notes?: string;
  timestamp: Timestamp | FieldValue;
}

/** The parts of a Firebase Auth user the app writes into logs and profiles. */
export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export interface UserProfile {
  name: string;
  email: string;
  role: Role;
  orgId: string;
  inviteId?: string;
  createdAt: Date | Timestamp;
}

export interface Invite {
  id: string;
  email: string;
  orgId: string;
  orgName: string;
  role: Role;
  invitedBy: string;
  createdAt: Date | Timestamp;
}
