"use server";

import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import { z } from "zod";

const uuidSchema = z.string().uuid();
const componentTypes = ["ACTIVITY", "QUIZ", "TERM_EXAM", "PROJECT", "OTHER"] as const;

function isPostgresError(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

async function getAdminSession() {
  const session = await getAuthSession();
  return session?.role === "admin" ? session : null;
}

export async function upsertScore(input: unknown) {
  const session = await getAdminSession();
  if (!session) return { success: false as const, message: "Admin access required." };

  const inputSchema = z.object({
    enrollmentId: uuidSchema,
    componentId: uuidSchema,
    rawScore: z.number().finite(),
  });
  const validation = inputSchema.safeParse(input);
  if (!validation.success) {
    return { success: false as const, message: validation.error.issues[0]?.message ?? "Enter a valid score." };
  }

  try {
    const pool = getDbPool();
    const scope = await pool.query<{ max_score: string }>(
      `SELECT component.max_score
       FROM grade_components component
       JOIN enrollments enrollment
         ON enrollment.subject_code = component.subject_code
        AND enrollment.term_id = component.term_id
       WHERE enrollment.id = $1
         AND component.id = $2
         AND component.status = 'ACTIVE'`,
      [validation.data.enrollmentId, validation.data.componentId],
    );
    const component = scope.rows[0];
    if (!component) {
      return { success: false as const, message: "This student or component is no longer available." };
    }

    const scoreValidation = z.number()
      .finite("Enter a valid number.")
      .min(0, "Score cannot be negative.")
      .max(Number(component.max_score), `Score cannot exceed ${component.max_score}.`)
      .safeParse(validation.data.rawScore);
    if (!scoreValidation.success) {
      return { success: false as const, message: scoreValidation.error.issues[0]?.message ?? "Enter a valid score." };
    }

    await pool.query(
      `INSERT INTO scores (enrollment_id, component_id, raw_score, status, encoded_by)
       VALUES ($1, $2, $3, 'DRAFT', $4)
       ON CONFLICT (enrollment_id, component_id)
       DO UPDATE SET raw_score = EXCLUDED.raw_score, updated_at = now()`,
      [validation.data.enrollmentId, validation.data.componentId, scoreValidation.data, session.id],
    );
    return { success: true as const };
  } catch (error) {
    console.error("Could not save score:", error);
    return { success: false as const, message: "Could not save this score. Please try again." };
  }
}

export async function toggleAllScores(input: unknown) {
  const session = await getAdminSession();
  if (!session) return { success: false as const, message: "Admin access required." };

  const validation = z.object({
    subjectCode: z.string().trim().min(1),
    termId: uuidSchema,
  }).safeParse(input);
  if (!validation.success) return { success: false as const, message: "Select a valid subject and term." };

  const client = await getDbPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `SELECT id
       FROM grade_components
       WHERE subject_code = $1 AND term_id = $2 AND status = 'ACTIVE'
       FOR UPDATE`,
      [validation.data.subjectCode, validation.data.termId],
    );
    const counts = await client.query<{ total_count: string; posted_count: string }>(
      `SELECT COUNT(*) AS total_count,
              COUNT(*) FILTER (WHERE score.status = 'POSTED') AS posted_count
       FROM scores score
       JOIN grade_components component ON component.id = score.component_id
       WHERE component.subject_code = $1
         AND component.term_id = $2
         AND component.status = 'ACTIVE'`,
      [validation.data.subjectCode, validation.data.termId],
    );
    const totalCount = Number(counts.rows[0].total_count);
    const postedCount = Number(counts.rows[0].posted_count);
    const nextStatus = totalCount > 0 && postedCount === totalCount ? "DRAFT" : "POSTED";
    const result = await client.query(
      `UPDATE scores
       SET status = $3::post_status,
           date_posted = CASE WHEN $3::post_status = 'POSTED' THEN now() ELSE NULL END,
           updated_at = now()
       FROM grade_components component
       WHERE component.id = scores.component_id
         AND component.subject_code = $1
         AND component.term_id = $2
         AND component.status = 'ACTIVE'`,
      [validation.data.subjectCode, validation.data.termId, nextStatus],
    );
    await client.query("COMMIT");
    return {
      success: true as const,
      allPosted: nextStatus === "POSTED",
      updatedCount: result.rowCount ?? 0,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Could not update scores for this subject and term:", error);
    return { success: false as const, message: "Could not update scores. Please try again." };
  } finally {
    client.release();
  }
}

