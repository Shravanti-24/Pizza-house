import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../models/Order.js', () => ({ default: { deleteMany: vi.fn() } }));
vi.mock('../models/User.js', () => ({ default: { deleteMany: vi.fn() } }));
vi.mock('../seed/seedInventory.js', () => ({ syncInventory: vi.fn() }));

import Order from '../models/Order.js';
import User from '../models/User.js';
import { syncInventory } from '../seed/seedInventory.js';
import { resetDemoData, DEMO_ACCOUNTS } from '../services/demo.service.js';

describe('resetDemoData', () => {
  beforeEach(() => {
    Order.deleteMany.mockResolvedValue({ deletedCount: 7 });
    User.deleteMany.mockResolvedValue({ deletedCount: 3 });
    syncInventory.mockResolvedValue({ created: 0, alreadyExisted: 19, reset: 19 });
  });

  it('clears every order', async () => {
    await resetDemoData();
    expect(Order.deleteMany).toHaveBeenCalledWith({});
  });

  it('removes visitor accounts but never an admin or the demo customer', async () => {
    await resetDemoData();
    expect(User.deleteMany).toHaveBeenCalledWith({
      role: { $ne: 'admin' },
      email: { $ne: DEMO_ACCOUNTS.customer.email },
    });
  });

  it('restores every ingredient to its demo stock level', async () => {
    await resetDemoData();
    expect(syncInventory).toHaveBeenCalledWith({ reset: true });
  });

  it('reports what it changed', async () => {
    await expect(resetDemoData()).resolves.toEqual({
      ordersDeleted: 7,
      usersDeleted: 3,
      inventoryReset: 19,
    });
  });
});
