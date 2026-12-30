import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import { parseAdminSubjectInput } from "@/lib/admin-subjects";
import type { AdminSubject } from "@/lib/types";

type SubjectRow = Omit<AdminSubject, "units"> & { units: string };

function toAdminSubject(row: SubjectRow): AdminSubject {
  return { ...row, units: Number(row.units) };
}

function isPostgresError(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

export async function GET() {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  try {
    const result = await getDbPool().query<SubjectRow>(
      `SELECT id, subject_code, subject_title, units, course_program
       FROM subjects
       ORDER BY subject_code`
    );
    return Response.json({ subjects: result.rows.map(toAdminSubject) });
  } catch (error) {
    console.error("Could not load subjects:", error);
    return Response.json({ error: "Could not load subjects. Please try again." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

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
      `INSERT INTO subjects (subject_code, subject_title, units, course_program)
       VALUES ($1, $2, $3, $4)
       RETURNING id, subject_code, subject_title, units, course_program`,
      [subject.subject_code, subject.subject_title, subject.units, subject.course_program]
    );
    return Response.json({ subject: toAdminSubject(result.rows[0]) }, { status: 201 });
  } catch (error) {
    if (isPostgresError(error, "23505")) {
      return Response.json({ error: "A subject with this code already exists." }, { status: 409 });
    }
    console.error("Could not add subject:", error);
    return Response.json({ error: "Could not add subject. Please try again." }, { status: 503 });
  }
}
