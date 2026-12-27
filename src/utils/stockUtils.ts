import {
  doc, runTransaction, collection, serverTimestamp,
  updateDoc, writeBatch, query, where, getDocs,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { ActivityLogEntry, AppUser, NewProduct, Product, TransactionType } from '../types';

interface TransactionInfo {
  label: string;
  direction: 1 | -1 | 0;
  color: string;
  bg: string;
  description: string;
}

export const TRANSACTION_TYPES: Record<TransactionType, TransactionInfo> = {
  restock:    { label: 'Restock',    direction: +1, color: '#16a34a', bg: '#f0fdf4', description: 'Received new stock from supplier' },
  sale:       { label: 'Sale',       direction: -1, color: '#3b82f6', bg: '#eff6ff', description: 'Sold to customer' },
  writeoff:   { label: 'Write-off',  direction: -1, color: '#f97316', bg: '#fff7ed', description: 'Expired, damaged, or lost stock' },
  return:     { label: 'Return',     direction: +1, color: '#8b5cf6', bg: '#f5f3ff', description: 'Customer return' },
  adjustment: { label: 'Adjustment', direction:  0, color: '#64748b', bg: '#f8fafc', description: 'Manual correction of stock count' },
  created:    { label: 'Created',    direction: +1, color: '#0ea5e9', bg: '#f0f9ff', description: 'Product added to inventory' },
  delete:     { label: 'Deleted',    direction: -1, color: '#dc2626', bg: '#fef2f2', description: 'Product removed from inventory' },
};

// Applies a stock movement and writes its audit-log entry in ONE Firestore
// transaction: either both land or neither does. The log write goes through
// `transaction.set` (not `addDoc`), so a transaction retry under contention
// cannot leave duplicate or orphaned log entries.
//
// The product's `lastLogId` points at the new entry. firestore.rules uses it
// to reject any stock change that doesn't come with a matching log entry, so
// this guarantee holds even for clients that skip this function.
export async function updateStock(
  product: Pick<Product, 'id' | 'name' | 'group'>,
  quantity: number | string,
  transactionType: TransactionType,
  user: AppUser,
  orgId: string,
  note: string = '',
): Promise<void> {
  const productRef = doc(db, 'products', product.id);

  if (!quantity || isNaN(Number(quantity)) || Number(quantity) === 0)
    throw new Error('Please enter a valid quantity.');

  const txn = TRANSACTION_TYPES[transactionType];
  if (!txn) throw new Error('Invalid transaction type.');

  const rawQty = parseInt(String(quantity), 10);

  if (transactionType !== 'adjustment' && rawQty <= 0)
    throw new Error('Quantity must be a positive number.');

  const trimmedNote = note?.trim();

  await runTransaction(db, async (transaction) => {
    const productDoc = await transaction.get(productRef);
    if (!productDoc.exists()) throw new Error('Product not found.');

    const currentStock: number = productDoc.data().stock;
    const logRef = doc(collection(db, 'activityLog'));

    const delta = transactionType === 'adjustment'
      ? rawQty
      : txn.direction * rawQty;

    if (delta < 0 && currentStock + delta < 0)
      throw new Error(
        `Cannot reduce stock by ${Math.abs(delta)}. Current stock is only ${currentStock}.`
      );

    transaction.update(productRef, { stock: currentStock + delta, lastLogId: logRef.id });

    const logEntry: ActivityLogEntry = {
      orgId,
      productId:    product.id,
      productName:  product.name,
      productGroup: product.group,
      userId:       user.uid,
      userName:     user.displayName || user.email || '',
      transactionType,
      delta,
      quantity:     Math.abs(delta),
      oldStock:     currentStock,
      newStock:     currentStock + delta,
      timestamp:    serverTimestamp(),
    };
    if (trimmedNote) logEntry.notes = trimmedNote;

    transaction.set(logRef, logEntry);
  });
}


export async function updateProductDetails(
  productId: string,
  updates: Partial<NewProduct>,
  orgId: string,
): Promise<void> {
  await updateDoc(doc(db, 'products', productId), updates);

  if (updates.name && orgId) {
    try {
      await syncProductNameInLogs(productId, updates.name, orgId);
    } catch (err) {
      const e = err as { message?: string; code?: string };
      console.error('syncProductNameInLogs failed:', e.message, e.code);
    }
  }
}

export async function updateMinStock(productId: string, minStock: number | string): Promise<void> {
  await updateDoc(doc(db, 'products', productId), { minStock: Number(minStock) });
}

// Deletes the product and logs the removal atomically. Stock is read inside
// the transaction so the log records the real final count, not a possibly
// stale value from the UI.
export async function deleteProduct(
  product: Pick<Product, 'id' | 'name' | 'group'>,
  user: AppUser,
  orgId: string,
): Promise<void> {
  const productRef = doc(db, 'products', product.id);

  await runTransaction(db, async (transaction) => {
    const productDoc = await transaction.get(productRef);
    if (!productDoc.exists()) throw new Error('Product not found.');

    const stock: number = productDoc.data().stock ?? 0;

    transaction.delete(productRef);
    transaction.set(doc(collection(db, 'activityLog')), {
      orgId,
      productId:    product.id,
      productName:  product.name,
      productGroup: product.group,
      userId:       user.uid,
      userName:     user.displayName || user.email || '',
      transactionType: 'delete',
      delta:    -stock,
      quantity:  stock,
      oldStock:  stock,
      newStock:  0,
      timestamp: serverTimestamp(),
    });
  });
}

// Firestore allows 500 writes per batch; each product takes two (product +
// its "created" log entry), so 249 products per batch keeps both together.
export const PRODUCTS_PER_BATCH = 249;

// Creates products together with their "created" audit entries. Each product
// is committed in the same batch as its log entry, so a product can never
// exist without the record of who added it.
export async function createProducts(
  products: NewProduct[],
  user: AppUser,
  orgId: string,
): Promise<string[]> {
  for (const p of products) {
    if (!Number.isInteger(p.stock) || p.stock < 0)
      throw new Error(`Stock for "${p.name}" must be a whole number of 0 or more.`);
  }

  const ids: string[] = [];
  for (let i = 0; i < products.length; i += PRODUCTS_PER_BATCH) {
    const batch = writeBatch(db);
    for (const product of products.slice(i, i + PRODUCTS_PER_BATCH)) {
      const productRef = doc(collection(db, 'products'));
      const logRef = doc(collection(db, 'activityLog'));
      batch.set(productRef, { ...product, orgId, createdAt: new Date(), lastLogId: logRef.id });
      batch.set(logRef, {
        orgId,
        productId:    productRef.id,
        productName:  product.name,
        productGroup: product.group,
        userId:       user.uid,
        userName:     user.displayName || user.email || '',
        transactionType: 'created',
        delta:    product.stock,
        quantity: product.stock,
        oldStock: 0,
        newStock: product.stock,
        timestamp: serverTimestamp(),
      });
      ids.push(productRef.id);
    }
    await batch.commit();
  }
  return ids;
}

// The activity log is append-only (enforced in firestore.rules). The one edit
// allowed is refreshing the denormalised product name, and the rules check it
// against the product's actual current name.
export async function syncProductNameInLogs(productId: string, newName: string, orgId: string): Promise<void> {
  // Query uses the existing composite index: orgId ASC + productId ASC + timestamp DESC
  const q = query(
    collection(db, 'activityLog'),
    where('orgId',     '==', orgId),
    where('productId', '==', productId)
  );

  const snap = await getDocs(q);
  if (snap.empty) return;

  // Batch in chunks of 499 to respect Firestore limit
  const chunks: (typeof snap.docs)[] = [];
  for (let i = 0; i < snap.docs.length; i += 499)
    chunks.push(snap.docs.slice(i, i + 499));

  for (const chunk of chunks) {
    const batch = writeBatch(db);
    chunk.forEach(d => batch.update(d.ref, { productName: newName }));
    await batch.commit();
  }
}