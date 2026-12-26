ALTER TABLE public.leads
ADD COLUMN IF NOT EXISTS intent text
NOT NULL DEFAULT 'save-report'
CHECK (
    intent IN (
        'save-report',
        'request-call',
        'price-alert'
    )
);