import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import { parseAdminStudentInput } from "@/lib/admin-students";
import type { AdminStudent } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };
type StudentRow = Omit<AdminStudent, "has_account"> & { has_account: boolean };

function isPostgresError(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

async function getStudentId(context: RouteContext) {
  const { id } = await context.params;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    ? id
    : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  const id = await getStudentId(context);
  if (!id) return Response.json({ error: "Invalid student ID." }, { status: 400 });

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
    const result = await getDbPool().query<StudentRow>(
      `UPDATE students
       SET student_id = $1, first_name = $2, middle_name = $3, last_name = $4,
           email = $5, course_program = $6, year_level = $7, status = $8
       WHERE id = $9
       RETURNING id, student_id, first_name, middle_name, last_name,
                 email, course_program, year_level, status,
                 EXISTS (SELECT 1 FROM accounts a WHERE a.student_id = students.id) AS has_account`,
      [
        student.student_id,
        student.first_name,
        student.middle_name,
        student.last_name,
        student.email,
        student.course_program,
        student.year_level,
        student.status,
        id,
      ]
    );
    if (!result.rows[0]) {
      return Response.json({ error: "Student not found." }, { status: 404 });
    }
    return Response.json({ student: result.rows[0] });
  } catch (error) {
    if (isPostgresError(error, "23505")) {
      return Response.json({ error: "A student with this ID or email already exists." }, { status: 409 });
    }
    console.error("Could not update student:", error);
    return Response.json({ error: "Could not update student. Please try again." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  const id = await getStudentId(context);
  if (!id) return Response.json({ error: "Invalid student ID." }, { status: 400 });

  try {
    const result = await getDbPool().query("DELETE FROM students WHERE id = $1", [id]);
    if (result.rowCount === 0) {
      return Response.json({ error: "Student not found." }, { status: 404 });
    }
    return Response.json({ deleted: true });
  } catch (error) {
    console.error("Could not delete student:", error);
    return Response.json({ error: "Could not delete student. Please try again." }, { status: 503 });
  }
}
