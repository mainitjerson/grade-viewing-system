import type { Subject } from "./types";

export const subjects: Record<string, Subject> = {
  "Mathematics in the Modern World": {
    code: "GE 101",
    instructor: "Prof. Maria Santos",
    schedule: "Mon & Wed · 9:00 AM – 10:30 AM",
    grade: "92.4",
    equivalent: "1.50",
    categories: [
      {
        name: "Activities",
        weight: "30% of final grade",
        average: "94.2%",
        items: [
          { name: "Activity 1: Patterns in Nature", detail: "Aug 19, 2024", score: "18 / 20", posted: true },
          { name: "Activity 2: Problem Solving", detail: "Aug 26, 2024", score: "24 / 25", posted: true },
          { name: "Activity 3: Mathematics in Art", detail: "Sep 02, 2024", score: "28 / 30", posted: true },
        ],
      },
      {
        name: "Quizzes",
        weight: "30% of final grade",
        average: "91.7%",
        items: [
          { name: "Quiz 1: Introduction to Mathematics", detail: "Aug 22, 2024", score: "19 / 20", posted: true },
          { name: "Quiz 2: Mathematical Language", detail: "Sep 05, 2024", score: "17 / 20", posted: true },
          { name: "Quiz 3: Problem Solving", detail: "Sep 19, 2024", score: "— / 20", posted: false },
        ],
      },
      {
        name: "Term Exams",
        weight: "40% of final grade",
        average: "91.0%",
        items: [
          { name: "Preliminary Examination", detail: "Sep 12, 2024", score: "91 / 100", posted: true },
          { name: "Midterm Examination", detail: "Upcoming", score: "— / 100", posted: false },
        ],
      },
    ],
  },
  "Understanding the Self": {
    code: "GE 102",
    instructor: "Prof. Anna Reyes",
    schedule: "Tue & Thu · 10:30 AM – 12:00 PM",
    grade: "94.0",
    equivalent: "1.25",
    categories: [
      {
        name: "Activities",
        weight: "30% of final grade",
        average: "95.0%",
        items: [
          { name: "Activity 1: Self and Identity", detail: "Aug 20, 2024", score: "19 / 20", posted: true },
          { name: "Reflection Paper", detail: "Sep 03, 2024", score: "— / 25", posted: false },
        ],
      },
      {
        name: "Quizzes",
        weight: "30% of final grade",
        average: "92.0%",
        items: [
          { name: "Quiz 1: Perspectives of the Self", detail: "Aug 29, 2024", score: "23 / 25", posted: true },
        ],
      },
      {
        name: "Term Exams",
        weight: "40% of final grade",
        average: "94.0%",
        items: [
          { name: "Preliminary Examination", detail: "Sep 12, 2024", score: "94 / 100", posted: true },
        ],
      },
    ],
  },
  "The Contemporary World": {
    code: "GE 103",
    instructor: "Prof. Jose Cruz",
    schedule: "Fri · 8:00 AM – 11:00 AM",
    grade: "89.5",
    equivalent: "1.75",
    categories: [
      {
        name: "Activities",
        weight: "30% of final grade",
        average: "90.0%",
        items: [
          { name: "Activity 1: Globalization", detail: "Aug 23, 2024", score: "18 / 20", posted: true },
        ],
      },
      {
        name: "Quizzes",
        weight: "30% of final grade",
        average: "88.0%",
        items: [
          { name: "Quiz 1: Global Interconnections", detail: "Sep 06, 2024", score: "22 / 25", posted: true },
        ],
      },
      {
        name: "Term Exams",
        weight: "40% of final grade",
        average: "90.0%",
        items: [
          { name: "Preliminary Examination", detail: "Sep 13, 2024", score: "90 / 100", posted: true },
        ],
      },
    ],
  },
};
