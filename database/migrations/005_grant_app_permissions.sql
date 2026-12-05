DO $$
DECLARE
    app_role name := CASE current_database()
        WHEN 'shiftcare' THEN 'shiftcare_app'
        WHEN 'shiftcare_test' THEN 'shiftcare_test_app'
    END;
BEGIN
    IF app_role IS NULL THEN
        RAISE EXCEPTION 'Unexpected migration database.';
    END IF;

    REVOKE ALL ON SCHEMA public FROM PUBLIC;
    EXECUTE format('GRANT USAGE ON SCHEMA public TO %I', app_role);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.nurses, public.shift_assignments TO %I', app_role);
    EXECUTE format('GRANT SELECT ON public.shift_types TO %I', app_role);
END
$$;
