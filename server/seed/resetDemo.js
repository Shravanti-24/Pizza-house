import { connectDB, disconnectDB } from '../config/db.js';
import { resetDemoData } from '../services/demo.service.js';

/**
 * Runs the daily demo reset by hand: clears every order, removes visitor
 * accounts (admins and the demo customer stay) and restocks every
 * ingredient. Run with `npm run seed:demo:reset`. Never point it at a real
 * shop's database.
 */
async function resetDemo() {
  await connectDB();
  const result = await resetDemoData();
  console.log(
    `[seed:demo:reset] Deleted ${result.ordersDeleted} order(s) and ${result.usersDeleted} visitor account(s); restocked ${result.inventoryReset} ingredient(s).`,
  );
  await disconnectDB();
}

resetDemo().catch((error) => {
  console.error('[seed:demo:reset] Failed:', error);
  process.exitCode = 1;
});
