vi.mock('../../firebase');
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StatCard, MiniActivityRow } from './Widgets';

test('StatCard links to its page when given a destination', () => {
  render(<MemoryRouter><StatCard icon="📦" label="Products" value={12} sub="3 groups" to="/stock" /></MemoryRouter>);
  expect(screen.getByRole('link')).toHaveAttribute('href', '/stock');
  expect(screen.getByText('12')).toBeInTheDocument();
  expect(screen.getByText('3 groups')).toBeInTheDocument();
});

test('StatCard without a destination is not a link', () => {
  render(<StatCard icon="📦" label="Products" value={12} />);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});

test('MiniActivityRow shows the product and signed change', () => {
  render(<MiniActivityRow log={{ transactionType: 'sale', delta: -7, productName: 'Blue Pen', userName: 'Asha', timestamp: null }} />);
  expect(screen.getByText('Blue Pen')).toBeInTheDocument();
  expect(screen.getByText(/-7|−7/)).toBeInTheDocument();
});
