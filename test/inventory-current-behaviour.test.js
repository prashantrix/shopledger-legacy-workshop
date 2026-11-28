const test = require('node:test');
const assert = require('node:assert/strict');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('DRY-001 rejects a sale above its sellable stock', () => {
  const product = { id: 1, sku: 'DRY-001', name: 'Dry Goods', stock: 3, reserved: 2 };

  assert.equal(inventory.getSellableStock(product), 1);
  assert.deepEqual(inventory.check([product], [{ id: product.id, qty: 2 }]), {
    ok: false,
    msg: 'Dry Goods is out of stock (1 sellable available)'
  });
  assert.equal(product.stock, 3);
  assert.equal(product.reserved, 2);
});

test('a quantity below sellable stock passes and reservation deducts physical stock', () => {
  const product = { id: 1, stock: 4, reserved: 2 };
  const items = [{ id: product.id, qty: 1 }];

  assert.equal(inventory.getSellableStock(product), 2);
  assert.deepEqual(inventory.check([product], items), { ok: true });
  inventory.reserve([product], items);

  assert.equal(product.stock, 3);
  assert.equal(product.reserved, 2);
  assert.equal(inventory.getSellableStock(product), 1);
});

test('cancelling a pending order reverses the original stock deduction', () => {
  const products = [{ id: 1, stock: 4, reserved: 2 }, { id: 2, stock: 5, reserved: 1 }];
  const items = [{ id: 1, qty: 1 }, { id: 2, qty: 2 }];
  const db = { products, orders: [], nextOrderId: 1007 };
  inventory.reserve(products, items);
  const order = orders.add(db, { date: '01/01/2022', status: 'pending', items });

  const result = orders.cancel(db, '1007', 'Customer cancelled');

  assert.deepEqual(result, { ok: true, order });
  assert.equal(order.status, 'cancelled');
  assert.equal(order.cancelReason, 'Customer cancelled');
  assert.deepEqual(products, [{ id: 1, stock: 4, reserved: 2 }, { id: 2, stock: 5, reserved: 1 }]);
  assert.deepEqual(products.map(inventory.getSellableStock), [2, 4]);
});

test('releasing an order line with id restores physical stock and preserves reservations', () => {
  const product = { id: 1, stock: 3, reserved: 2 };

  inventory.release([product], [{ id: product.id, qty: '1' }]);

  assert.equal(product.stock, 4);
  assert.equal(product.reserved, 2);
  assert.equal(inventory.getSellableStock(product), 2);
});
