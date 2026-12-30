import type { AdminStudent } from "@/lib/types";

export type AdminStudentInput = Omit<AdminStudent, "id" | "has_account">;

function isStudentStatus(value: unknown): value is AdminStudent["status"] {
  return value === "ACTIVE" || value === "INACTIVE" || value === "GRADUATED" || value === "DROPPED";
}

function isValidText(value: string, maximumLength: number) {
  return value.length > 0 && Array.from(value).length <= maximumLength && !value.includes("\0");
}

export function parseAdminStudentInput(body: unknown): AdminStudentInput | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;

  const values = body as Record<string, unknown>;
  const studentId = typeof values.student_id === "string" ? values.student_id.trim() : "";
  const firstName = typeof values.first_name === "string" ? values.first_name.trim() : "";
  const middleName = typeof values.middle_name === "string" ? values.middle_name.trim() : "";
  const lastName = typeof values.last_name === "string" ? values.last_name.trim() : "";
  const email = typeof values.email === "string" ? values.email.trim() : "";
  const courseProgram = typeof values.course_program === "string" ? values.course_program.trim() : "";
  const yearLevel = values.year_level;
  const status = values.status;

  if (
    !isValidText(studentId, 50) ||
    !/^[0-9]+$/.test(studentId) ||
    !isValidText(firstName, 100) ||
    (middleName !== "" && !isValidText(middleName, 100)) ||
    !isValidText(lastName, 100) ||
    !isValidText(email, 255) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !isValidText(courseProgram, 100) ||
    typeof yearLevel !== "number" ||
    !Number.isInteger(yearLevel) ||
    ![1, 2, 3, 4].includes(yearLevel) ||
    !isStudentStatus(status)
  ) {
    return null;
  }

  return {
    student_id: studentId,
    first_name: firstName,
    middle_name: middleName || null,
    last_name: lastName,
    email,
    course_program: courseProgram,
    year_level: yearLevel,
    status,
  };
}
