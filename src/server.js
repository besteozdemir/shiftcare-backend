import { createApp } from './app.js';
import { createPool } from './config/db.js';
import { loadConfig } from './config/env.js';

function start(config) {
  const pool = createPool(config.databaseUrl);
  const app = createApp({ config, pool });
  const server = app.listen(config.port, () => {
    console.log(`ShiftCare API http://localhost:${config.port}/api/v1 adresinde çalışıyor.`);
  });

  const shutdown = () => server.close();
  server.once('close', () => {
    process.off('SIGINT', shutdown);
    process.off('SIGTERM', shutdown);
    pool?.end().catch(() => {
      console.error('PostgreSQL bağlantı havuzu kapatılamadı.');
      process.exitCode = 1;
    });
  });

  server.once('error', () => {
    console.error(`ShiftCare API ${config.port} portunda başlatılamadı.`);
    process.exitCode = 1;
    shutdown();
  });

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

try {
  start(loadConfig());
} catch {
  console.error('ShiftCare API başlatılamadı. Ortam yapılandırmasını kontrol edin.');
  process.exitCode = 1;
}
