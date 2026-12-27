import {
  updateStock,
  updateProductDetails,
  updateMinStock,
  deleteProduct,
  logProductCreated,
  deleteActivityLog,
  deleteActivityLogs,
} from './stockUtils';

import {
  doc,
  collection,
  runTransaction,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';

// Mock the firebase init module so we never touch a real project.
// Jest automatically uses src/__mocks__/firebase.js for this.
jest.mock('../firebase');

// Mock the Firestore SDK entirely — we only care that stockUtils calls
// these functions correctly, not that Firestore itself works.
//
// IMPORTANT: react-scripts test enables `resetMocks: true` by default,
// which wipes mock implementations before every single test — including
// ones defined inline here. So this factory only declares bare jest.fn()s;
// the actual behavior is (re)applied in beforeEach below, which runs
// after Jest's automatic reset.
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  collection: jest.fn(),
  runTransaction: jest.fn(),
  addDoc: jest.fn(),
  serverTimestamp: jest.fn(),
  deleteDoc: jest.fn(),
  updateDoc: jest.fn(),
  writeBatch: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  getDocs: jest.fn(),
  Timestamp: { fromDate: jest.fn() },
}));

const baseProduct = { id: 'prod-1', name: 'Widget', group: 'Hardware' };
const baseUser = { uid: 'user-1', displayName: 'Kavya Singla', email: 'kavya@example.com' };
const orgId = 'org-1';

// Wires runTransaction so the callback inside updateStock receives a fake
// transaction object backed by the given starting stock value.
function mockTransactionWithStock(stock, exists = true) {
  const txn = {
    get: jest.fn().mockResolvedValue({
      exists: () => exists,
      data: () => ({ stock }),
    }),
    update: jest.fn(),
    set: jest.fn(),
    delete: jest.fn(),
  };
  runTransaction.mockImplementation(async (_db, cb) => cb(txn));
  return txn;
}

beforeEach(() => {
  // Explicit reset (not relying on react-scripts' resetMocks default) so
  // this file behaves the same whether or not it's run via CRA.
  jest.resetAllMocks();
  doc.mockImplementation((_db, col, id) => ({ id, __col: col }));
  collection.mockImplementation((_db, name) => ({ __name: name }));
  addDoc.mockResolvedValue({ id: 'log-1' });
  deleteDoc.mockResolvedValue(undefined);
  updateDoc.mockResolvedValue(undefined);
  Timestamp.fromDate.mockImplementation((d) => ({ __date: d }));
});

describe('updateStock', () => {
  test('rejects empty, zero, or non-numeric quantity', async () => {
    await expect(updateStock(baseProduct, '', 'restock', baseUser, orgId))
      .rejects.toThrow('Please enter a valid quantity.');
    await expect(updateStock(baseProduct, '0', 'restock', baseUser, orgId))
      .rejects.toThrow('Please enter a valid quantity.');
    await expect(updateStock(baseProduct, 'abc', 'restock', baseUser, orgId))
      .rejects.toThrow('Please enter a valid quantity.');
  });

  test('rejects an unknown transaction type', async () => {
    await expect(updateStock(baseProduct, '5', 'bogus', baseUser, orgId))
      .rejects.toThrow('Invalid transaction type.');
  });

  test('rejects non-positive quantity for non-adjustment types', async () => {
    await expect(updateStock(baseProduct, '-5', 'sale', baseUser, orgId))
      .rejects.toThrow('Quantity must be a positive number.');
  });

  test('allows a negative quantity for adjustment type', async () => {
    const txn = mockTransactionWithStock(20);
    await updateStock(baseProduct, '-5', 'adjustment', baseUser, orgId);
    expect(txn.update).toHaveBeenCalledWith(expect.anything(), { stock: 15 });
  });

  test('rejects when the product document does not exist', async () => {
    mockTransactionWithStock(0, false);
    await expect(updateStock(baseProduct, '5', 'restock', baseUser, orgId))
      .rejects.toThrow('Product not found.');
  });

  test('rejects when the transaction would drive stock negative', async () => {
    mockTransactionWithStock(3);
    await expect(updateStock(baseProduct, '10', 'sale', baseUser, orgId))
      .rejects.toThrow('Cannot reduce stock by 10. Current stock is only 3.');
  });

  test('increases stock on restock and writes a matching activity log', async () => {
    const txn = mockTransactionWithStock(50);
    await updateStock(baseProduct, '20', 'restock', baseUser, orgId);

    expect(txn.update).toHaveBeenCalledWith(expect.anything(), { stock: 70 });
    expect(txn.set).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        transactionType: 'restock',
        delta: 20,
        oldStock: 50,
        newStock: 70,
        userName: 'Kavya Singla',
      })
    );
  });

  test('writes the activity log inside the transaction, never via addDoc', async () => {
    const txn = mockTransactionWithStock(50);
    await updateStock(baseProduct, '5', 'sale', baseUser, orgId);
    expect(txn.set).toHaveBeenCalledTimes(1);
    expect(addDoc).not.toHaveBeenCalled();
  });

  test('writes no log entry when the stock check fails', async () => {
    const txn = mockTransactionWithStock(3);
    await expect(updateStock(baseProduct, '10', 'sale', baseUser, orgId)).rejects.toThrow();
    expect(txn.update).not.toHaveBeenCalled();
    expect(txn.set).not.toHaveBeenCalled();
    expect(addDoc).not.toHaveBeenCalled();
  });

  test('decreases stock on sale', async () => {
    const txn = mockTransactionWithStock(50);
    await updateStock(baseProduct, '20', 'sale', baseUser, orgId);
    expect(txn.update).toHaveBeenCalledWith(expect.anything(), { stock: 30 });
  });

  test('falls back to email when displayName is missing', async () => {
    const txn = mockTransactionWithStock(50);
    await updateStock(baseProduct, '5', 'restock', { uid: 'u2', email: 'no-name@example.com' }, orgId);
    expect(txn.set).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ userName: 'no-name@example.com' })
    );
  });

  test('includes a trimmed note when one is provided', async () => {
    const txn = mockTransactionWithStock(50);
    await updateStock(baseProduct, '5', 'restock', baseUser, orgId, '  shipment delayed  ');
    expect(txn.set).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ notes: 'shipment delayed' })
    );
  });

  test('omits the notes field entirely when note is blank', async () => {
    const txn = mockTransactionWithStock(50);
    await updateStock(baseProduct, '5', 'restock', baseUser, orgId, '   ');
    const loggedEntry = txn.set.mock.calls[0][1];
    expect(loggedEntry).not.toHaveProperty('notes');
  });
});

