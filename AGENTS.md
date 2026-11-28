# Repository Guidelines

## Stack

This is a Node.js application using Express 4 and body-parser. Server code uses CommonJS modules. The browser UI is plain HTML, CSS, and JavaScript in `public/`. Records are stored in `data/db.json` through `lib/store.js`; there is no separate database service.

## Module Map

- `server.js` serves the UI, mounts the API routers, and renders the invoice page.
- `routes/products.js`, `orders.js`, `customers.js`, and `reports.js` handle HTTP requests.
- `lib/inventory.js` and `orders.js` manage stock and orders; `pricing.js`, `tax.js`, and `coupons.js` calculate totals.
- `lib/ledger.js` handles khata balances; `dates.js` supplies date helpers; `invoice.js` and `reports.js` produce views and summaries.
- `lib/store.js` reads and writes the JSON data file. `config.js` defines shop and rule settings.

## Commands

- `npm start` runs `server.js` on port 3000 by default; `PORT` overrides it.
- `npm test` runs a placeholder script that exits with an error; no test framework is configured.

## Change Rules

1. Write characterization tests that capture current behavior before changing behavior.
2. Change production code only in the module named by the ticket. Add only the corresponding test files.
3. Tests must never read or write `data/db.json`. Use isolated fixtures instead.
4. Add no dependencies.
