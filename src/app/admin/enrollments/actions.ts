"use server";

import { getAuthSession } from "@/lib/auth";
import { getDbPool } from "@/lib/db";
import { enrollmentSchema } from "@/lib/enrollments";

function isPostgresError(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

export async function createEnrollmentAction(input: unknown) {
  const session = await getAuthSession();
  if (!session) return { success: false as const, message: "Authentication required." };
  if (session.role !== "admin") return { success: false as const, message: "Admin access required." };

  const validation = enrollmentSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false as const,
      message: validation.error.issues[0]?.message ?? "Select a student, subject, and term.",
    };
  }

  try {
    await getDbPool().query(
      `INSERT INTO enrollments (student_id, subject_code, admin_id, term_id)
       VALUES ($1, $2, $3, $4)`,
      [validation.data.studentId, validation.data.subjectCode, session.id, validation.data.termId]
    );
    return { success: true as const };
  } catch (error) {
    if (isPostgresError(error, "23505")) {
      return {
        success: false as const,
        message: "This student is already enrolled in this subject for this term.",
      };
    }
    console.error("Could not create enrollment:", error);
    return {
      success: false as const,
      message: "Could not enroll this student. Please try again.",
    };
  }
}
