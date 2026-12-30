import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import { parseAdminSubjectInput } from "@/lib/admin-subjects";
import type { AdminSubject } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };
type SubjectRow = Omit<AdminSubject, "units"> & { units: string };

function isPostgresError(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

function toAdminSubject(row: SubjectRow): AdminSubject {
  return { ...row, units: Number(row.units) };
}

async function getSubjectId(context: RouteContext) {
  const { id } = await context.params;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    ? id
    : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  const id = await getSubjectId(context);
  if (!id) return Response.json({ error: "Invalid subject ID." }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Provide all required subject details." }, { status: 400 });
  }

  const subject = parseAdminSubjectInput(body);
  if (!subject) {
    return Response.json({ error: "Enter a valid code, title, units, and course/program." }, { status: 400 });
  }

  try {
    const result = await getDbPool().query<SubjectRow>(
      `UPDATE subjects
       SET subject_code = $1, subject_title = $2, units = $3, course_program = $4
       WHERE id = $5
       RETURNING id, subject_code, subject_title, units, course_program`,
      [subject.subject_code, subject.subject_title, subject.units, subject.course_program, id]
    );
    if (!result.rows[0]) {
      return Response.json({ error: "Subject not found." }, { status: 404 });
    }
    return Response.json({ subject: toAdminSubject(result.rows[0]) });
  } catch (error) {
    if (isPostgresError(error, "23505")) {
      return Response.json({ error: "A subject with this code already exists." }, { status: 409 });
    }
    if (isPostgresError(error, "23503")) {
      return Response.json(
        { error: "The subject code cannot be changed because it is referenced by existing records." },
        { status: 409 }
      );
    }
    console.error("Could not update subject:", error);
    return Response.json({ error: "Could not update subject. Please try again." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  const id = await getSubjectId(context);
  if (!id) return Response.json({ error: "Invalid subject ID." }, { status: 400 });

  try {
    const result = await getDbPool().query(
      "DELETE FROM subjects WHERE id = $1",
      [id]
    );
    if (result.rowCount === 0) {
      return Response.json({ error: "Subject not found." }, { status: 404 });
    }
    return Response.json({ deleted: true });
  } catch (error) {
    if (isPostgresError(error, "23503")) {
      return Response.json(
        { error: "This subject cannot be deleted because it is used by existing enrollments." },
        { status: 409 }
      );
    }
    console.error("Could not delete subject:", error);
    return Response.json({ error: "Could not delete subject. Please try again." }, { status: 503 });
  }
}
