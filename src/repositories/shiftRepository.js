const shiftTypeColumns = `
  t.code, t.name,
  to_char(DATE '2000-01-01' + t.start_time, 'HH24:MI') AS "startTime",
  to_char(DATE '2000-01-01' + t.end_time, 'HH24:MI') AS "endTime",
  t.duration_hours AS "durationHours", t.ends_next_day AS "endsNextDay"`;

const assignmentQuery = `
  SELECT a.id, a.nurse_id AS "nurseId", a.shift_type_code AS "shiftTypeCode",
         to_char(a.shift_date::timestamp, 'YYYY-MM-DD') AS "shiftDate",
         a.created_at AS "createdAt", a.updated_at AS "updatedAt",
         n.first_name AS "firstName", n.last_name AS "lastName", n.is_active AS "isActive",
         ${shiftTypeColumns}
  FROM public.shift_assignments AS a
  JOIN public.nurses AS n ON n.id = a.nurse_id
  JOIN public.shift_types AS t ON t.code = a.shift_type_code`;

function toAssignment(row) {
  const { id, nurseId, shiftTypeCode, shiftDate, createdAt, updatedAt, firstName, lastName, isActive, ...shiftType } = row;
  return {
    id, nurseId, shiftTypeCode, shiftDate,
    nurse: { id: nurseId, firstName, lastName, isActive },
    shiftType, createdAt, updatedAt,
  };
}

export function createShiftRepository(pool) {
  async function findById(id, connection = pool) {
    const { rows: [row] } = await connection.query(assignmentQuery + ' WHERE a.id = $1', [id]);
    return row && toAssignment(row);
  }

  return {
    async list() {
      const { rows } = await pool.query(assignmentQuery + ' ORDER BY a.shift_date ASC, a.id ASC');
      return rows.map(toAssignment);
    },

    findById,

    async listTypes() {
      const { rows } = await pool.query(
        `SELECT ${shiftTypeColumns} FROM public.shift_types AS t
         ORDER BY array_position(ARRAY['M', 'U', 'N']::varchar[], t.code)`,
      );
      return rows;
    },

    async findPosition(client, id, lock = false) {
      const lockClause = lock ? ' FOR UPDATE' : '';
      const { rows: [row] } = await client.query(
        `SELECT nurse_id AS "nurseId", shift_date::text AS "shiftDate",
                shift_type_code AS "shiftTypeCode", updated_at::text AS "version"
         FROM public.shift_assignments WHERE id = $1` + lockClause,
        [id],
      );
      return row;
    },

    async listNearby(client, nurseId, shiftDate, excludeId) {
      const { rows } = await client.query(
        `SELECT shift_date - $2::date AS "dayOffset", shift_type_code AS "shiftTypeCode"
         FROM public.shift_assignments
         WHERE nurse_id = $1 AND shift_date BETWEEN ($2::date - 1) AND ($2::date + 1)
           AND ($3::integer IS NULL OR id <> $3::integer)`,
        [nurseId, shiftDate, excludeId ?? null],
      );
      return rows;
    },

    async create(client, { nurseId, shiftTypeCode, shiftDate }) {
      const { rows: [{ id }] } = await client.query(
        `INSERT INTO public.shift_assignments (nurse_id, shift_type_code, shift_date)
         VALUES ($1, $2, $3::date) RETURNING id`,
        [nurseId, shiftTypeCode, shiftDate],
      );
      return findById(id, client);
    },

    async update(client, id, { nurseId, shiftTypeCode, shiftDate }) {
      await client.query(
        `UPDATE public.shift_assignments
         SET nurse_id = $1, shift_type_code = $2, shift_date = $3::date, updated_at = now()
         WHERE id = $4`,
        [nurseId, shiftTypeCode, shiftDate, id],
      );
      return findById(id, client);
    },

    async delete(client, id) {
      await client.query('DELETE FROM public.shift_assignments WHERE id = $1', [id]);
    },
  };
}
