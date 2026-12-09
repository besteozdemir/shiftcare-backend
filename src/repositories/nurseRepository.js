const nurseColumns = `
  id,
  first_name AS "firstName",
  last_name AS "lastName",
  years_of_service AS "yearsOfService",
  can_work_regular AS "canWorkRegular",
  can_work_extended AS "canWorkExtended",
  can_work_on_call AS "canWorkOnCall",
  is_active AS "isActive",
  created_at AS "createdAt",
  updated_at AS "updatedAt"`;

function nurseValues(nurse) {
  return [
    nurse.firstName,
    nurse.lastName,
    nurse.yearsOfService,
    nurse.canWorkRegular,
    nurse.canWorkExtended,
    nurse.canWorkOnCall,
    nurse.isActive,
  ];
}

export function createNurseRepository(pool) {
  return {
    async create(nurse) {
      const { rows: [created] } = await pool.query(
        `INSERT INTO public.nurses
          (first_name, last_name, years_of_service, can_work_regular, can_work_extended, can_work_on_call, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING ${nurseColumns}`,
        nurseValues(nurse),
      );
      return created;
    },

    async list(status) {
      const isActive = status === 'all' ? null : status === 'active';
      const { rows } = await pool.query(
        `SELECT ${nurseColumns} FROM public.nurses
         WHERE $1::boolean IS NULL OR is_active = $1::boolean
         ORDER BY id ASC`,
        [isActive],
      );
      return rows;
    },

    async findById(id) {
      const { rows: [nurse] } = await pool.query(
        `SELECT ${nurseColumns} FROM public.nurses WHERE id = $1`,
        [id],
      );
      return nurse;
    },

    async withTransaction(operation) {
      const client = await pool.connect();
      let rollbackError;
      try {
        await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
        const result = await operation(client);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        try {
          await client.query('ROLLBACK');
        } catch (failure) {
          rollbackError = failure;
        }
        throw error;
      } finally {
        client.release(rollbackError);
      }
    },

    async lockById(client, id) {
      const { rows: [nurse] } = await client.query(
        `SELECT is_active AS "isActive", can_work_regular AS "canWorkRegular",
                can_work_extended AS "canWorkExtended", can_work_on_call AS "canWorkOnCall"
         FROM public.nurses WHERE id = $1 FOR UPDATE`,
        [id],
      );
      return nurse;
    },

    async update(client, id, nurse) {
      const { rows: [updated] } = await client.query(
        `UPDATE public.nurses
         SET first_name = $1, last_name = $2, years_of_service = $3, can_work_regular = $4,
             can_work_extended = $5, can_work_on_call = $6, is_active = $7, updated_at = now()
         WHERE id = $8
         RETURNING ${nurseColumns}`,
        [...nurseValues(nurse), id],
      );
      return updated;
    },

    async hasAssignments(client, id) {
      const { rows: [{ assigned }] } = await client.query(
        'SELECT EXISTS (SELECT 1 FROM public.shift_assignments WHERE nurse_id = $1) AS assigned',
        [id],
      );
      return assigned;
    },

    async deactivate(client, id) {
      await client.query('UPDATE public.nurses SET is_active = false, updated_at = now() WHERE id = $1', [id]);
    },

    async delete(client, id) {
      await client.query('DELETE FROM public.nurses WHERE id = $1', [id]);
    },
  };
}
