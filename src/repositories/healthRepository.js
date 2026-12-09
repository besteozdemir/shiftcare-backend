export function createHealthRepository(pool) {
  return {
    async isAvailable() {
      if (!pool) {
        return false;
      }

      try {
        await pool.query({ text: 'SELECT 1', query_timeout: 1000 });
        return true;
      } catch {
        return false;
      }
    },
  };
}
