import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import AddProductModal from './AddProductModal';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { createProducts } from '../utils/stockUtils';
import * as XLSX from 'xlsx';

// Mock collaborators so this file tests AddProductModal in isolation —
// stockUtils and Firestore behavior are already covered by their own
// dedicated test suites.
jest.mock('../firebase');

jest.mock('../context/AuthContext', () => ({ useAuth: jest.fn() }));

jest.mock('../utils/stockUtils', () => ({ createProducts: jest.fn() }));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
}));

jest.mock('xlsx', () => ({
  read: jest.fn(),
  utils: { sheet_to_json: jest.fn() },
}));

const baseUser = { uid: 'u1', email: 'kavya@example.com', displayName: 'Kavya' };

// Deterministic stand-in for the browser's FileReader so file-upload tests
// don't depend on actually parsing binary Excel content — XLSX.read /
// sheet_to_json are mocked separately to control the parsed rows directly.
class FakeFileReader {
  readAsBinaryString() {
    this.onload({ target: { result: 'fake-binary-content' } });
  }
}

beforeEach(() => {
  jest.resetAllMocks();
  useAuth.mockReturnValue({ currentUser: baseUser });
  collection.mockImplementation((_db, name) => ({ __col: name }));
  query.mockImplementation((...args) => ({ __query: args }));
  where.mockImplementation((...args) => ({ __where: args }));
  getDocs.mockResolvedValue({ empty: true, docs: [] }); // default: no duplicates anywhere
  createProducts.mockResolvedValue(['new-product-id']);
  global.FileReader = FakeFileReader;
});

function fillRequiredManualFields({ name = 'Widget', group = 'Hardware', stock = '10', moq = '5' } = {}) {
  fireEvent.change(screen.getByPlaceholderText('e.g. Basmati Rice 5kg'), { target: { value: name } });
  fireEvent.change(screen.getByPlaceholderText('e.g. Grains'), { target: { value: group } });
  fireEvent.change(screen.getByPlaceholderText('0'), { target: { value: stock } });
  fireEvent.change(screen.getByPlaceholderText('50'), { target: { value: moq } });
}

describe('rendering', () => {
  test('defaults to the Manual Entry tab with required fields visible', () => {
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    expect(screen.getByText('Add Products')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('e.g. Basmati Rice 5kg')).toBeInTheDocument();
    expect(screen.getByText('Add Product')).toBeInTheDocument();
  });

  test('switches to the Excel import tab', () => {
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fireEvent.click(screen.getByText('Import from Excel'));
    expect(screen.getByText('Required columns (row 1):')).toBeInTheDocument();
  });
});

describe('manual entry validation', () => {
  test('rejects submission when required fields are empty', () => {
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fireEvent.click(screen.getByText('Add Product'));
    expect(screen.getByText('Name, group, stock, and MOQ are required.')).toBeInTheDocument();
    expect(createProducts).not.toHaveBeenCalled();
  });

  test('rejects negative stock or MOQ', () => {
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fillRequiredManualFields({ stock: '-5' });
    fireEvent.click(screen.getByText('Add Product'));
    expect(screen.getByText('Stock and MOQ must be valid non-negative numbers.')).toBeInTheDocument();
  });

  test('rejects fractional stock', () => {
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fillRequiredManualFields({ stock: '2.5' });
    fireEvent.click(screen.getByText('Add Product'));
    expect(screen.getByText('Stock must be a whole number.')).toBeInTheDocument();
    expect(createProducts).not.toHaveBeenCalled();
  });

  test('rejects an invalid Min Stock value', () => {
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fillRequiredManualFields();
    fireEvent.change(screen.getByPlaceholderText('e.g. 20'), { target: { value: '-3' } });
    fireEvent.click(screen.getByText('Add Product'));
    expect(screen.getByText('Min Stock must be a valid non-negative number.')).toBeInTheDocument();
  });

  test('rejects a negative Cost Price value', () => {
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fillRequiredManualFields();
    fireEvent.change(screen.getByPlaceholderText('e.g. 250.00'), { target: { value: '-25' } });
    fireEvent.click(screen.getByText('Add Product'));
    expect(screen.getByText('Cost Price must be a valid non-negative number.')).toBeInTheDocument();
  });
});

