import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import { termSchema } from "@/lib/enrollments";

type TermRow = {
  id: string;
  school_year: string;
  semester: "FIRST_SEM" | "SECOND_SEM" | "SUMMER";
};

function isPostgresError(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

export async function GET() {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  try {
    const result = await getDbPool().query<TermRow>(
      `SELECT id, school_year, semester
       FROM terms
       ORDER BY school_year DESC,
                CASE semester
                  WHEN 'FIRST_SEM' THEN 1
                  WHEN 'SECOND_SEM' THEN 2
                  WHEN 'SUMMER' THEN 3
                END`
    );
    return Response.json({ terms: result.rows });
  } catch (error) {
    console.error("Could not load terms:", error);
    return Response.json({ error: "Could not load terms. Please try again." }, { status: 503 });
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
    return Response.json({ error: "Provide a school year and semester." }, { status: 400 });
  }

  const validation = termSchema.safeParse(body);
  if (!validation.success) {
    return Response.json(
      { error: validation.error.issues[0]?.message ?? "Enter a valid school year and semester." },
      { status: 400 }
    );
  }

  try {
    const result = await getDbPool().query<TermRow>(
      `INSERT INTO terms (school_year, semester)
       VALUES ($1, $2)
       RETURNING id, school_year, semester`,
      [validation.data.schoolYear, validation.data.semester]
    );
    return Response.json({ term: result.rows[0] }, { status: 201 });
  } catch (error) {
    if (isPostgresError(error, "23505")) {
      return Response.json(
        { error: "This school year and semester already exist." },
        { status: 409 }
      );
    }
    console.error("Could not create term:", error);
    return Response.json({ error: "Could not create term. Please try again." }, { status: 503 });
  }
}
