AgriShop — Inventory and Shipping Address Update

Included files:
- server.js: requires and stores buyer delivery address at checkout; includes address in seller incoming orders and buyer order history. Existing transaction-based stock deduction, insufficient-stock rejection, cancellation stock restoration and seller ownership checks are retained.
- script.js: prompts buyers for a shipping address before checkout and shows the destination to sellers in Incoming Orders.
- my-orders.html: shows the saved delivery address in buyer order history.
- step21_database_update.sql: adds delivery address columns to the orders table.

Install:
1. Stop Node server (Ctrl+C).
2. Back up current server.js, script.js and my-orders.html.
3. In MySQL Workbench, run step21_database_update.sql ONCE. Do not run it again after columns exist.
4. Replace those three files in C:\Projects\Agrishop. Keep .env and all other project files.
5. Start with: node server.js
6. Refresh pages with Ctrl+F5.

Checkout now requires recipient name, phone, full address, city, state and 6-digit Indian PIN code. Landmark is optional. Existing orders have NULL address fields because the destination was not collected when they were created; new orders store the address.

Inventory behaviour retained: checkout locks product rows and validates available stock in a transaction; it deducts stock only after validation; seller cancellation of a Pending or Confirmed item restores stock in the same transaction; shipped/delivered items cannot be cancelled through the status transition rules.
