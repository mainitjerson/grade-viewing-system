-- Apply once to an existing database before using the Scores page.
DO $$
BEGIN
    CREATE TYPE component_status AS ENUM ('ACTIVE', 'ARCHIVED');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END;
$$;

ALTER TABLE grade_components
    ADD COLUMN IF NOT EXISTS display_order SMALLINT NOT NULL DEFAULT 0;

ALTER TABLE grade_components
    ADD COLUMN IF NOT EXISTS status component_status NOT NULL DEFAULT 'ACTIVE';

WITH ordered_components AS (
    SELECT id,
           ROW_NUMBER() OVER (
               PARTITION BY subject_code, term_id
               ORDER BY created_at, component_name, id
           ) AS position
    FROM grade_components
)
UPDATE grade_components AS component
SET display_order = ordered_components.position::SMALLINT
FROM ordered_components
WHERE component.id = ordered_components.id
  AND component.display_order = 0;
