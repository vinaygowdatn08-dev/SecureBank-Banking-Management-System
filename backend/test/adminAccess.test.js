import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';

const testSecret = 'securebank-admin-route-test-secret-32-characters-minimum';
process.env.JWT_SECRET = testSecret;
const { default: app } = await import('../app.js');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

const customerToken = () => jwt.sign(
  { tokenVersion: 0 },
  testSecret,
  { subject: '507f1f77bcf86cd799439011', expiresIn: '5m' }
);

const adminToken = () => jwt.sign(
  { tokenType: 'admin', role: 'admin', tokenVersion: 0 },
  testSecret,
  { subject: '507f1f77bcf86cd799439012', expiresIn: '5m' }
);

test('health endpoint remains public and unchanged', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true, status: 'ok' });
});

test('admin APIs reject requests without an administrator session', async () => {
  const response = await fetch(`${baseUrl}/api/admin/dashboard`);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).success, false);
});

test('a customer JWT cannot authorize admin APIs', async () => {
  const response = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { Authorization: `Bearer ${customerToken()}` }
  });
  assert.equal(response.status, 403);
});

test('an admin JWT cannot authorize customer APIs', async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${adminToken()}` }
  });
  assert.equal(response.status, 403);
});

test('administrator login validates input before database access', async () => {
  const response = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).success, false);
});

test('administrator self-registration is not exposed', async () => {
  const response = await fetch(`${baseUrl}/api/admin/register`, { method: 'POST' });
  assert.equal(response.status, 401);
});
