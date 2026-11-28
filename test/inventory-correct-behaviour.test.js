const test = require('node:test');
const assert = require('node:assert/strict');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

for (const { sku, stock, reserved } of [
  { sku: 'DRY-001', stock: 1, reserved: 0 },
  { sku: 'SPC-001', stock: 4, reserved: 3 }
]) {
  test(`${sku} can sell its last sellable unit and keep its wholesale reservations`, () => {
    const product = { id: 1, sku, name: sku, stock, reserved };
    const items = [{ id: product.id, qty: 1 }];

    assert.equal(inventory.getSellableStock(product), 1);
    assert.deepEqual(inventory.check([product], items), { ok: true });
    inventory.reserve([product], items);

    assert.equal(product.stock, reserved);
    assert.equal(product.reserved, reserved);
    assert.equal(inventory.getSellableStock(product), 0);
    assert.equal(inventory.check([product], items).ok, false);
  });
}

test('repeated lines for the same product cannot consume wholesale reservations', () => {
  const product = { id: 1, stock: 5, reserved: 3 };

  assert.deepEqual(inventory.check([product], [{ id: 1, qty: 1 }, { id: '1', qty: 1 }]), { ok: true });
  assert.equal(inventory.check([product], [{ id: 1, qty: 1 }, { id: '1', qty: 1 }, { id: 1, qty: 1 }]).ok, false);
});

test('cancelling pending order #1007 twice restores physical stock exactly once', () => {
  const checkoutItems = [
    { id: 6, sku: 'DRY-001', name: 'A2 Gir Cow Ghee 500ml', hsn: '0405', price: 450, qty: 2 },
    { id: 4, sku: 'OIL-001', name: 'Cold-Pressed Sunflower Oil 1L', hsn: '1512', price: 190, qty: 2 }
  ];
  const db = {
    products: [
      { id: 6, sku: 'DRY-001', stock: 1, reserved: 0 },
      { id: 4, sku: 'OIL-001', stock: 22, reserved: 3 }
    ],
    orders: [{ id: 1007, status: 'pending', items: structuredClone(checkoutItems) }]
  };

  const first = orders.cancel(db, '1007', 'Customer cancelled');
  const productsAfterFirstCancellation = db.products.map(product => ({ ...product }));
  const second = orders.cancel(db, '1007', 'Duplicate request');

  assert.deepEqual(first, { ok: true, order: db.orders[0] });
  assert.equal(first.order.status, 'cancelled');
  assert.equal(first.order.cancelReason, 'Customer cancelled');
  assert.deepEqual(first.order.items, checkoutItems);
  assert.deepEqual(second, { ok: false, error: 'Order #1007 is already cancelled' });
  assert.deepEqual(productsAfterFirstCancellation, [
    { id: 6, sku: 'DRY-001', stock: 3, reserved: 0 },
    { id: 4, sku: 'OIL-001', stock: 24, reserved: 3 }
  ]);
  assert.deepEqual(db.products, productsAfterFirstCancellation);
});
