import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';

// The service is mocked so these tests exercise the route, validation and
// the DEMO_MODE switch without a database (see tests/setup.js).
vi.mock('../services/demo.service.js', async () => {
  const actual = await vi.importActual('../services/demo.service.js');
  return { ...actual, ensureDemoUser: vi.fn() };
});

import app from '../app.js';
import { env } from '../config/env.js';
import { ensureDemoUser, DEMO_ACCOUNTS } from '../services/demo.service.js';

const originalDemoMode = env.demoMode;

afterEach(() => {
  env.demoMode = originalDemoMode;
});

beforeEach(() => {
  ensureDemoUser.mockReset();
});

describe('GET /api/demo/status', () => {
  it('reports demo mode as off by default', async () => {
    env.demoMode = false;
    const res = await request(app).get('/api/demo/status');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ enabled: false });
  });

  it('reports demo mode as on when DEMO_MODE is set', async () => {
    env.demoMode = true;
    const res = await request(app).get('/api/demo/status');
    expect(res.body.data).toEqual({ enabled: true });
  });
});

describe('POST /api/demo/login', () => {
  it('is not available when demo mode is off, and never touches an account', async () => {
    env.demoMode = false;
    const res = await request(app).post('/api/demo/login').send({ role: 'admin' });
    expect(res.status).toBe(404);
    expect(ensureDemoUser).not.toHaveBeenCalled();
  });

  it('rejects an unknown account type before anything else runs', async () => {
    env.demoMode = true;
    const res = await request(app).post('/api/demo/login').send({ role: 'superuser' });
    expect(res.status).toBe(400);
    expect(ensureDemoUser).not.toHaveBeenCalled();
  });

  it('signs in to the demo customer with an httpOnly session cookie', async () => {
    env.demoMode = true;
    ensureDemoUser.mockResolvedValue({
      _id: '000000000000000000000001',
      ...DEMO_ACCOUNTS.customer,
      isVerified: true,
    });

    const res = await request(app).post('/api/demo/login').send({ role: 'customer' });

    expect(res.status).toBe(200);
    expect(ensureDemoUser).toHaveBeenCalledWith('customer');
    expect(res.body.data.user).toMatchObject({ role: 'user', email: DEMO_ACCOUNTS.customer.email });
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
    const cookie = res.headers['set-cookie'].join(';');
    expect(cookie).toMatch(/token=/);
    expect(cookie).toMatch(/HttpOnly/i);
  });
});
