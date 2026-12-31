import { z } from "zod";

export const enrollmentSchema = z.object({
  studentId: z.string().trim().min(1, "Select a student."),
  subjectCode: z.string().trim().min(1, "Select a subject."),
  termId: z.string().trim().min(1, "Select a term."),
});

export type EnrollmentInput = z.infer<typeof enrollmentSchema>;

export const termSchema = z.object({
  schoolYear: z.string().trim().regex(/^\d{4}-\d{4}$/, "Enter the school year as YYYY-YYYY."),
  semester: z.enum(["FIRST_SEM", "SECOND_SEM", "SUMMER"]),
});

export type TermInput = z.infer<typeof termSchema>;
