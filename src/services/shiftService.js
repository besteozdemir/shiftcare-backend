const eligibility = {
  M: 'canWorkRegular',
  U: 'canWorkExtended',
  N: 'canWorkOnCall',
};

const messages = {
  NURSE_NOT_FOUND: 'Hemşire bulunamadı.',
  SHIFT_NOT_FOUND: 'Vardiya ataması bulunamadı.',
  NURSE_INACTIVE: 'Pasif hemşireye vardiya atanamaz.',
  SHIFT_NOT_ALLOWED: 'Bu hemşire seçilen vardiya türünde çalışamaz.',
  DUPLICATE_ASSIGNMENT: 'Hemşirenin bu tarihte zaten bir vardiya ataması var.',
  POST_CALL_REST_CONFLICT: 'Atama nöbet sonrası dinlenme kuralıyla çakışıyor.',
  CONCURRENT_MODIFICATION: 'Vardiya ataması eşzamanlı olarak değişti. Yenileyip tekrar deneyin.',
};

export class ShiftError extends Error {
  constructor(code) {
    super(messages[code]);
    this.code = code;
  }
}

export function createShiftService(repository, nurses) {
  async function write(operation) {
    try {
      return await nurses.withTransaction(operation);
    } catch (error) {
      if (error.code === '23505' && error.constraint === 'uq_shift_nurse_date') {
        throw new ShiftError('DUPLICATE_ASSIGNMENT');
      }
      if (error.code === '40001' || error.code === '40P01') {
        throw new ShiftError('CONCURRENT_MODIFICATION');
      }
      throw error;
    }
  }

  async function lockAssignment(client, id, newNurseId) {
    const observed = await repository.findPosition(client, id);
    if (!observed) {
      throw new ShiftError('SHIFT_NOT_FOUND');
    }

    const targetId = newNurseId ?? observed.nurseId;
    const ids = [...new Set([observed.nurseId, targetId])].sort((left, right) => left - right);
    let target;
    for (const nurseId of ids) {
      const nurse = await nurses.lockById(client, nurseId);
      if (nurseId === targetId) {
        target = nurse;
      }
    }

    // The assignment can move while another transaction holds a nurse lock.
    const current = await repository.findPosition(client, id, true);
    if (!current) {
      throw new ShiftError('SHIFT_NOT_FOUND');
    }
    if (current.nurseId !== observed.nurseId || current.shiftDate !== observed.shiftDate
      || current.shiftTypeCode !== observed.shiftTypeCode || current.version !== observed.version) {
      throw new ShiftError('CONCURRENT_MODIFICATION');
    }
    return target;
  }

  async function validateAssignment(client, nurse, assignment, excludeId) {
    if (!nurse) {
      throw new ShiftError('NURSE_NOT_FOUND');
    }
    if (!nurse.isActive) {
      throw new ShiftError('NURSE_INACTIVE');
    }
    if (!nurse[eligibility[assignment.shiftTypeCode]]) {
      throw new ShiftError('SHIFT_NOT_ALLOWED');
    }

    const nearby = await repository.listNearby(client, assignment.nurseId, assignment.shiftDate, excludeId);
    if (nearby.some(({ dayOffset }) => dayOffset === 0)) {
      throw new ShiftError('DUPLICATE_ASSIGNMENT');
    }
    if (nearby.some(({ dayOffset, shiftTypeCode }) =>
      (dayOffset === -1 && shiftTypeCode === 'N') || (dayOffset === 1 && assignment.shiftTypeCode === 'N'))) {
      throw new ShiftError('POST_CALL_REST_CONFLICT');
    }
  }

  return {
    list() {
      return repository.list();
    },

    listTypes() {
      return repository.listTypes();
    },

    async findById(id) {
      const assignment = await repository.findById(id);
      if (!assignment) {
        throw new ShiftError('SHIFT_NOT_FOUND');
      }
      return assignment;
    },

    create(assignment) {
      return write(async (client) => {
        const nurse = await nurses.lockById(client, assignment.nurseId);
        await validateAssignment(client, nurse, assignment);
        return repository.create(client, assignment);
      });
    },

    update(id, assignment) {
      return write(async (client) => {
        const nurse = await lockAssignment(client, id, assignment.nurseId);
        await validateAssignment(client, nurse, assignment, id);
        return repository.update(client, id, assignment);
      });
    },

    remove(id) {
      return write(async (client) => {
        await lockAssignment(client, id);
        await repository.delete(client, id);
      });
    },
  };
}
