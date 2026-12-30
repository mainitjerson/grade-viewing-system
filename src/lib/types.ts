export type Grade = { name: string; detail: string; score: string; posted: boolean };

export type Category = { name: string; weight: string; average: string; items: Grade[] };

export type Subject = {
  code: string;
  instructor: string;
  schedule: string;
  grade: string;
  equivalent: string;
  categories: Category[];
};

export type Student = { id: string; name: string; email: string; status: string };

export type GradeComponent = { name: string; type: string; max: string; weight: string };