export async function toggleComponentScores(input: unknown) {
  const session = await getAdminSession();
  if (!session) return { success: false as const, message: "Admin access required." };

  const validation = uuidSchema.safeParse(input);
  if (!validation.success) return { success: false as const, message: "Select a valid component." };

  const client = await getDbPool().connect();
  try {
    await client.query("BEGIN");
    const component = await client.query<{ id: string }>(
      `SELECT id
       FROM grade_components
       WHERE id = $1 AND status = 'ACTIVE'
       FOR UPDATE`,
      [validation.data],
    );
    if (component.rowCount !== 1) {
      await client.query("ROLLBACK");
      return { success: false as const, message: "This component is no longer available." };
    }

    const counts = await client.query<{ total_count: string; posted_count: string }>(
      `SELECT COUNT(*) AS total_count,
              COUNT(*) FILTER (WHERE status = 'POSTED') AS posted_count
       FROM scores
       WHERE component_id = $1`,
      [validation.data],
    );
    const totalCount = Number(counts.rows[0].total_count);
    const postedCount = Number(counts.rows[0].posted_count);
    const nextStatus = totalCount > 0 && postedCount === totalCount ? "DRAFT" : "POSTED";
    const updated = await client.query(
      `UPDATE scores
       SET status = $2::post_status,
           date_posted = CASE WHEN $2::post_status = 'POSTED' THEN now() ELSE NULL END,
           updated_at = now()
       WHERE component_id = $1`,
      [validation.data, nextStatus],
    );
    await client.query("COMMIT");
    return {
      success: true as const,
      allPosted: nextStatus === "POSTED",
      updatedCount: updated.rowCount ?? 0,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Could not update scores for this component:", error);
    return { success: false as const, message: "Could not update this component's scores. Please try again." };
  } finally {
    client.release();
  }
}

export async function addComponent(input: unknown) {
  const session = await getAdminSession();
  if (!session) return { success: false as const, message: "Admin access required." };

  const validation = z.object({
    subjectCode: z.string().trim().min(1),
    termId: uuidSchema,
    componentType: z.enum(componentTypes),
    componentName: z.string().trim().min(1, "Enter a component name.").max(150),
    maxScore: z.number().finite().positive("Max score must be greater than zero."),
    weightPercentage: z.number().finite().min(0).max(100).nullable().optional(),
  }).safeParse(input);
  if (!validation.success) {
    return { success: false as const, message: validation.error.issues[0]?.message ?? "Enter valid component details." };
  }

  const client = await getDbPool().connect();
  try {
    await client.query("BEGIN");
    const subject = await client.query(
      `SELECT subject_code FROM subjects WHERE subject_code = $1 FOR UPDATE`,
      [validation.data.subjectCode],
    );
    if (subject.rowCount !== 1) {
      await client.query("ROLLBACK");
      return { success: false as const, message: "Select a valid subject and term." };
    }

    const nextOrder = await client.query<{ next_order: number }>(
      `SELECT COALESCE(MAX(display_order), 0) + 1 AS next_order
       FROM grade_components
       WHERE subject_code = $1 AND term_id = $2`,
      [validation.data.subjectCode, validation.data.termId],
    );
    if (nextOrder.rows[0].next_order > 32767) {
      await client.query("ROLLBACK");
      return { success: false as const, message: "No more component columns can be added to this subject and term." };
    }

    const result = await client.query(
      `INSERT INTO grade_components (
         subject_code, term_id, component_type, component_name, max_score,
         weight_percentage, display_order, status, created_by
       )
       SELECT subject.subject_code, term.id, $3, $4, $5, $6, $7, 'ACTIVE', $8
       FROM subjects subject
       CROSS JOIN terms term
       WHERE subject.subject_code = $1 AND term.id = $2
       RETURNING id`,
      [
        validation.data.subjectCode,
        validation.data.termId,
        validation.data.componentType,
        validation.data.componentName,
        validation.data.maxScore,
        validation.data.weightPercentage ?? null,
        nextOrder.rows[0].next_order,
        session.id,
      ],
    );
    if (result.rowCount !== 1) {
      await client.query("ROLLBACK");
      return { success: false as const, message: "Select a valid subject and term." };
    }

    await client.query("COMMIT");
    return { success: true as const };
  } catch (error) {
    await client.query("ROLLBACK");
    if (isPostgresError(error, "22P02")) {
      return { success: false as const, message: "Select a valid subject and term." };
    }
    console.error("Could not add grade component:", error);
    return { success: false as const, message: "Could not add this component. Please try again." };
  } finally {
    client.release();
  }
}

export async function updateComponent(input: unknown) {
  const session = await getAdminSession();
  if (!session) return { success: false as const, message: "Admin access required." };

  const validation = z.object({
    componentId: uuidSchema,
    componentType: z.enum(componentTypes),
    componentName: z.string().trim().min(1, "Enter a component name.").max(150),
    maxScore: z.number().finite().positive("Max score must be greater than zero."),
  }).safeParse(input);
  if (!validation.success) {
    return { success: false as const, message: validation.error.issues[0]?.message ?? "Enter valid component details." };
  }

  const client = await getDbPool().connect();
  try {
    await client.query("BEGIN");
    const component = await client.query<{ id: string }>(
      `SELECT id
       FROM grade_components
       WHERE id = $1 AND status = 'ACTIVE'
       FOR UPDATE`,
      [validation.data.componentId],
    );
    if (component.rowCount !== 1) {
      await client.query("ROLLBACK");
      return { success: false as const, message: "This component is no longer available." };
    }

    const outOfRangeScores = await client.query<{ count: string }>(
      `SELECT COUNT(*) AS count
       FROM scores
       WHERE component_id = $1 AND raw_score > $2`,
      [validation.data.componentId, validation.data.maxScore],
    );
    const invalidScoreCount = Number(outOfRangeScores.rows[0].count);
    if (invalidScoreCount > 0) {
      await client.query("ROLLBACK");
      return {
        success: false as const,
        message: `Max score cannot be lower than ${invalidScoreCount} existing student score${invalidScoreCount === 1 ? "" : "s"}.`,
      };
    }

    await client.query(
      `UPDATE grade_components
       SET component_type = $2,
           component_name = $3,
           max_score = $4,
           updated_at = now()
       WHERE id = $1`,
      [
        validation.data.componentId,
        validation.data.componentType,
        validation.data.componentName,
        validation.data.maxScore,
      ],
    );
    await client.query("COMMIT");
    return { success: true as const };
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Could not update grade component:", error);
    return { success: false as const, message: "Could not update this component. Please try again." };
  } finally {
    client.release();
  }
}

export async function removeOrArchiveComponent(input: unknown) {
  const session = await getAdminSession();
  if (!session) return { success: false as const, message: "Admin access required." };

  const validation = z.object({
    componentId: uuidSchema,
    confirmed: z.boolean().optional().default(false),
  }).safeParse(input);
  if (!validation.success) return { success: false as const, message: "Select a valid component." };

  const client = await getDbPool().connect();
  try {
    await client.query("BEGIN");
    const component = await client.query<{ id: string }>(
      `SELECT id FROM grade_components WHERE id = $1 FOR UPDATE`,
      [validation.data.componentId],
    );
    if (component.rowCount !== 1) {
      await client.query("ROLLBACK");
      return { success: false as const, message: "This component is no longer available." };
    }

    const counts = await client.query<{ score_count: string; posted_count: string }>(
      `SELECT COUNT(*) AS score_count,
              COUNT(*) FILTER (WHERE status = 'POSTED') AS posted_count
       FROM scores
       WHERE component_id = $1`,
      [validation.data.componentId],
    );
    const scoreCount = Number(counts.rows[0].score_count);
    const postedCount = Number(counts.rows[0].posted_count);

    if (!validation.data.confirmed) {
      await client.query("ROLLBACK");
      return { success: true as const, confirmationRequired: true as const, scoreCount, postedCount };
    }

    if (scoreCount === 0) {
      await client.query("DELETE FROM grade_components WHERE id = $1", [validation.data.componentId]);
      await client.query("COMMIT");
      return { success: true as const, outcome: "deleted" as const, scoreCount, postedCount };
    }

    await client.query(
      `UPDATE grade_components SET status = 'ARCHIVED', updated_at = now() WHERE id = $1`,
      [validation.data.componentId],
    );
    await client.query("COMMIT");
    return { success: true as const, outcome: "archived" as const, scoreCount, postedCount };
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Could not remove grade component:", error);
    return { success: false as const, message: "Could not remove this component. Please try again." };
  } finally {
    client.release();
  }
}
