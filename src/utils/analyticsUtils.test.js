import {
  buildSalesLossMap,
  computeVelocityData,
  computeSlowMovers,
  computeOverstockedProducts,
  computeProductSales,
  enrichWithMargins,
  computeBestSellers,
  computeLeastSellers,
  computeDeadStock,
  computeRevenueByGroup,
  computeTopRevenue,
  computeTotals,
  computeCapitalTiedUp,
} from './analyticsUtils';

// No jest.mock() anywhere in this file — these are pure functions,
// so real data in, real assertions out.

describe('buildSalesLossMap', () => {
  test('aggregates multiple sale logs for the same product', () => {
    const saleLogs = [
      { productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 3 },
      { productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 5 },
    ];
    const map = buildSalesLossMap(saleLogs, []);
    expect(map.p1).toEqual({ id: 'p1', name: 'Widget', group: 'Hardware', totalSold: 8, totalLost: 0 });
  });

  test('tracks sales and write-offs on the same product independently', () => {
    const saleLogs = [{ productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 10 }];
    const lossLogs = [{ productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 2 }];
    const map = buildSalesLossMap(saleLogs, lossLogs);
    expect(map.p1.totalSold).toBe(10);
    expect(map.p1.totalLost).toBe(2);
  });

  test('keeps separate entries per product id', () => {
    const saleLogs = [
      { productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 3 },
      { productId: 'p2', productName: 'Gadget', productGroup: 'Electronics', quantity: 7 },
    ];
    const map = buildSalesLossMap(saleLogs, []);
    expect(Object.keys(map).sort()).toEqual(['p1', 'p2']);
    expect(map.p2.totalSold).toBe(7);
  });
});

describe('computeVelocityData', () => {
  const salesLossMap = {
    p1: { id: 'p1', name: 'Widget', group: 'Hardware', totalSold: 30, totalLost: 0 },
    p2: { id: 'p2', name: 'Gadget', group: 'Electronics', totalSold: 10, totalLost: 0 },
    p3: { id: 'p3', name: 'NeverSold', group: 'Misc', totalSold: 0, totalLost: 4 },
  };

  test('computes units/day for a fixed period and excludes never-sold products', () => {
    const result = computeVelocityData(salesLossMap, 30);
    expect(result.map((p) => p.id)).toEqual(['p1', 'p2']); // p3 filtered out, sorted desc
    expect(result.find((p) => p.id === 'p1').avgPerDay).toBe(1);
    expect(result.find((p) => p.id === 'p2').avgPerDay).toBe(0.33);
  });

  test('sorts by totalSold descending', () => {
    const result = computeVelocityData(salesLossMap, 30);
    expect(result[0].id).toBe('p1');
    expect(result[1].id).toBe('p2');
  });

  test('avgPerDay is null for "all time" (days = 0)', () => {
    const result = computeVelocityData(salesLossMap, 0);
    expect(result.every((p) => p.avgPerDay === null)).toBe(true);
  });
});

describe('computeSlowMovers', () => {
  const velocityData = [
    { id: 'p1', avgPerDay: 0.5 },
    { id: 'p2', avgPerDay: 3 },
    { id: 'p3', avgPerDay: 2 },
  ];

  test('filters products strictly below the threshold', () => {
    const result = computeSlowMovers(velocityData, 2, true);
    expect(result.map((p) => p.id)).toEqual(['p1']);
  });

  test('a product exactly at the threshold is not considered slow', () => {
    const result = computeSlowMovers(velocityData, 2, true);
    expect(result.find((p) => p.id === 'p3')).toBeUndefined();
  });

  test('returns an empty array for "all time"', () => {
    expect(computeSlowMovers(velocityData, 2, false)).toEqual([]);
  });
});