describe('updateProductDetails', () => {
  test('passes the updates straight through to updateDoc', async () => {
    await updateProductDetails('prod-1', { name: 'New Name' });
    expect(updateDoc).toHaveBeenCalledWith(expect.anything(), { name: 'New Name' });
  });
});

describe('updateMinStock', () => {
  test('coerces the minStock value to a number', async () => {
    await updateMinStock('prod-1', '15');
    expect(updateDoc).toHaveBeenCalledWith(expect.anything(), { minStock: 15 });
  });
});

describe('deleteProduct', () => {
  test('deletes the product and logs it in the same transaction, using the stock read there', async () => {
    const txn = mockTransactionWithStock(12);
    // UI copy is stale (says 9); the log must record the transaction's read (12).
    const product = { id: 'prod-1', name: 'Widget', group: 'Hardware', stock: 9 };
    await deleteProduct(product, baseUser, orgId);

    expect(txn.delete).toHaveBeenCalledTimes(1);
    expect(deleteDoc).not.toHaveBeenCalled();
    expect(addDoc).not.toHaveBeenCalled();
    expect(txn.set).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        transactionType: 'delete',
        delta: -12,
        quantity: 12,
        oldStock: 12,
        newStock: 0,
      })
    );
  });

  test('rejects without writing anything when the product is already gone', async () => {
    const txn = mockTransactionWithStock(0, false);
    await expect(deleteProduct({ id: 'prod-1' }, baseUser, orgId)).rejects.toThrow('Product not found.');
    expect(txn.delete).not.toHaveBeenCalled();
    expect(txn.set).not.toHaveBeenCalled();
  });
});

describe('logProductCreated', () => {
  test('logs a created entry seeded from zero stock', async () => {
    const product = { id: 'prod-2', name: 'Gadget', group: 'Electronics', stock: 30 };
    await logProductCreated(product, baseUser, orgId);

    expect(addDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        transactionType: 'created',
        delta: 30,
        oldStock: 0,
        newStock: 30,
      })
    );
  });
});

describe('deleteActivityLog', () => {
  test('deletes the given log document', async () => {
    await deleteActivityLog('log-1');
    expect(deleteDoc).toHaveBeenCalled();
  });
});

describe('deleteActivityLogs', () => {
  test('returns 0 and skips batching when there is nothing to delete', async () => {
    getDocs.mockResolvedValue({ empty: true, docs: [] });
    const count = await deleteActivityLogs(orgId, new Date());
    expect(count).toBe(0);
    expect(writeBatch).not.toHaveBeenCalled();
  });

  test('deletes matched logs in a single batch when under the chunk size', async () => {
    const docs = Array.from({ length: 3 }, (_, i) => ({ ref: `ref-${i}` }));
    getDocs.mockResolvedValue({ empty: false, docs });
    const commit = jest.fn().mockResolvedValue(undefined);
    const batchDelete = jest.fn();
    writeBatch.mockReturnValue({ delete: batchDelete, commit });

    const count = await deleteActivityLogs(orgId, new Date());

    expect(count).toBe(3);
    expect(writeBatch).toHaveBeenCalledTimes(1);
    expect(batchDelete).toHaveBeenCalledTimes(3);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  test('splits deletions into 499-sized batches for large result sets', async () => {
    const docs = Array.from({ length: 600 }, (_, i) => ({ ref: `ref-${i}` }));
    getDocs.mockResolvedValue({ empty: false, docs });
    const commit = jest.fn().mockResolvedValue(undefined);
    const batchDelete = jest.fn();
    writeBatch.mockReturnValue({ delete: batchDelete, commit });

    const count = await deleteActivityLogs(orgId, new Date());

    expect(count).toBe(600);
    expect(writeBatch).toHaveBeenCalledTimes(2); // 499 + 101
    expect(commit).toHaveBeenCalledTimes(2);
  });
});