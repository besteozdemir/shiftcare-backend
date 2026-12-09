INSERT INTO public.shift_types (code, name, start_time, end_time, duration_hours, ends_next_day)
VALUES
    ('M', 'Normal mesai', TIME '08:00', TIME '17:00', 9, false),
    ('U', 'Uzun mesai', TIME '08:00', TIME '21:00', 13, false),
    ('N', '24 saat nöbet', TIME '08:00', TIME '08:00', 24, true)
ON CONFLICT (code) DO UPDATE
    SET name = EXCLUDED.name
    WHERE shift_types.name IS DISTINCT FROM EXCLUDED.name;
