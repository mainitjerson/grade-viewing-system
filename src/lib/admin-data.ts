import { BookOpen, CalendarDays, ClipboardList, FileBarChart2, Settings, UserPlus, Users } from "lucide-react";
import type { GradeComponent, Student } from "./types";

export const adminNav = [
  { label: "Students", icon: Users, path: "/admin" },
  { label: "Enroll Student", icon: UserPlus, path: "/admin/enrollments" },
  { label: "Terms", icon: CalendarDays, path: "/admin/terms" },
  { label: "Subjects", icon: BookOpen, path: "/admin/subjects" },
  { label: "Grade Components", icon: ClipboardList, path: "/admin/components" },
  { label: "Scores", icon: FileBarChart2, path: "/admin/scores" },
  { label: "Settings", icon: Settings, path: "/admin/settings" },
];

export const initialStudents: Student[] = [
  { id: "2024-00123", name: "Juan Dela Cruz", email: "juan.delacruz@bulsu.edu.ph", status: "Active" },
  { id: "2024-00124", name: "Maria Angela Reyes", email: "maria.reyes@bulsu.edu.ph", status: "Active" },
  { id: "2024-00125", name: "John Michael Santos", email: "john.santos@bulsu.edu.ph", status: "Active" },
  { id: "2024-00126", name: "Angelica Garcia", email: "angelica.garcia@bulsu.edu.ph", status: "Pending" },
  { id: "2024-00127", name: "Paolo Mendoza", email: "paolo.mendoza@bulsu.edu.ph", status: "Active" },
];

export const initialComponents: GradeComponent[] = [
  { id: "activities-exercise", name: "Activities/Exercise", type: "Activity", max: "100", weight: "20%" },
  { id: "project", name: "Project", type: "Project", max: "100", weight: "20%" },
  { id: "quizzes", name: "Quizzes", type: "Quiz", max: "100", weight: "20%" },
  { id: "term-exam", name: "Term Exam (Midterm + Final)", type: "Term Exam", max: "100", weight: "30%" },
  { id: "attendance-participation", name: "Attendance/Participation", type: "Attendance", max: "100", weight: "10%" },
];