describe('manual entry — happy path', () => {
  test('creates the product directly when no duplicate exists', async () => {
    const onClose = jest.fn();
    render(<AddProductModal onClose={onClose} orgId="org-1" />);
    fillRequiredManualFields({ name: 'Widget', group: 'Hardware', stock: '10', moq: '5' });
    fireEvent.click(screen.getByText('Add Product'));

    await waitFor(() => expect(createProducts).toHaveBeenCalled());

    const [[payload], user, org] = createProducts.mock.calls[0];
    expect(payload).toEqual({ name: 'Widget', group: 'Hardware', stock: 10, moq: 5 });
    expect(user).toBe(baseUser);
    expect(org).toBe('org-1');
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  test('includes optional fields only when the user fills them in', async () => {
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fillRequiredManualFields();
    fireEvent.change(screen.getByPlaceholderText('e.g. 20'), { target: { value: '4' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. 250.00'), { target: { value: '99' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. Reliance Fresh Wholesale'), { target: { value: 'Acme Co' } });
    fireEvent.click(screen.getByText('Add Product'));

    await waitFor(() => expect(createProducts).toHaveBeenCalled());
    const [[payload]] = createProducts.mock.calls[0];
    expect(payload).toMatchObject({ minStock: 4, costPrice: 99, supplier: 'Acme Co' });
  });
});

describe('manual entry — duplicate detection', () => {
  test('shows a warning instead of creating immediately when the name already exists', async () => {
    getDocs.mockResolvedValueOnce({ empty: false, docs: [{}] });
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fillRequiredManualFields({ name: 'Widget' });
    fireEvent.click(screen.getByText('Add Product'));

    await waitFor(() =>
      expect(screen.getByText(/A product named "Widget" already exists/)).toBeInTheDocument()
    );
    expect(createProducts).not.toHaveBeenCalled();
  });

  test('"Add Anyway" creates the product despite the duplicate warning', async () => {
    getDocs.mockResolvedValueOnce({ empty: false, docs: [{}] });
    const onClose = jest.fn();
    render(<AddProductModal onClose={onClose} orgId="org-1" />);
    fillRequiredManualFields({ name: 'Widget' });
    fireEvent.click(screen.getByText('Add Product'));
    await waitFor(() => screen.getByText('Add Anyway'));

    fireEvent.click(screen.getByText('Add Anyway'));

    await waitFor(() => expect(createProducts).toHaveBeenCalled());
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  test('"Cancel" dismisses the warning without creating anything', async () => {
    getDocs.mockResolvedValueOnce({ empty: false, docs: [{}] });
    render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fillRequiredManualFields({ name: 'Widget' });
    fireEvent.click(screen.getByText('Add Product'));
    await waitFor(() => screen.getByText('Cancel'));

    fireEvent.click(screen.getByText('Cancel'));

    expect(screen.queryByText(/already exists/)).not.toBeInTheDocument();
    expect(createProducts).not.toHaveBeenCalled();
  });
});

describe('excel import — parsing', () => {
  function uploadFile(container) {
    const file = new File(['dummy'], 'products.xlsx');
    const input = container.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });
  }

  test('parses a valid file and shows a preview', async () => {
    XLSX.read.mockReturnValue({ SheetNames: ['Sheet1'], Sheets: { Sheet1: {} } });
    XLSX.utils.sheet_to_json.mockReturnValue([
      { name: 'Widget', group: 'Hardware', stock: 10, moq: 5 },
      { name: 'Gadget', group: 'Electronics', stock: 20, moq: 8, costPrice: 99 },
    ]);
    const { container } = render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fireEvent.click(screen.getByText('Import from Excel'));
    uploadFile(container);

    await waitFor(() => expect(screen.getByText('Preview — 2 products found')).toBeInTheDocument());
    expect(screen.getByText('Widget')).toBeInTheDocument();
    expect(screen.getByText('Gadget')).toBeInTheDocument();
  });

  test('reports row-level errors instead of a preview when required columns are missing', async () => {
    XLSX.read.mockReturnValue({ SheetNames: ['Sheet1'], Sheets: { Sheet1: {} } });
    XLSX.utils.sheet_to_json.mockReturnValue([{ name: 'Widget' }]); // missing group/stock/moq
    const { container } = render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fireEvent.click(screen.getByText('Import from Excel'));
    uploadFile(container);

    await waitFor(() =>
      expect(screen.getByText(/Row 2: missing required fields/)).toBeInTheDocument()
    );
    expect(screen.queryByText(/Preview/)).not.toBeInTheDocument();
  });
});

describe('excel import — bulk duplicate detection and commit', () => {
  function uploadFile(container) {
    const file = new File(['dummy'], 'products.xlsx');
    const input = container.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });
  }

  beforeEach(() => {
    XLSX.read.mockReturnValue({ SheetNames: ['Sheet1'], Sheets: { Sheet1: {} } });
    XLSX.utils.sheet_to_json.mockReturnValue([{ name: 'Widget', group: 'Hardware', stock: 10, moq: 5 }]);
  });

  test('blocks the import and lists names that already exist', async () => {
    getDocs.mockResolvedValue({ docs: [{ data: () => ({ name: 'Widget' }) }] });
    const { container } = render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fireEvent.click(screen.getByText('Import from Excel'));
    uploadFile(container);
    await waitFor(() => screen.getByText('Preview — 1 products found'));

    fireEvent.click(screen.getByText('Import 1 Products'));

    await waitFor(() => expect(screen.getByText(/already exist/)).toBeInTheDocument());
    expect(within(screen.getByText(/already exist/).closest('div')).getByText('Widget')).toBeInTheDocument();
  });

  test('imports directly when there are no duplicates', async () => {
    getDocs.mockResolvedValue({ docs: [] }); // org has no existing products

    const onClose = jest.fn();
    jest.useFakeTimers();
    const { container } = render(<AddProductModal onClose={onClose} orgId="org-1" />);
    fireEvent.click(screen.getByText('Import from Excel'));
    uploadFile(container);
    await waitFor(() => screen.getByText('Preview — 1 products found'));

    fireEvent.click(screen.getByText('Import 1 Products'));

    await waitFor(() => expect(createProducts).toHaveBeenCalledTimes(1));
    expect(createProducts.mock.calls[0][0]).toHaveLength(1);
    expect(createProducts.mock.calls[0][2]).toBe('org-1');
    await waitFor(() => expect(screen.getByText(/imported successfully/)).toBeInTheDocument());

    jest.advanceTimersByTime(1500);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    jest.useRealTimers();
  });

  test('hands large imports to createProducts in one call (it does the batching)', async () => {
    const manyProducts = Array.from({ length: 600 }, (_, i) => ({
      name: `Product ${i}`, group: 'Hardware', stock: 1, moq: 1,
    }));
    XLSX.utils.sheet_to_json.mockReturnValue(manyProducts);
    getDocs.mockResolvedValue({ docs: [] });

    const { container } = render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fireEvent.click(screen.getByText('Import from Excel'));
    uploadFile(container);
    await waitFor(() => screen.getByText('Preview — 600 products found'));

    fireEvent.click(screen.getByText('Import 600 Products'));

    await waitFor(() => expect(createProducts).toHaveBeenCalledTimes(1));
    expect(createProducts.mock.calls[0][0]).toHaveLength(600);
  }, 10000);

  test('flags rows with fractional stock instead of importing them', async () => {
    XLSX.utils.sheet_to_json.mockReturnValue([{ name: 'Rice', group: 'Grains', stock: 2.5, moq: 1 }]);
    const { container } = render(<AddProductModal onClose={jest.fn()} orgId="org-1" />);
    fireEvent.click(screen.getByText('Import from Excel'));
    uploadFile(container);
    await waitFor(() => expect(screen.getByText(/Row 2: stock must be a whole number/)).toBeInTheDocument());
    expect(createProducts).not.toHaveBeenCalled();
  });
});
