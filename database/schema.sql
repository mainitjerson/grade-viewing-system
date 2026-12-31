-- ============================================================
-- Student Grade Viewing System — PostgreSQL Schema (pgAdmin)
-- Run this in pgAdmin's Query Tool against your local database.
-- Designed to be import/migrate-compatible with Supabase later.
-- ============================================================

-- Enable UUID generation (Supabase has this on by default)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------
-- ENUM TYPES
-- ------------------------------------------------------------

CREATE TYPE student_status AS ENUM ('ACTIVE', 'INACTIVE', 'GRADUATED', 'DROPPED');
CREATE TYPE semester_type AS ENUM ('FIRST_SEM', 'SECOND_SEM', 'SUMMER');
CREATE TYPE component_type AS ENUM ('ACTIVITY', 'QUIZ', 'TERM_EXAM', 'PROJECT', 'OTHER');
CREATE TYPE component_status AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE post_status AS ENUM ('DRAFT', 'POSTED');
CREATE TYPE grade_remarks AS ENUM ('PASSED', 'FAILED', 'INCOMPLETE', 'DROPPED');

-- ------------------------------------------------------------
-- TABLE: students
-- Official student master record, pre-loaded by Admin.
-- ------------------------------------------------------------
CREATE TABLE students (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id       VARCHAR(50) NOT NULL UNIQUE,
    last_name        VARCHAR(100) NOT NULL,
    first_name       VARCHAR(100) NOT NULL,
    middle_name      VARCHAR(100),
    email            VARCHAR(255) NOT NULL UNIQUE,
    course_program   VARCHAR(100) NOT NULL,
    year_level       SMALLINT NOT NULL,
    status           student_status NOT NULL DEFAULT 'ACTIVE',
    date_registered  TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- TABLE: admins
-- Single Admin role = the instructor managing the system.
-- ------------------------------------------------------------
CREATE TABLE admins (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    last_name     VARCHAR(100) NOT NULL,
    first_name    VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    department    VARCHAR(100),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- TABLE: accounts
-- Login credentials for a Student. 1:1 with students.
-- ------------------------------------------------------------
CREATE TABLE accounts (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id             UUID NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
    password_hash          VARCHAR(255) NOT NULL,
    is_temporary_password  BOOLEAN NOT NULL DEFAULT true,
    last_login             TIMESTAMPTZ,
    failed_login_attempts  SMALLINT NOT NULL DEFAULT 0,
    account_locked_until   TIMESTAMPTZ,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- TABLE: subjects
-- ------------------------------------------------------------
CREATE TABLE subjects (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_code   VARCHAR(20) NOT NULL UNIQUE,
    subject_title  VARCHAR(150) NOT NULL,
    units          NUMERIC(3,1) NOT NULL,
    course_program VARCHAR(100) NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- TABLE: terms
-- School year + semester grouping.
-- ------------------------------------------------------------
CREATE TABLE terms (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_year VARCHAR(20) NOT NULL,
    semester    semester_type NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (school_year, semester)
);

-- ------------------------------------------------------------
-- TABLE: enrollments
-- Links Student + Subject + Term, under an Admin.
-- ------------------------------------------------------------
CREATE TABLE enrollments (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id    UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject_code  VARCHAR(20) NOT NULL REFERENCES subjects(subject_code) ON DELETE RESTRICT,
    admin_id      UUID NOT NULL REFERENCES admins(id) ON DELETE RESTRICT,
    term_id       UUID NOT NULL REFERENCES terms(id) ON DELETE RESTRICT,
    date_enrolled TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- A student cannot be enrolled in the same subject + term more than once.
    UNIQUE (student_id, subject_code, term_id)
);

-- ------------------------------------------------------------
-- TABLE: grade_components
-- Defines gradable items/categories (Activity, Quiz, Term Exam, etc.)
-- for a Subject + Term, set up by the Admin.
-- ------------------------------------------------------------
CREATE TABLE grade_components (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_code       VARCHAR(20) NOT NULL REFERENCES subjects(subject_code) ON DELETE CASCADE,
    term_id            UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
    component_type     component_type NOT NULL,
    component_name     VARCHAR(150) NOT NULL,
    max_score          NUMERIC(6,2) NOT NULL,
    weight_percentage  NUMERIC(5,2),
    display_order      SMALLINT NOT NULL DEFAULT 0,
    status             component_status NOT NULL DEFAULT 'ACTIVE',
    created_by         UUID NOT NULL REFERENCES admins(id) ON DELETE RESTRICT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- TABLE: scores
-- One student's score for one grade component.
-- The full set per enrollment = the student's "grade breakdown".
-- ------------------------------------------------------------
CREATE TABLE scores (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id  UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    component_id   UUID NOT NULL REFERENCES grade_components(id) ON DELETE CASCADE,
    raw_score      NUMERIC(6,2) NOT NULL,
    status         post_status NOT NULL DEFAULT 'DRAFT',
    date_encoded   TIMESTAMPTZ NOT NULL DEFAULT now(),
    date_posted    TIMESTAMPTZ,
    encoded_by     UUID NOT NULL REFERENCES admins(id) ON DELETE RESTRICT,
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- One score per student per component.
    UNIQUE (enrollment_id, component_id)
);

-- ------------------------------------------------------------
-- TABLE: computed_grades
-- Derived/summary final grade per enrollment.
-- ------------------------------------------------------------
CREATE TABLE computed_grades (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id        UUID NOT NULL UNIQUE REFERENCES enrollments(id) ON DELETE CASCADE,
    final_numeric_grade  NUMERIC(5,2),
    remarks              grade_remarks,
    status               post_status NOT NULL DEFAULT 'DRAFT',
    last_computed_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- TABLE: audit_logs
-- Tracks admin/account/grade changes.
-- ------------------------------------------------------------
CREATE TABLE audit_logs (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_admin_id   UUID REFERENCES admins(id) ON DELETE SET NULL,
    actor_student_id UUID REFERENCES students(id) ON DELETE SET NULL,
    action           VARCHAR(100) NOT NULL,
    target_record    VARCHAR(255),
    metadata         JSONB,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- INDEXES (beyond the implicit ones from UNIQUE/PK)
-- ------------------------------------------------------------
CREATE INDEX idx_enrollments_student_id   ON enrollments(student_id);
CREATE INDEX idx_enrollments_subject_code ON enrollments(subject_code);
CREATE INDEX idx_enrollments_term_id      ON enrollments(term_id);
CREATE INDEX idx_scores_enrollment_id     ON scores(enrollment_id);
CREATE INDEX idx_scores_component_id      ON scores(component_id);
CREATE INDEX idx_grade_components_subject ON grade_components(subject_code, term_id);
CREATE INDEX idx_audit_logs_created_at    ON audit_logs(created_at);

-- ------------------------------------------------------------
-- AUTO-UPDATE updated_at TRIGGERS
-- (Supabase doesn't do this automatically — Postgres needs a trigger.)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_students_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_admins_updated_at
    BEFORE UPDATE ON admins
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_accounts_updated_at
    BEFORE UPDATE ON accounts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_subjects_updated_at
    BEFORE UPDATE ON subjects
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_enrollments_updated_at
    BEFORE UPDATE ON enrollments
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_grade_components_updated_at
    BEFORE UPDATE ON grade_components
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_scores_updated_at
    BEFORE UPDATE ON scores
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- End of schema
-- ============================================================
