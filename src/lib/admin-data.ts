import { BookOpen, ClipboardList, FileBarChart2, Settings, Users } from "lucide-react";
import type { GradeComponent, Student } from "./types";

export const adminNav = [
  { label: "Students", icon: Users, path: "/admin" },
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
  { name: "Activities", type: "Coursework", max: "100", weight: "30%" },
  { name: "Quizzes", type: "Assessment", max: "100", weight: "30%" },
  { name: "Term Exams", type: "Examination", max: "100", weight: "40%" },
];
