import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import {
  getGradeEquivalent,
  getRunningGrade,
  type GradeComponentForCalculation,
  type GradeScoreForCalculation,
} from "@/lib/grade-computation";

type EnrollmentRow = {
  enrollment_id: string;
  subject_code: string;
  subject_title: string;
  school_year: string;
  semester: string;
};

type ComponentRow = GradeComponentForCalculation & {
  enrollment_id: string;
};

type ScoreRow = GradeScoreForCalculation & {
  date_posted: string | null;
};

export async function GET() {
  const session = await getAuthSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "student") return Response.json({ error: "Student access required." }, { status: 403 });

  try {
    const pool = getDbPool();
    const [enrollmentsResult, componentsResult, scoresResult] = await Promise.all([
      pool.query<EnrollmentRow>(
        `SELECT enrollment.id AS enrollment_id,
                subject.subject_code, subject.subject_title,
                term.school_year, term.semester
         FROM enrollments enrollment
         JOIN subjects subject ON subject.subject_code = enrollment.subject_code
         JOIN terms term ON term.id = enrollment.term_id
         WHERE enrollment.student_id = $1
         ORDER BY term.school_year DESC,
                  CASE term.semester
                    WHEN 'FIRST_SEM' THEN 1
                    WHEN 'SECOND_SEM' THEN 2
                    WHEN 'SUMMER' THEN 3
                  END,
                  subject.subject_code`,
        [session.id],
      ),
      pool.query<ComponentRow>(
        `SELECT enrollment.id AS enrollment_id,
                component.id, component.component_type, component.component_name,
                component.max_score, component.weight_percentage
         FROM enrollments enrollment
         JOIN grade_components component
           ON component.subject_code = enrollment.subject_code
          AND component.term_id = enrollment.term_id
          AND component.status = 'ACTIVE'
         WHERE enrollment.student_id = $1
         ORDER BY enrollment.id, component.display_order, component.component_type, component.component_name`,
        [session.id],
      ),
      pool.query<ScoreRow>(
        `SELECT score.enrollment_id, score.component_id, score.raw_score, score.status,
                to_char(score.date_posted, 'Mon DD, YYYY') AS date_posted
         FROM scores score
         JOIN enrollments enrollment ON enrollment.id = score.enrollment_id
         JOIN grade_components component ON component.id = score.component_id
         WHERE enrollment.student_id = $1
           AND score.status = 'POSTED'
           AND component.status = 'ACTIVE'
         ORDER BY score.date_posted DESC`,
        [session.id],
      ),
    ]);

    const componentsByEnrollment = new Map<string, ComponentRow[]>();
    for (const component of componentsResult.rows) {
      const current = componentsByEnrollment.get(component.enrollment_id) ?? [];
      current.push(component);
      componentsByEnrollment.set(component.enrollment_id, current);
    }

    const scoresByEnrollment = new Map<string, ScoreRow[]>();
    for (const score of scoresResult.rows) {
      const current = scoresByEnrollment.get(score.enrollment_id) ?? [];
      current.push(score);
      scoresByEnrollment.set(score.enrollment_id, current);
    }

    return Response.json({
      enrollments: enrollmentsResult.rows.map((enrollment) => {
        const components = componentsByEnrollment.get(enrollment.enrollment_id) ?? [];
        const postedScores = scoresByEnrollment.get(enrollment.enrollment_id) ?? [];
        const componentsById = new Map(components.map((component) => [component.id, component]));
        const postedComponents = postedScores.map((score) => {
          const component = componentsById.get(score.component_id);
          if (!component) throw new Error("Posted score is missing its active grade component.");
          return {
            id: score.component_id,
            componentType: component.component_type,
            componentName: component.component_name,
            maxScore: Number(component.max_score),
            rawScore: Number(score.raw_score),
            datePosted: score.date_posted,
          };
        });
        const runningGrade = getRunningGrade(enrollment.enrollment_id, components, postedScores);
        return {
          enrollmentId: enrollment.enrollment_id,
          subjectCode: enrollment.subject_code,
          subjectTitle: enrollment.subject_title,
          schoolYear: enrollment.school_year,
          semester: enrollment.semester,
          totalComponents: components.length,
          runningGrade,
          gradeEquivalent: getGradeEquivalent(runningGrade),
          postedComponents,
        };
      }),
    });
  } catch (error) {
    console.error("Could not load student grades:", error);
    return Response.json({ error: "Could not load your posted grades. Please try again." }, { status: 503 });
  }
}
