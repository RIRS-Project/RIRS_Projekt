import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { createApp } from './app.ts';
import { TEST_SECRET } from './testApp.ts';
import { createCandleStore } from './candles.ts';
import { createPool } from './db.ts';

test('GET /api/health vrne 200 in status ok', async () => {
  const pool = createPool('postgres://localhost/unused'); // health ne uporablja baze, povezava se ne odpre
  const server = createApp(pool, createCandleStore('/ni-podatkov'), TEST_SECRET).listen(0);
  await once(server, 'listening');
  try {
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
  } finally {
    server.close();
    await pool.end();
  }
});

test('zahtevek z neveljavnim URL-jem vrne 400, strežnik deluje naprej', { timeout: 5000 }, async (t) => {
  const pool = createPool('postgres://localhost/unused'); // zahtevka ne uporabljata baze, povezava se ne odpre
  const server = createApp(pool, createCandleStore('/ni-podatkov'), TEST_SECRET).listen(0);
  await once(server, 'listening');
  try {
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}//`, { signal: t.signal }); // pot »//« ni veljaven URL
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'Neveljavna zahteva' });
    const health = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: t.signal });
    assert.equal(health.status, 200);
  } finally {
    server.close();
    await pool.end();
  }
});
