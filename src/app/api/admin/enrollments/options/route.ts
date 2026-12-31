import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";

type SubjectOption = {
  subject_code: string;
  subject_title: string;
};

type TermOption = {
  id: string;
  school_year: string;
  semester: string;
};

export async function GET() {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  try {
    const [subjects, terms] = await Promise.all([
      getDbPool().query<SubjectOption>(
        `SELECT subject_code, subject_title
         FROM subjects
         ORDER BY subject_code`
      ),
      getDbPool().query<TermOption>(
        `SELECT id, school_year, semester
         FROM terms
         ORDER BY school_year DESC,
                  CASE semester
                    WHEN 'FIRST_SEM' THEN 1
                    WHEN 'SECOND_SEM' THEN 2
                    WHEN 'SUMMER' THEN 3
                  END`
      ),
    ]);

    return Response.json({ subjects: subjects.rows, terms: terms.rows });
  } catch (error) {
    console.error("Could not load enrollment options:", error);
    return Response.json({ error: "Could not load subjects and terms. Please try again." }, { status: 503 });
  }
}
