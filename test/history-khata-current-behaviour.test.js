const assert = require('node:assert/strict');
const test = require('node:test');
const ledger = require('../lib/ledger');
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

test('Meera’s string settlement increases the settled total and reduces the balance', () => {
  const db = {
    customers: [{ id: 1, name: 'Meera Joshi', totalBilled: 2432.01, totalSettled: 1200 }],
    nextSettlementId: 1
  };

  const result = ledger.recordSettlement(db, '1', '500');

  assert.equal(result.ok, true);
  assert.equal(result.settlement.amount, 500);
  const [meera] = ledger.listCustomers(db);
  assert.equal(meera.totalSettled, 1700);
  assert.equal(meera.balance, 732.01);
});

test('order history lists all eight orders newest first', () => {
  const ids = orders.list(orderHistory()).map(order => order.id);

  assert.deepEqual(ids, [1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001]);
});

test('the date range returns #1007, #1006, and #1005', () => {
  const result = orders.list(orderHistory(), { from: '2022-02-02', to: '2022-03-04' });

  assert.deepEqual(result.map(order => order.id), [1007, 1006, 1005]);
});