describe('computeOverstockedProducts', () => {
  const products = [
    { id: 'p1', name: 'FastMover', stock: 100 },   // sells fast — should NOT be overstocked
    { id: 'p2', name: 'SlowMover', stock: 100 },   // sells slowly — SHOULD be overstocked
    { id: 'p3', name: 'NeverSold', stock: 50 },    // zero velocity, has stock — flagged, infinite supply
    { id: 'p4', name: 'OutOfStock', stock: 0 },    // zero velocity, no stock — not flagged
  ];

  test('REGRESSION: uses real per-product velocity instead of always falling back to 0', () => {
    // p1 sells 10/day -> 100 stock = 10 days of supply, well under the 60-day threshold.
    // Before the fix, velocity always evaluated to 0 here, which would have
    // incorrectly flagged p1 as overstocked with "Infinity" days of supply.
    const velocityData = [{ id: 'p1', avgPerDay: 10 }];
    const result = computeOverstockedProducts(products.slice(0, 1), velocityData, 60, true);
    expect(result).toEqual([]);
  });

  test('flags a product whose days of supply exceeds the threshold', () => {
    // p2 sells 1/day -> 100 stock = 100 days of supply, over the 60-day threshold.
    const velocityData = [{ id: 'p2', avgPerDay: 1 }];
    const result = computeOverstockedProducts([products[1]], velocityData, 60, true);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 'p2', velocity: 1, daysOfSupply: 100 });
  });

  test('flags zero-velocity products that still have stock, with infinite days of supply', () => {
    const result = computeOverstockedProducts([products[2]], [], 60, true);
    expect(result).toHaveLength(1);
    expect(result[0].daysOfSupply).toBe(Infinity);
  });

  test('does not flag zero-velocity products with no stock', () => {
    const result = computeOverstockedProducts([products[3]], [], 60, true);
    expect(result).toEqual([]);
  });

  test('returns nothing for "all time" regardless of stock or velocity', () => {
    const velocityData = [{ id: 'p2', avgPerDay: 1 }];
    const result = computeOverstockedProducts(products, velocityData, 60, false);
    expect(result).toEqual([]);
  });

  test('sorts infinite-supply products first, then by days of supply descending', () => {
    const mixedProducts = [
      { id: 'a', stock: 10 },  // finite, low days of supply
      { id: 'b', stock: 50 },  // infinite (never sold)
      { id: 'c', stock: 200 }, // finite, high days of supply
    ];
    const velocityData = [
      { id: 'a', avgPerDay: 5 },   // 2 days of supply
      { id: 'c', avgPerDay: 1 },   // 200 days of supply
    ];
    const result = computeOverstockedProducts(mixedProducts, velocityData, 0, true);
    expect(result.map((p) => p.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('computeProductSales', () => {
  const products = [
    { id: 'p1', sellingPrice: 100, costPrice: 60 },
    { id: 'p2', costPrice: 40 }, // sellingPrice genuinely unset (not just 0)
  ];

  test('uses an explicit salePrice on the log when present', () => {
    const saleLogs = [{ productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 2, salePrice: 90 }];
    const map = computeProductSales(saleLogs, products);
    expect(map.p1.totalRevenue).toBe(180);
  });

  test('falls back to unitPrice when salePrice is absent', () => {
    const saleLogs = [{ productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 2, unitPrice: 80 }];
    const map = computeProductSales(saleLogs, products);
    expect(map.p1.totalRevenue).toBe(160);
  });

  test('falls back to the product sellingPrice when the log has no price', () => {
    const saleLogs = [{ productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 3 }];
    const map = computeProductSales(saleLogs, products);
    expect(map.p1.totalRevenue).toBe(300); // 3 * 100
  });

  test('falls back to costPrice when sellingPrice is unset', () => {
    const saleLogs = [{ productId: 'p2', productName: 'Gadget', productGroup: 'Electronics', quantity: 2 }];
    const map = computeProductSales(saleLogs, products);
    expect(map.p2.totalRevenue).toBe(80); // 2 * 40 costPrice
  });

  test('falls back to 0 when no price is available anywhere', () => {
    const saleLogs = [{ productId: 'p3', productName: 'Unknown', productGroup: 'Misc', quantity: 5 }];
    const map = computeProductSales(saleLogs, []);
    expect(map.p3.totalRevenue).toBe(0);
  });

  test('accumulates units and revenue across multiple logs for the same product', () => {
    const saleLogs = [
      { productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 1, salePrice: 100 },
      { productId: 'p1', productName: 'Widget', productGroup: 'Hardware', quantity: 2, salePrice: 100 },
    ];
    const map = computeProductSales(saleLogs, products);
    expect(map.p1.totalUnits).toBe(3);
    expect(map.p1.totalRevenue).toBe(300);
  });
});

describe('enrichWithMargins', () => {
  const products = [
    { id: 'p1', sellingPrice: 100, costPrice: 60 },
    { id: 'p2', sellingPrice: 0, costPrice: 40 },
    { id: 'p3', sellingPrice: 50, costPrice: 0 },
  ];

  test('computes margin percentage correctly', () => {
    const map = { p1: { id: 'p1', totalUnits: 1, totalRevenue: 100 } };
    const [result] = enrichWithMargins(map, products);
    expect(result.avgMargin).toBe('40.0'); // (100-60)/100 * 100
  });

  test('margin is null when selling price is missing', () => {
    const map = { p2: { id: 'p2', totalUnits: 1, totalRevenue: 40 } };
    const [result] = enrichWithMargins(map, products);
    expect(result.avgMargin).toBeNull();
  });

  test('margin is null when cost price is missing', () => {
    const map = { p3: { id: 'p3', totalUnits: 1, totalRevenue: 50 } };
    const [result] = enrichWithMargins(map, products);
    expect(result.avgMargin).toBeNull();
  });
});

describe('computeBestSellers / computeLeastSellers', () => {
  const enriched = [
    { id: 'p1', totalUnits: 5 },
    { id: 'p2', totalUnits: 20 },
    { id: 'p3', totalUnits: 1 },
  ];

  test('bestSellers sorts by units descending', () => {
    expect(computeBestSellers(enriched).map((p) => p.id)).toEqual(['p2', 'p1', 'p3']);
  });

  test('leastSellers sorts by units ascending and excludes zero-unit entries', () => {
    const withZero = [...enriched, { id: 'p4', totalUnits: 0 }];
    const result = computeLeastSellers(withZero);
    expect(result.map((p) => p.id)).toEqual(['p3', 'p1', 'p2']);
  });
});

describe('computeDeadStock', () => {
  const products = [
    { id: 'p1', stock: 10 }, // sold
    { id: 'p2', stock: 5 },  // never sold, has stock -> dead stock
    { id: 'p3', stock: 0 },  // never sold, but no stock -> not dead stock
  ];
  const productSalesMap = { p1: { totalUnits: 3 } };

  test('flags unsold products with stock on hand', () => {
    const result = computeDeadStock(products, productSalesMap);
    expect(result.map((p) => p.id)).toEqual(['p2']);
  });
});

describe('computeRevenueByGroup', () => {
  test('sums revenue per group and sorts descending', () => {
    const enriched = [
      { group: 'Hardware', totalRevenue: 100 },
      { group: 'Electronics', totalRevenue: 250 },
      { group: 'Hardware', totalRevenue: 50.6 },
    ];
    const result = computeRevenueByGroup(enriched);
    expect(result).toEqual([
      { name: 'Electronics', value: 250 },
      { name: 'Hardware', value: 151 }, // 150.6 rounded
    ]);
  });
});

describe('computeTopRevenue', () => {
  test('sorts by revenue descending', () => {
    const enriched = [
      { id: 'p1', totalRevenue: 100 },
      { id: 'p2', totalRevenue: 500 },
    ];
    expect(computeTopRevenue(enriched).map((p) => p.id)).toEqual(['p2', 'p1']);
  });
});

describe('computeTotals', () => {
  test('sums revenue and units across all products', () => {
    const enriched = [
      { totalRevenue: 100, totalUnits: 2 },
      { totalRevenue: 250, totalUnits: 5 },
    ];
    expect(computeTotals(enriched)).toEqual({ totalRevenue: 350, totalUnitsSold: 7 });
  });
});

describe('computeCapitalTiedUp', () => {
  test('returns stock value when cost price is known', () => {
    expect(computeCapitalTiedUp({ stock: 10, costPrice: 25 })).toBe(250);
  });

  test('returns null when cost price is unknown', () => {
    expect(computeCapitalTiedUp({ stock: 10, costPrice: 0 })).toBeNull();
    expect(computeCapitalTiedUp({ stock: 10 })).toBeNull();
  });
});
