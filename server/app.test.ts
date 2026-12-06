import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { createApiApp } from './app';
import apiCatchAllHandler from '../api/[...route]';

test('createApiApp serves /api/products and /api/products/:id with seeded 19% catalog', async () => {
  const app = createApiApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  try {
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;

    const listRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as {
      products: Array<{ id: string; price: number; variations: unknown[] }>;
    };
    assert.ok(Array.isArray(listJson.products));
    assert.ok(listJson.products.length >= 100);

    const first = listJson.products[0];
    assert.ok(first.id);
    assert.ok(first.price > 0);
    assert.ok(Array.isArray(first.variations) && first.variations.length > 0);

    const detailRes = await fetch(`${baseUrl}/api/products/${encodeURIComponent(first.id)}`);
    assert.equal(detailRes.status, 200);
    const detailJson = (await detailRes.json()) as { product: { id: string } };
    assert.equal(detailJson.product.id, first.id);

    const statusRes = await fetch(`${baseUrl}/api/admin/auth-status`);
    assert.equal(statusRes.status, 200);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

test('Vercel catch-all handler routes /api/products and normalized /products paths', async () => {
  const server = http.createServer((req, res) => {
    void apiCatchAllHandler(req, res);
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  try {
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;

    const directRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(directRes.status, 200);
    const directJson = (await directRes.json()) as { products: unknown[] };
    assert.ok(directJson.products.length >= 100);

    const strippedRes = await fetch(`${baseUrl}/products`);
    assert.equal(strippedRes.status, 200);
    const strippedJson = (await strippedRes.json()) as { products: unknown[] };
    assert.ok(strippedJson.products.length >= 100);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

test('user sync and user orders endpoints enforce Firebase Bearer authentication', async () => {
  const app = createApiApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  try {
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;

    const unauthSync = await fetch(`${baseUrl}/api/user/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Test Client' }),
    });
    assert.equal(unauthSync.status, 401);

    const badTokenSync = await fetch(`${baseUrl}/api/user/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer invalid.jwt.token',
      },
      body: JSON.stringify({ displayName: 'Test Client' }),
    });
    assert.equal(badTokenSync.status, 401);

    const unauthOrders = await fetch(`${baseUrl}/api/user/orders/user_123`);
    assert.equal(unauthOrders.status, 401);

    const badTokenOrders = await fetch(`${baseUrl}/api/user/orders/user_123`, {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    });
    assert.equal(badTokenOrders.status, 401);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

test('admin overview includes usersCount and users array when authorized', async () => {
  const prevPasscode = process.env.ADMIN_PASSCODE;
  process.env.ADMIN_PASSCODE = 'test-passcode-123';
  const app = createApiApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  try {
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;

    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'test-passcode-123' }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = (await loginRes.json()) as { token: string };

    const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(overviewRes.status, 200);
    const overview = (await overviewRes.json()) as {
      usersCount: number;
      users: unknown[];
    };
    assert.equal(typeof overview.usersCount, 'number');
    assert.ok(Array.isArray(overview.users));
  } finally {
    if (prevPasscode === undefined) {
      delete process.env.ADMIN_PASSCODE;
    } else {
      process.env.ADMIN_PASSCODE = prevPasscode;
    }
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

