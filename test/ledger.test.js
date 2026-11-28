const assert = require('node:assert/strict');
const test = require('node:test');
const ledger = require('../lib/ledger');

function meeraAccount() {
  return {
    customers: [{ id: 1, name: 'Meera Joshi', totalBilled: 2432.01, totalSettled: 1200 }],
    nextSettlementId: 2,
    settlements: [{ id: 1, customerId: 1, amount: 1200 }]
  };
}

test('a 500 settlement from the form updates Meera’s total and remaining balance', () => {
  const db = meeraAccount();
  const [before] = ledger.listCustomers(db);
  assert.equal(before.totalSettled, 1200);
  assert.equal(before.balance, 1232.01);

  const result = ledger.recordSettlement(db, '1', '500');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements.map(entry => entry.id), [2, 1]);
  const [after] = ledger.listCustomers(db);
  assert.equal(after.totalSettled, 1700);
  assert.equal(after.balance, 732.01);
});

test('a numeric settlement adds to a numeric total and reduces the balance', () => {
  const db = meeraAccount();

  const result = ledger.recordSettlement(db, '1', 500);

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});
