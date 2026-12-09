export function loadConfig(env = process.env) {
  const portText = env.PORT ?? '3001';
  const port = Number(portText);

  if (!/^\d+$/.test(portText) || port < 1 || port > 65535) {
    throw new Error('PORT 1 ile 65535 arasında bir tam sayı olmalıdır.');
  }

  return {
    port,
    databaseUrl: env.DATABASE_URL?.trim() || undefined,
    corsOrigin: env.CORS_ORIGIN?.trim() || 'http://localhost:5173',
    nodeEnv: env.NODE_ENV?.trim() || 'development',
  };
}
