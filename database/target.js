const development = { database: 'shiftcare', owner: 'shiftcare_owner' };
const test = { database: 'shiftcare_test', owner: 'shiftcare_test_owner' };

const targets = {
  development: { ...development, user: development.owner, variable: 'MIGRATION_DATABASE_URL' },
  test: { ...test, user: test.owner, variable: 'TEST_MIGRATION_DATABASE_URL' },
  'test-app': { ...test, user: 'shiftcare_test_app', variable: 'TEST_DATABASE_URL' },
};

export function getTarget(mode, env = process.env) {
  if (!Object.hasOwn(targets, mode)) {
    throw new Error('Geçersiz veritabanı hedefi.');
  }

  const target = targets[mode];
  let url;
  let password;
  try {
    url = new URL(env[target.variable]);
    password = decodeURIComponent(url.password);
  } catch {
    throw new Error(target.variable + ' yerel .env dosyasında geçerli bir PostgreSQL URL’si olmalıdır.');
  }

  if (!['postgresql:', 'postgres:'].includes(url.protocol)
    || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    || (url.port && url.port !== '5432')
    || url.pathname !== '/' + target.database || url.username !== target.user
    || !password || password === 'replace_me' || url.search || url.hash) {
    throw new Error(target.variable + ' beklenen yerel veritabanı, rol veya bağlantı ayarlarıyla eşleşmiyor.');
  }

  return {
    ...target,
    connection: {
      host: url.hostname.replace(/^\[|\]$/g, ''),
      port: 5432,
      database: target.database,
      user: target.user,
      password,
      connectionTimeoutMillis: 2000,
    },
  };
}

export async function verifyTarget(client, target) {
  const { rows: [actual] } = await client.query(
    'SELECT current_database() AS database, current_user AS role, session_user AS login,'
    + ' pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname = current_database()',
  );

  if (actual?.database !== target.database || actual.role !== target.user
    || actual.login !== target.user || actual.owner !== target.owner) {
    throw new Error('Bağlanılan veritabanı veya rol beklenen hedefle eşleşmiyor. Yazma işlemi durduruldu.');
  }
}
