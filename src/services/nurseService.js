export function createNurseService(repository) {
  return {
    create(nurse) {
      return repository.create({ ...nurse, isActive: nurse.isActive ?? true });
    },

    list(status) {
      return repository.list(status);
    },

    findById(id) {
      return repository.findById(id);
    },

    update(id, nurse) {
      return repository.withTransaction(async (client) => {
        const current = await repository.lockById(client, id);
        if (current) {
          return repository.update(client, id, nurse);
        }
      });
    },

    remove(id) {
      return repository.withTransaction(async (client) => {
        const current = await repository.lockById(client, id);
        if (!current) {
          return;
        }

        if (!(await repository.hasAssignments(client, id))) {
          await repository.delete(client, id);
          return { id, action: 'deleted' };
        }

        if (current.isActive) {
          await repository.deactivate(client, id);
        }
        return { id, isActive: false, action: 'deactivated' };
      });
    },
  };
}
