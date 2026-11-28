const assert = require('node:assert/strict');
const test = require('node:test');
const orders = require('../lib/orders');

function orderHistory() {
  return {
    orders: [
      { id: 1001, date: '28/12/2021' },
      { id: 1002, date: '05/01/2022' },
      { id: 1003, date: '14/01/2022' },
      { id: 1004, date: '30/01/2022' },
      { id: 1005, date: '02/02/2022' },
      { id: 1006, date: '18/02/2022' },
      { id: 1007, date: '04/03/2022' },
      { id: 1008, date: '15/03/2022' }
    ]
  };
}

test('order history sorts all eight orders newest first', () => {
  const db = orderHistory();

  assert.deepEqual(orders.list(db).map(order => order.id), [1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001]);
  assert.deepEqual(db.orders.map(order => order.id), [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008]);
});

test('the date range includes both endpoints and excludes orders outside it', () => {
  const result = orders.list(orderHistory(), { from: '2022-02-02', to: '2022-03-04' });

  assert.deepEqual(result.map(order => order.id), [1007, 1006, 1005]);
});

test('the most recently created order comes first when dates match', () => {
  const db = { orders: [{ id: 1008, date: '15/03/2022' }, { id: 1009, date: '15/03/2022' }] };

  assert.deepEqual(orders.list(db).map(order => order.id), [1009, 1008]);
});

test('order history sorts by date when order IDs disagree with chronology', () => {
  const db = { orders: [{ id: 10, date: '30/01/2022' }, { id: 9, date: '15/03/2022' }] };

  assert.deepEqual(orders.list(db).map(order => order.id), [9, 10]);
});

test('date-picker bounds match DD/MM/YYYY bounds', () => {
  const db = orderHistory();
  const iso = orders.list(db, { from: '2022-01-14', to: '2022-03-15' });
  const dayFirst = orders.list(db, { from: '14/01/2022', to: '15/03/2022' });

  assert.deepEqual(iso, dayFirst);
  assert.deepEqual(iso.map(order => order.id), [1008, 1007, 1006, 1005, 1004, 1003]);
});
