CREATE TABLE public.shift_assignments (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nurse_id integer NOT NULL REFERENCES public.nurses (id) ON DELETE RESTRICT,
    shift_type_code varchar(1) NOT NULL REFERENCES public.shift_types (code) ON DELETE RESTRICT,
    shift_date date NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uq_shift_nurse_date UNIQUE (nurse_id, shift_date)
);

CREATE INDEX idx_shift_assignments_date ON public.shift_assignments (shift_date);
