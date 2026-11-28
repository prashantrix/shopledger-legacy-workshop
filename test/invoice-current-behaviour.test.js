const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const orders = require('../lib/orders');
const invoice = require('../lib/invoice');
const reports = require('../lib/reports');

function billedOrder(items, coupon) {
  const totals = pricing.computeTotals(items, coupon || '');
  const db = { nextOrderId: 1001, orders: [] };
  const order = orders.add(db, {
    date: '01/01/2022',
    customer: 'Test Customer',
    items,
    coupon: coupon || '',
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    total: totals.total
  });
  return { db, order };
}

test('invoice uses the billed HSN 5% GST rate', () => {
  const items = [{ id: 1, sku: 'RICE', name: 'Rice', hsn: '1006', price: 100, qty: 1 }];
  const { db, order } = billedOrder(items);
  const figures = invoice.computeInvoiceFigures(order);
  const reconciliation = reports.getGstReconciliation(db);

  assert.equal(order.tax, 5);
  assert.equal(order.total, 105);
  assert.equal(figures.rows[0].gstPercent, 5);
  assert.equal(figures.tax, 5);
  assert.equal(figures.cgst, 2.5);
  assert.equal(figures.sgst, 2.5);
  assert.equal(figures.total, 105);
  assert.equal(reconciliation.rows[0].delta, 0);
  assert.equal(reconciliation.rows[0].matched, true);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('SAVE10 invoice discount and GST match billed values', () => {
  const items = [{ id: 2, sku: 'TEA', name: 'Tea', hsn: '0902', price: 1000, qty: 1 }];
  const { db, order } = billedOrder(items, 'SAVE10');
  const figures = invoice.computeInvoiceFigures(order);
  const reconciliation = reports.getGstReconciliation(db);

  assert.equal(order.discount, 100);
  assert.equal(order.tax, 162);
  assert.equal(order.total, 1062);
  assert.equal(figures.discount, 100);
  assert.equal(figures.tax, 162);
  assert.equal(figures.total, 1062);
  assert.equal(reconciliation.mismatchCount, 0);
  assert.equal(reconciliation.rows[0].delta, 0);
  assert.equal(reconciliation.rows[0].matched, true);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('invoice respects WHOLESALE15 discount cap', () => {
  const items = [{ id: 3, sku: 'TEA-BULK', name: 'Bulk Tea', hsn: '0902', price: 3000, qty: 1 }];
  const { order } = billedOrder(items, 'WHOLESALE15');
  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(order.discount, 400);
  assert.equal(order.tax, 468);
  assert.equal(order.total, 3068);
  assert.equal(figures.discount, 400);
  assert.equal(figures.tax, 468);
  assert.equal(figures.total, 3068);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});
