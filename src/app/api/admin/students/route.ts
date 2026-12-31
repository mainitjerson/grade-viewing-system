import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import { parseAdminStudentInput } from "@/lib/admin-students";
import type { AdminStudent } from "@/lib/types";

type StudentRow = Omit<AdminStudent, "has_account"> & { has_account: boolean };

function isPostgresError(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

export async function GET(request: Request) {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  try {
    const searchTerm = new URL(request.url).searchParams.get("q")?.trim() ?? "";
    const whereClause = searchTerm
      ? `WHERE s.student_id ILIKE $1
           OR concat_ws(' ', s.first_name, s.middle_name, s.last_name) ILIKE $1`
      : "";
    const limitClause = searchTerm ? "LIMIT 10" : "";
    const result = await getDbPool().query<StudentRow>(
      `SELECT s.id, s.student_id, s.first_name, s.middle_name, s.last_name,
              s.email, s.course_program, s.year_level, s.status,
              (a.id IS NOT NULL) AS has_account
       FROM students s
       LEFT JOIN accounts a ON a.student_id = s.id
       ${whereClause}
       ORDER BY s.last_name, s.first_name, s.student_id`
       + ` ${limitClause}`,
      searchTerm ? [`%${searchTerm}%`] : []
    );
    return Response.json({ students: result.rows });
  } catch (error) {
    console.error("Could not load students:", error);
    return Response.json({ error: "Could not load students. Please try again." }, { status: 503 });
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
    return Response.json({ error: "Provide all required student details." }, { status: 400 });
  }

  const student = parseAdminStudentInput(body);
  if (!student) {
    return Response.json({ error: "Enter valid student details, course/program, year level, and status." }, { status: 400 });
  }

  try {
    const result = await getDbPool().query<Omit<AdminStudent, "has_account">>(
      `INSERT INTO students
         (student_id, first_name, middle_name, last_name, email, course_program, year_level, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, student_id, first_name, middle_name, last_name,
                 email, course_program, year_level, status`,
      [
        student.student_id,
        student.first_name,
        student.middle_name,
        student.last_name,
        student.email,
        student.course_program,
        student.year_level,
        student.status,
      ]
    );
    return Response.json({ student: { ...result.rows[0], has_account: false } }, { status: 201 });
  } catch (error) {
    if (isPostgresError(error, "23505")) {
      return Response.json({ error: "A student with this ID or email already exists." }, { status: 409 });
    }
    console.error("Could not add student:", error);
    return Response.json({ error: "Could not add student. Please try again." }, { status: 503 });
  }
}
