import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadConfig } from '../../src/config/env.js';

test('development defaults work without any database configuration', () => {
  assert.deepEqual(loadConfig({}), {
    port: 3001,
    databaseUrl: undefined,
    corsOrigin: 'http://localhost:5173',
    nodeEnv: 'development',
  });
});

test('configuration accepts explicit environment values and rejects invalid ports', () => {
  const config = loadConfig({
    PORT: '4000',
    DATABASE_URL: 'postgresql://localhost:5432/shiftcare_example',
    CORS_ORIGIN: 'https://web.example.invalid',
    NODE_ENV: 'production',
  });
  assert.deepEqual(config, {
    port: 4000,
    databaseUrl: 'postgresql://localhost:5432/shiftcare_example',
    corsOrigin: 'https://web.example.invalid',
    nodeEnv: 'production',
  });

  for (const port of ['', '0', '65536', '1.5', 'abc']) {
    assert.throws(() => loadConfig({ PORT: port }), /PORT/);
  }
});
