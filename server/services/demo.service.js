import { randomBytes } from 'node:crypto';
import User from '../models/User.js';
import Pizza from '../models/Pizza.js';
import Order from '../models/Order.js';
import { hashPassword } from './password.service.js';
import { upsertCatalogue } from '../seed/seedCatalogue.js';
import { syncInventory } from '../seed/seedInventory.js';

/**
 * The two shared accounts behind the "Try the demo" buttons. They have no
 * usable password (a random one is hashed and thrown away), so the only way
 * into them is POST /api/demo/login, which exists only when DEMO_MODE=true.
 */
export const DEMO_ACCOUNTS = {
  customer: { name: 'Demo Customer', email: 'demo.customer@pizzahouse.demo', role: 'user' },
  admin: { name: 'Demo Admin', email: 'demo.admin@pizzahouse.demo', role: 'admin' },
};

export const DEMO_ACCOUNT_TYPES = Object.keys(DEMO_ACCOUNTS);

/**
 * Returns the demo account of the given type, creating it on first use.
 * Safe to call concurrently: a duplicate-key race resolves to the account
 * the other request created.
 */
export async function ensureDemoUser(type) {
  const account = DEMO_ACCOUNTS[type];
  if (!account) {
    throw new Error(`Unknown demo account type: ${type}`);
  }

  const existing = await User.findOne({ email: account.email });
  if (existing) {
    if (existing.role !== account.role || !existing.isVerified) {
      existing.role = account.role;
      existing.isVerified = true;
      await existing.save();
    }
    return existing;
  }

  const passwordHash = await hashPassword(randomBytes(32).toString('hex'));
  try {
    return await User.create({ ...account, passwordHash, isVerified: true });
  } catch (error) {
    if (error.code === 11000) {
      return User.findOne({ email: account.email });
    }
    throw error;
  }
}

/**
 * Startup bootstrap for a fresh demo database: seeds the catalogue if it is
 * empty, creates any missing inventory records and both demo accounts.
 * Idempotent, so it runs on every boot; it never resets existing stock.
 */
export async function bootstrapDemoData() {
  const pizzaCount = await Pizza.countDocuments();
  if (pizzaCount === 0) {
    await upsertCatalogue();
  }
  await syncInventory({ reset: false });
  await Promise.all(DEMO_ACCOUNT_TYPES.map((type) => ensureDemoUser(type)));
  return { seededCatalogue: pizzaCount === 0 };
}

/**
 * Daily reset for the public demo: clears every order, removes accounts
 * visitors registered (admins and the demo customer stay) and restores
 * all stock to its demo level.
 */
export async function resetDemoData() {
  const { deletedCount: ordersDeleted } = await Order.deleteMany({});
  const { deletedCount: usersDeleted } = await User.deleteMany({
    role: { $ne: 'admin' },
    email: { $ne: DEMO_ACCOUNTS.customer.email },
  });
  const inventory = await syncInventory({ reset: true });
  return { ordersDeleted, usersDeleted, inventoryReset: inventory?.reset ?? 0 };
}
