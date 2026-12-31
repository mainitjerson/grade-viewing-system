"use client";

import { useEffect, useState } from "react";
import { termSchema } from "@/lib/enrollments";
import styles from "./TermForm.module.css";

type Term = {
  id: string;
  school_year: string;
  semester: "FIRST_SEM" | "SECOND_SEM" | "SUMMER";
};

type TermFormState = {
  schoolYear: string;
  semester: Term["semester"];
};

const semesterNames: Record<Term["semester"], string> = {
  FIRST_SEM: "1st Sem",
  SECOND_SEM: "2nd Sem",
  SUMMER: "Summer",
};

function isSemester(value: string): value is Term["semester"] {
  return value === "FIRST_SEM" || value === "SECOND_SEM" || value === "SUMMER";
}

function termName(term: Pick<Term, "school_year" | "semester">) {
  return `${term.school_year} — ${semesterNames[term.semester]}`;
}

export default function AdminTermsPage() {
  const [terms, setTerms] = useState<Term[]>([]);
  const [form, setForm] = useState<TermFormState>({
    schoolYear: "2026-2027",
    semester: "SECOND_SEM",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadTerms() {
      try {
        const response = await fetch("/api/admin/terms", { signal: controller.signal });
        const result = await response.json() as { error?: string; terms?: Term[] };
        if (!response.ok || !Array.isArray(result.terms)) {
          throw new Error(result.error || "Could not load terms.");
        }
        setTerms(result.terms);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : "Could not load terms.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadTerms();
    return () => controller.abort();
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    const validation = termSchema.safeParse(form);
    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? "Enter a valid school year and semester.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      const result = await response.json() as { error?: string; term?: Term };
      if (!response.ok || !result.term) {
        throw new Error(result.error || "Could not create term.");
      }
      const addedTerm = result.term;
      setTerms((current) => [addedTerm, ...current].sort((first, second) =>
        second.school_year.localeCompare(first.school_year) ||
        first.semester.localeCompare(second.semester)
      ));
      setSuccessMessage(`${termName(addedTerm)} added successfully.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not create term.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span /> ADMIN DASHBOARD
          </div>
          <h1>Terms</h1>
          <p>Manage school years and semesters available for enrollment.</p>
        </div>
      </div>

      <section className="admin-table-card">
        <div className="admin-table-title">
          <div>
            <h2>Add term</h2>
            <p>Create a term to make it available in student enrollment.</p>
          </div>
        </div>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.fields}>
            <label className={styles.field}>
              School year
              <input
                value={form.schoolYear}
                onChange={(event) => setForm((current) => ({ ...current, schoolYear: event.target.value }))}
                placeholder="2026-2027"
                maxLength={9}
                required
              />
            </label>
            <label className={styles.field}>
              Semester
              <select
                value={form.semester}
                onChange={(event) => {
                  const semester = event.target.value;
                  if (isSemester(semester)) {
                    setForm((current) => ({ ...current, semester }));
                  }
                }}
                required
              >
                <option value="FIRST_SEM">1st Sem</option>
                <option value="SECOND_SEM">2nd Sem</option>
                <option value="SUMMER">Summer</option>
              </select>
            </label>
          </div>
          {error && <p className={`form-help ${styles.message}`} role="alert">{error}</p>}
          {successMessage && <p className={`form-help ${styles.message} ${styles.success}`} role="status">{successMessage}</p>}
          <button className={`primary-button ${styles.submit}`} type="submit" disabled={saving} aria-busy={saving}>
            {saving ? "Adding term..." : "Add Term"}
          </button>
        </form>
      </section>

      <section className={`admin-table-card ${styles.termsList}`}>
        <div className="admin-table-title">
          <div>
            <h2>Available terms</h2>
            <p>Terms that can be used when enrolling students.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SCHOOL YEAR</th>
                <th>SEMESTER</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={2}>Loading terms...</td></tr>
              ) : terms.length === 0 ? (
                <tr><td colSpan={2}>{error ? "Could not load terms." : "No terms have been added yet."}</td></tr>
              ) : terms.map((term) => (
                <tr key={term.id}>
                  <td className="table-id">{term.school_year}</td>
                  <td>{semesterNames[term.semester]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
