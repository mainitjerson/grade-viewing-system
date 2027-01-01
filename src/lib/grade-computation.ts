export const GRADE_COMPONENT_WEIGHTS = Object.freeze({
  activity: 20,
  project: 20,
  quiz: 20,
  attendance: 10,
  termExam: 30,
  examPortion: 0.5,
});

const GRADE_EQUIVALENTS = [
  { minimum: 96.5, equivalent: "1.00" },
  { minimum: 93.5, equivalent: "1.25" },
  { minimum: 90.5, equivalent: "1.50" },
  { minimum: 87.5, equivalent: "1.75" },
  { minimum: 84.5, equivalent: "2.00" },
  { minimum: 81.5, equivalent: "2.25" },
  { minimum: 78.5, equivalent: "2.50" },
  { minimum: 75.5, equivalent: "2.75" },
  { minimum: 75, equivalent: "3.00" },
] as const;

export function getGradeEquivalent(average: number | null): string | null {
  if (average === null || !Number.isFinite(average)) return null;

  const roundedAverage = Number(average.toFixed(2));
  if (roundedAverage < 75) return "5.00";
  return GRADE_EQUIVALENTS.find(({ minimum }) => roundedAverage >= minimum)?.equivalent ?? "1.00";
}

export type GradeComponentForCalculation = {
  id: string;
  component_type: string;
  component_name: string;
  max_score: number | string;
  weight_percentage: number | string | null;
};

export type GradeScoreForCalculation = {
  enrollment_id: string;
  component_id: string;
  raw_score: number | string;
  status: "DRAFT" | "POSTED";
};

export type GradeBreakdown = {
  activityProject: number | null;
  quiz: number | null;
  attendance: number | null;
  termExam: number | null;
  runningGrade: number | null;
  weights: {
    activityProject: number;
    quiz: number;
    attendance: number;
    termExam: number;
  };
};

type GradeCategory = "activity" | "project" | "quiz" | "attendance" | "termExam";

function isAttendanceComponent(component: GradeComponentForCalculation) {
  return /attendance|participation/i.test(component.component_name);
}

function componentsForCategory(
  components: GradeComponentForCalculation[],
  category: GradeCategory,
) {
  return components.filter((component) => {
    switch (category) {
      case "activity":
        return component.component_type === "ACTIVITY";
      case "project":
        return component.component_type === "PROJECT";
      case "quiz":
        return component.component_type === "QUIZ";
      case "attendance":
        return isAttendanceComponent(component);
      case "termExam":
        return component.component_type === "TERM_EXAM";
    }
  });
}

function categoryWeight(
  components: GradeComponentForCalculation[],
  category: GradeCategory,
) {
  const configuredWeights = componentsForCategory(components, category)
    .map((component) => component.weight_percentage)
    .filter((weight): weight is number | string => weight !== null)
    .map(Number)
    .filter(Number.isFinite);
  if (configuredWeights.length === 0) return GRADE_COMPONENT_WEIGHTS[category];
  return configuredWeights.reduce((sum, weight) => sum + weight, 0) / configuredWeights.length;
}

function componentScore(
  enrollmentId: string,
  components: GradeComponentForCalculation[],
  postedScores: GradeScoreForCalculation[],
  predicate: (component: GradeComponentForCalculation) => boolean,
) {
  const matchingComponents = components.filter(predicate);
  const matchingIds = new Set(matchingComponents.map((component) => component.id));
  return postedScores
    .filter((score) => score.enrollment_id === enrollmentId && matchingIds.has(score.component_id))
    .map((score) => ({
      actual: Number(score.raw_score),
      total: Number(matchingComponents.find((component) => component.id === score.component_id)?.max_score),
      name: matchingComponents.find((component) => component.id === score.component_id)?.component_name ?? "",
    }));
}

function aggregateRatio(scores: { actual: number; total: number }[]) {
  const totalScore = scores.reduce((sum, score) => sum + score.total, 0);
  if (totalScore <= 0) return null;
  return scores.reduce((sum, score) => sum + score.actual, 0) / totalScore;
}

export function getGradeBreakdown(
  enrollmentId: string,
  components: GradeComponentForCalculation[],
  scores: GradeScoreForCalculation[],
): GradeBreakdown {
  const postedScores = scores.filter((score) => score.status === "POSTED");
  let activityProject: number | null = null;
  let quiz: number | null = null;
  let attendance: number | null = null;
  let termExam: number | null = null;

  const activityScores = componentScore(
    enrollmentId,
    components,
    postedScores,
    (component) => component.component_type === "ACTIVITY",
  );
  const activityRatio = aggregateRatio(activityScores);
  if (activityRatio !== null) {
    activityProject = activityRatio * categoryWeight(components, "activity");
  }

  const quizScores = componentScore(
    enrollmentId,
    components,
    postedScores,
    (component) => component.component_type === "QUIZ",
  );
  const quizRatio = aggregateRatio(quizScores);
  if (quizRatio !== null) {
    quiz = quizRatio * categoryWeight(components, "quiz");
  }

  const projectScores = componentScore(
    enrollmentId,
    components,
    postedScores,
    (component) => component.component_type === "PROJECT",
  );
  if (projectScores.length > 0) {
    const averageProjectScore = projectScores.reduce((sum, score) => sum + score.actual, 0) / projectScores.length;
    activityProject = (activityProject ?? 0)
      + (averageProjectScore / 100) * categoryWeight(components, "project");
  }

  const attendanceScores = componentScore(
    enrollmentId,
    components,
    postedScores,
    isAttendanceComponent,
  );
  if (attendanceScores.length > 0) {
    const averageAttendanceScore = attendanceScores.reduce((sum, score) => sum + score.actual, 0) / attendanceScores.length;
    attendance = (averageAttendanceScore / 100) * categoryWeight(components, "attendance");
  }

  const termExamScores = componentScore(
    enrollmentId,
    components,
    postedScores,
    (component) => component.component_type === "TERM_EXAM",
  );
  const midtermRatio = aggregateRatio(termExamScores.filter((score) => /mid[\s-]?term/i.test(score.name)));
  const finalRatio = aggregateRatio(termExamScores.filter((score) => /final/i.test(score.name)));
  if (midtermRatio !== null || finalRatio !== null) {
    const midtermContribution = (midtermRatio ?? 0) * GRADE_COMPONENT_WEIGHTS.examPortion;
    const finalContribution = (finalRatio ?? 0) * GRADE_COMPONENT_WEIGHTS.examPortion;
    termExam = (midtermContribution + finalContribution) * categoryWeight(components, "termExam");
  }

  const contributions = [activityProject, quiz, attendance, termExam]
    .filter((contribution): contribution is number => contribution !== null);
  return {
    activityProject,
    quiz,
    attendance,
    termExam,
    runningGrade: contributions.length > 0
      ? contributions.reduce((sum, contribution) => sum + contribution, 0)
      : null,
    weights: {
      activityProject: categoryWeight(components, "activity") + categoryWeight(components, "project"),
      quiz: categoryWeight(components, "quiz"),
      attendance: categoryWeight(components, "attendance"),
      termExam: categoryWeight(components, "termExam"),
    },
  };
}

export function getRunningGrade(
  enrollmentId: string,
  components: GradeComponentForCalculation[],
  scores: GradeScoreForCalculation[],
): number | null {
  return getGradeBreakdown(enrollmentId, components, scores).runningGrade;
}
