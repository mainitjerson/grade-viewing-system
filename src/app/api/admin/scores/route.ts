import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import {
  getGradeBreakdown,
  getGradeEquivalent,
  type GradeComponentForCalculation,
  type GradeScoreForCalculation,
} from "@/lib/grade-computation";
import { z } from "zod";

type EnrollmentRow = {
  enrollment_id: string;
  student_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
};

type ComponentRow = GradeComponentForCalculation;

type ScoreRow = GradeScoreForCalculation;

export async function GET(request: Request) {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });

  const params = new URL(request.url).searchParams;
  const selection = z.object({
    subjectCode: z.string().trim().min(1),
    termId: z.string().uuid(),
  }).safeParse({
    subjectCode: params.get("subjectCode"),
    termId: params.get("termId"),
  });
  if (!selection.success) {
    return Response.json({ error: "Select a valid subject and term." }, { status: 400 });
  }

  try {
    const pool = getDbPool();
    const [enrollmentsResult, componentsResult, scoresResult] = await Promise.all([
      pool.query<EnrollmentRow>(
        `SELECT enrollment.id AS enrollment_id,
                student.student_id, student.first_name, student.middle_name, student.last_name
         FROM enrollments enrollment
         JOIN students student ON student.id = enrollment.student_id
         WHERE enrollment.subject_code = $1 AND enrollment.term_id = $2
         ORDER BY student.last_name, student.first_name, student.student_id`,
        [selection.data.subjectCode, selection.data.termId],
      ),
      pool.query<ComponentRow>(
        `SELECT id, component_type, component_name, max_score, weight_percentage
         FROM grade_components
         WHERE subject_code = $1 AND term_id = $2 AND status = 'ACTIVE'
         ORDER BY display_order, component_type, component_name`,
        [selection.data.subjectCode, selection.data.termId],
      ),
      pool.query<ScoreRow>(
        `SELECT score.enrollment_id, score.component_id, score.raw_score,
                score.status
         FROM scores score
         JOIN enrollments enrollment ON enrollment.id = score.enrollment_id
         JOIN grade_components component ON component.id = score.component_id
         WHERE enrollment.subject_code = $1
           AND enrollment.term_id = $2
           AND component.status = 'ACTIVE'`,
        [selection.data.subjectCode, selection.data.termId],
      ),
    ]);

    const scoresByEnrollment = new Map<string, Record<string, { rawScore: number; status: "DRAFT" | "POSTED" }>>();
    for (const score of scoresResult.rows) {
      const studentScores = scoresByEnrollment.get(score.enrollment_id) ?? {};
      studentScores[score.component_id] = {
        rawScore: Number(score.raw_score),
        status: score.status,
      };
      scoresByEnrollment.set(score.enrollment_id, studentScores);
    }

    const postedCounts = new Map<string, number>();
    const componentCounts = new Map<string, { scoreCount: number; postedCount: number }>();
    let totalScoreCount = 0;
    let totalPostedCount = 0;
    for (const score of scoresResult.rows) {
      const counts = componentCounts.get(score.component_id) ?? { scoreCount: 0, postedCount: 0 };
      counts.scoreCount += 1;
      totalScoreCount += 1;
      if (score.status === "POSTED") {
        counts.postedCount += 1;
        totalPostedCount += 1;
        postedCounts.set(score.enrollment_id, (postedCounts.get(score.enrollment_id) ?? 0) + 1);
      }
      componentCounts.set(score.component_id, counts);
    }

    const components = componentsResult.rows.map((component) => {
      const counts = componentCounts.get(component.id) ?? { scoreCount: 0, postedCount: 0 };
      return {
        id: component.id,
        componentType: component.component_type,
        componentName: component.component_name,
        maxScore: Number(component.max_score),
        scoreCount: counts.scoreCount,
        postedCount: counts.postedCount,
        allPosted: counts.scoreCount > 0 && counts.scoreCount === counts.postedCount,
      };
    });
    const weights = getGradeBreakdown("", componentsResult.rows, []).weights;

    return Response.json({
      components,
      weights,
      scoreCount: totalScoreCount,
      postedScoreCount: totalPostedCount,
      allScoresPosted: totalScoreCount > 0 && totalPostedCount === totalScoreCount,
      students: enrollmentsResult.rows.map((enrollment) => {
        const gradeBreakdown = getGradeBreakdown(
          enrollment.enrollment_id,
          componentsResult.rows,
          scoresResult.rows,
        );
        const runningAverage = gradeBreakdown.runningGrade;
        return {
          enrollmentId: enrollment.enrollment_id,
          studentId: enrollment.student_id,
          name: [enrollment.first_name, enrollment.middle_name, enrollment.last_name].filter(Boolean).join(" "),
          postedCount: postedCounts.get(enrollment.enrollment_id) ?? 0,
          runningAverage,
          gradeBreakdown,
          gradeEquivalent: getGradeEquivalent(runningAverage),
          scores: scoresByEnrollment.get(enrollment.enrollment_id) ?? {},
        };
      }),
    });
  } catch (error) {
    console.error("Could not load score sheet:", error);
    return Response.json({ error: "Could not load this score sheet. Please try again." }, { status: 503 });
  }
}
