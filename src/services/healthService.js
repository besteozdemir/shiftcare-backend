export function createHealthService(repository) {
  return {
    async getStatus() {
      const databaseUp = await repository.isAvailable();
      return databaseUp ? { status: 'ok', database: 'up' } : null;
    },
  };
}
