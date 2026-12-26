CREATE TABLE IF NOT EXISTS public.request_rate_limits (
    scope text NOT NULL,
    ip_hash text NOT NULL,
    window_started_at timestamptz NOT NULL DEFAULT now(),
    request_count integer NOT NULL DEFAULT 0,
    PRIMARY KEY (scope, ip_hash)
);

ALTER TABLE public.request_rate_limits
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.request_rate_limits
FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_write_rate_limit(
    p_scope text,
    p_ip_hash text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_now timestamptz := clock_timestamp();
    v_window interval;
    v_limit integer;
    v_allowed boolean;
BEGIN
    IF p_ip_hash IS NULL
       OR p_ip_hash !~ '^[a-f0-9]{64}$' THEN
        RAISE EXCEPTION 'Invalid IP hash';
    END IF;

    IF p_scope = 'leads' THEN
        v_window := interval '1 hour';
        v_limit := 5;
    ELSIF p_scope = 'reports' THEN
        v_window := interval '1 minute';
        v_limit := 10;
    ELSE
        RAISE EXCEPTION 'Invalid rate limit scope';
    END IF;

    INSERT INTO public.request_rate_limits AS rl (
        scope,
        ip_hash,
        window_started_at,
        request_count
    )
    VALUES (
        p_scope,
        p_ip_hash,
        v_now,
        1
    )
    ON CONFLICT (scope, ip_hash)
    DO UPDATE SET
        window_started_at =
            CASE
                WHEN rl.window_started_at + v_window <= v_now
                THEN v_now
                ELSE rl.window_started_at
            END,

        request_count =
            CASE
                WHEN rl.window_started_at + v_window <= v_now
                THEN 1
                ELSE rl.request_count + 1
            END

    WHERE
        rl.window_started_at + v_window <= v_now
        OR rl.request_count < v_limit

    RETURNING true INTO v_allowed;

    RETURN COALESCE(v_allowed, false);
END;
$$;

REVOKE ALL ON FUNCTION public.check_write_rate_limit(text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.check_write_rate_limit(text, text)
TO service_role;