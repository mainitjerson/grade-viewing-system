import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import { z } from "zod";

type StudentEnrollmentRow = {
  id: string;
  student_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  subject_code: string;
  subject_title: string;
  term_id: string;
  school_year: string;
  semester: string;
};

export async function GET(request: Request) {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  const searchParams = new URL(request.url).searchParams;
  const hasStudentFilter = searchParams.has("studentId");
  const studentId = searchParams.get("studentId");
  if (hasStudentFilter && !z.string().uuid().safeParse(studentId).success) {
    return Response.json({ error: "Select a valid student." }, { status: 400 });
  }

  try {
    const result = await getDbPool().query<StudentEnrollmentRow>(
      `SELECT e.id, st.student_id, st.first_name, st.middle_name, st.last_name,
              s.subject_code, s.subject_title, t.id AS term_id, t.school_year, t.semester
       FROM enrollments e
       JOIN students st ON st.id = e.student_id
       JOIN subjects s ON s.subject_code = e.subject_code
       JOIN terms t ON t.id = e.term_id
       ${hasStudentFilter ? "WHERE e.student_id = $1" : ""}
       ORDER BY t.school_year DESC,
                CASE t.semester
                  WHEN 'FIRST_SEM' THEN 1
                  WHEN 'SECOND_SEM' THEN 2
                  WHEN 'SUMMER' THEN 3
                END,
                st.last_name, st.first_name, st.student_id, s.subject_code`,
      hasStudentFilter ? [studentId] : []
    );
    return Response.json({ enrollments: result.rows });
  } catch (error) {
    console.error("Could not load student enrollments:", error);
    return Response.json({ error: "Could not load this student's enrollments. Please try again." }, { status: 503 });
  }
}
