const test = require('node:test');
const assert = require('node:assert/strict');
const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');
const reports = require('../lib/reports');

// In-memory order shaped like the result of POST /api/orders. No store access.
test('invoice GST and total match the amount billed for an HSN 5% item', () => {
  const items = [{ id: 1, sku: 'RICE', name: 'Rice', hsn: '1006', price: 640, qty: 1 }];
  const billed = pricing.computeTotals(items, '');
  const order = { id: 1009, date: '01/01/2022', customer: 'Test Customer', items,
    coupon: '', subtotal: billed.subtotal, discount: billed.discount,
    tax: billed.tax, total: billed.total };

  const figures = invoice.computeInvoiceFigures(order);
  assert.equal(figures.rows[0].gstPercent, 5);
  assert.equal(figures.tax, 32);
  assert.equal(figures.total, 672);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('historical invoice keeps the billed discount after a coupon becomes inactive', () => {
  const items = [{ id: 2, sku: 'TEA', name: 'Tea', hsn: '0902', price: 1000, qty: 1 }];
  const order = { id: 1010, date: '01/11/2021', customer: 'Test Customer', items,
    coupon: 'DIWALI20', subtotal: 1000, discount: 200, tax: 144, total: 944 };

  const figures = invoice.computeInvoiceFigures(order);
  assert.equal(figures.discount, 200);
  assert.equal(figures.rows[0].lineTax, 144);
  assert.equal(figures.tax, 144);
  assert.equal(figures.total, 944);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('invoice line GST and total expose an inconsistent recorded order', () => {
  const items = [{ id: 3, sku: 'TEA', name: 'Tea', hsn: '0902', price: 100, qty: 1 }];
  const order = { id: 1011, date: '01/01/2022', customer: 'Test Customer', items,
    coupon: '', subtotal: 100, discount: 0, tax: 5, total: 105 };
  const figures = invoice.computeInvoiceFigures(order);
  const reconciliation = reports.getGstReconciliation({ orders: [order] });

  assert.equal(figures.rows[0].lineTax, 18);
  assert.equal(figures.tax, 18);
  assert.equal(figures.total, 118);
  assert.equal(reconciliation.mismatchCount, 1);
  assert.equal(reconciliation.rows[0].matched, false);
});
