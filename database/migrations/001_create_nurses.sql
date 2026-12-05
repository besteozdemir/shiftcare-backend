CREATE TABLE public.nurses (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name varchar(100) NOT NULL CHECK (btrim(first_name) <> ''),
    last_name varchar(100) NOT NULL CHECK (btrim(last_name) <> ''),
    years_of_service integer NOT NULL CHECK (years_of_service >= 0),
    can_work_regular boolean NOT NULL,
    can_work_extended boolean NOT NULL,
    can_work_on_call boolean NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
