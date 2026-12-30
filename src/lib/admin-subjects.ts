import type { AdminSubject } from "@/lib/types";

export type AdminSubjectInput = Omit<AdminSubject, "id">;

export function parseAdminSubjectInput(body: unknown): AdminSubjectInput | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;

  const values = body as Record<string, unknown>;
  const subjectCode = typeof values.subject_code === "string" ? values.subject_code.trim() : "";
  const subjectTitle = typeof values.subject_title === "string" ? values.subject_title.trim() : "";
  const courseProgram = typeof values.course_program === "string" ? values.course_program.trim() : "";
  const units = values.units;

  if (
    !subjectCode ||
    Array.from(subjectCode).length > 20 ||
    subjectCode.includes("\0") ||
    !subjectTitle ||
    Array.from(subjectTitle).length > 150 ||
    subjectTitle.includes("\0") ||
    !courseProgram ||
    Array.from(courseProgram).length > 100 ||
    courseProgram.includes("\0") ||
    typeof units !== "number" ||
    !Number.isFinite(units) ||
    units <= 0 ||
    units > 99.9 ||
    !Number.isInteger(units * 10)
  ) {
    return null;
  }

  return {
    subject_code: subjectCode,
    subject_title: subjectTitle,
    units,
    course_program: courseProgram,
  };
}
