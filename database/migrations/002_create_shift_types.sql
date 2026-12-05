CREATE TABLE public.shift_types (
    code varchar(1) PRIMARY KEY CHECK (code IN ('M', 'U', 'N')),
    name varchar(60) NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    duration_hours smallint NOT NULL CHECK (duration_hours IN (9, 13, 24)),
    ends_next_day boolean NOT NULL,
    CONSTRAINT chk_shift_types_schedule CHECK (
        (code = 'M' AND start_time = TIME '08:00' AND end_time = TIME '17:00' AND duration_hours = 9 AND NOT ends_next_day)
        OR (code = 'U' AND start_time = TIME '08:00' AND end_time = TIME '21:00' AND duration_hours = 13 AND NOT ends_next_day)
        OR (code = 'N' AND start_time = TIME '08:00' AND end_time = TIME '08:00' AND duration_hours = 24 AND ends_next_day)
    )
);
