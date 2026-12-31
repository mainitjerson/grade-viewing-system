"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import styles from "./EnrollStudentForm.module.css";
import { createEnrollmentAction } from "./actions";
import { enrollmentSchema } from "@/lib/enrollments";

type StudentOption = {
  id: string;
  student_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
};

type SubjectOption = {
  subject_code: string;
  subject_title: string;
};

type TermOption = {
  id: string;
  school_year: string;
  semester: string;
};

type StudentEnrollment = {
  id: string;
  student_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  subject_code: string;
  subject_title: string;
  term_id: string;
  school_year: string;
  semester: string;
};

type EnrollmentTab = "new" | "current";

function studentName(student: Pick<StudentOption, "first_name" | "middle_name" | "last_name">) {
  return [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(" ");
}

function termName(term: Pick<TermOption, "school_year" | "semester">) {
  const semesterNames: Record<string, string> = {
    FIRST_SEM: "1st Sem",
    SECOND_SEM: "2nd Sem",
    SUMMER: "Summer",
  };
  return `${term.school_year} — ${semesterNames[term.semester] ?? term.semester}`;
}

export default function EnrollStudentPage() {
  const [activeTab, setActiveTab] = useState<EnrollmentTab>("new");
  const [query, setQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<StudentOption | null>(null);
  const [studentResults, setStudentResults] = useState<StudentOption[]>([]);
  const [searchingStudents, setSearchingStudents] = useState(false);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [terms, setTerms] = useState<TermOption[]>([]);
  const [subjectCode, setSubjectCode] = useState("");
  const [termId, setTermId] = useState("");
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [allEnrollments, setAllEnrollments] = useState<StudentEnrollment[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [loadingAllEnrollments, setLoadingAllEnrollments] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [formError, setFormError] = useState("");
  const [allEnrollmentsError, setAllEnrollmentsError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [enrollmentSearch, setEnrollmentSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [termFilter, setTermFilter] = useState("");
  const [refreshEnrollments, setRefreshEnrollments] = useState(0);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const controller = new AbortController();

    async function loadOptions() {
      try {
        const response = await fetch("/api/admin/enrollments/options", { signal: controller.signal });
        const result = await response.json() as {
          error?: string;
          subjects?: SubjectOption[];
          terms?: TermOption[];
        };
        if (!response.ok || !Array.isArray(result.subjects) || !Array.isArray(result.terms)) {
          throw new Error(result.error || "Could not load subjects and terms.");
        }
        setSubjects(result.subjects);
        setTerms(result.terms);
      } catch (error) {
        if (!controller.signal.aborted) {
          setOptionsError(error instanceof Error ? error.message : "Could not load subjects and terms.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingOptions(false);
      }
    }

    void loadOptions();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAllEnrollments() {
      try {
        const response = await fetch("/api/admin/enrollments", { signal: controller.signal });
        const result = await response.json() as { error?: string; enrollments?: StudentEnrollment[] };
        if (!response.ok || !Array.isArray(result.enrollments)) {
          throw new Error(result.error || "Could not load enrollments.");
        }
        setAllEnrollments(result.enrollments);
        setAllEnrollmentsError("");
      } catch (error) {
        if (!controller.signal.aborted) {
          setAllEnrollmentsError(error instanceof Error ? error.message : "Could not load enrollments.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingAllEnrollments(false);
      }
    }

    void loadAllEnrollments();
    return () => controller.abort();
  }, [refreshEnrollments]);

  const normalizedQuery = query.trim();
  useEffect(() => {
    if (selectedStudent || normalizedQuery.length < 2) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearchingStudents(true);
      try {
        const response = await fetch(
          `/api/admin/students?q=${encodeURIComponent(normalizedQuery)}`,
          { signal: controller.signal },
        );
        const result = await response.json() as { error?: string; students?: StudentOption[] };
        if (!response.ok || !Array.isArray(result.students)) {
          throw new Error(result.error || "Could not search students.");
        }
        setStudentResults(result.students);
      } catch (error) {
        if (!controller.signal.aborted) {
          setFormError(error instanceof Error ? error.message : "Could not search students.");
        }
      } finally {
        if (!controller.signal.aborted) setSearchingStudents(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [normalizedQuery, selectedStudent]);

  useEffect(() => {
    if (!selectedStudent) return;

    const studentId = selectedStudent.id;
    const controller = new AbortController();
    async function loadEnrollments() {
      setLoadingEnrollments(true);
      try {
        const response = await fetch(
          `/api/admin/enrollments?studentId=${encodeURIComponent(studentId)}`,
          { signal: controller.signal },
        );
        const result = await response.json() as { error?: string; enrollments?: StudentEnrollment[] };
        if (!response.ok || !Array.isArray(result.enrollments)) {
          throw new Error(result.error || "Could not load this student's enrollments.");
        }
        setEnrollments(result.enrollments);
      } catch (error) {
        if (!controller.signal.aborted) {
          setFormError(error instanceof Error ? error.message : "Could not load this student's enrollments.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingEnrollments(false);
      }
    }

    void loadEnrollments();
    return () => controller.abort();
  }, [selectedStudent, refreshEnrollments]);

  const selectedStudentLabel = useMemo(
    () => selectedStudent
      ? `${selectedStudent.student_id} — ${studentName(selectedStudent)}`
      : query,
    [query, selectedStudent],
  );

  const filteredEnrollments = useMemo(() => {
    const searchTerm = enrollmentSearch.trim().toLowerCase();
    return allEnrollments.filter((enrollment) => {
      const matchesSubject = !subjectFilter || enrollment.subject_code === subjectFilter;
      const matchesTerm = !termFilter || enrollment.term_id === termFilter;
      const matchesSearch = !searchTerm || [
        enrollment.student_id,
        studentName(enrollment),
        enrollment.subject_code,
        enrollment.subject_title,
        termName(enrollment),
      ].some((value) => value.toLowerCase().includes(searchTerm));
      return matchesSubject && matchesTerm && matchesSearch;
    });
  }, [allEnrollments, enrollmentSearch, subjectFilter, termFilter]);

  const selectStudent = (student: StudentOption) => {
    setSelectedStudent(student);
    setQuery(`${student.student_id} — ${studentName(student)}`);
    setStudentResults([]);
    setEnrollments([]);
    setFormError("");
    setSuccessMessage("");
  };

  const handleStudentSearch = (value: string) => {
    setQuery(value);
    setSelectedStudent(null);
    setStudentResults([]);
    setSearchingStudents(false);
    setEnrollments([]);
    setLoadingEnrollments(false);
    setFormError("");
    setSuccessMessage("");
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const validation = enrollmentSchema.safeParse({
      studentId: selectedStudent?.id ?? "",
      subjectCode,
      termId,
    });
    if (!validation.success) {
      setFormError(validation.error.issues[0]?.message ?? "Select a student, subject, and term.");
      return;
    }

    startTransition(async () => {
      const result = await createEnrollmentAction(validation.data);
      if (!result.success) {
        setFormError(result.message);
        return;
      }
      setSuccessMessage("Student enrolled successfully.");
      setSubjectCode("");
      setTermId("");
      setRefreshEnrollments((current) => current + 1);
    });
  };

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span /> ADMIN DASHBOARD
          </div>
          <h1>Enroll Student</h1>
          <p>Enroll an existing student in a subject for a selected term.</p>
        </div>
      </div>

      <div className={styles.tabs} role="group" aria-label="Enrollment sections">
        <button
          type="button"
          className={`${styles.tab} ${activeTab === "new" ? styles.activeTab : ""}`}
          aria-pressed={activeTab === "new"}
          onClick={() => setActiveTab("new")}
        >
          New Enrollment
        </button>
        <button
          type="button"
          className={`${styles.tab} ${activeTab === "current" ? styles.activeTab : ""}`}
          aria-pressed={activeTab === "current"}
          onClick={() => setActiveTab("current")}
        >
          Current Enrollments
        </button>
      </div>

      {activeTab === "new" && (
        <section className={`admin-table-card ${styles.enrollmentCard}`}>
        <div className="admin-table-title">
          <div>
            <h2>New enrollment</h2>
            <p>Select an existing student, subject, and term.</p>
          </div>
        </div>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.fields}>
            <label className={styles.field}>
              Student
              <div className={styles.combobox}>
                <input
                  type="search"
                  role="combobox"
                  aria-label="Search existing student by Student ID or name"
                  aria-expanded={studentResults.length > 0}
                  aria-controls="student-search-results"
                  aria-autocomplete="list"
                  autoComplete="off"
                  placeholder="Search by Student ID or name"
                  value={selectedStudentLabel}
                  onFocus={(event) => {
                    if (selectedStudent) event.currentTarget.select();
                  }}
                  onChange={(event) => handleStudentSearch(event.target.value)}
                />
                {studentResults.length > 0 && (
                  <div className={styles.options} id="student-search-results" role="listbox">
                    {studentResults.map((student) => (
                      <button
                        key={student.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        className={styles.option}
                        onClick={() => selectStudent(student)}
                      >
                        <strong>{student.student_id} — {studentName(student)}</strong>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {normalizedQuery.length > 0 && normalizedQuery.length < 2 && !selectedStudent && (
                <span className={styles.searchHint}>Type at least 2 characters to search.</span>
              )}
              {searchingStudents && <span className={styles.searchHint}>Searching students...</span>}
              {!searchingStudents && normalizedQuery.length >= 2 && !selectedStudent && studentResults.length === 0 && (
                <span className={styles.searchHint}>No matching students found.</span>
              )}
            </label>

            <label className={styles.field}>
              Subject
              <select
                value={subjectCode}
                onChange={(event) => setSubjectCode(event.target.value)}
                required
                disabled={loadingOptions || subjects.length === 0}
              >
                <option value="">Select a subject</option>
                {subjects.map((subject) => (
                  <option key={subject.subject_code} value={subject.subject_code}>
                    {subject.subject_code} — {subject.subject_title}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              Term
              <select
                value={termId}
                onChange={(event) => setTermId(event.target.value)}
                required
                disabled={loadingOptions || terms.length === 0}
              >
                <option value="">Select a term</option>
                {terms.map((term) => (
                  <option key={term.id} value={term.id}>{termName(term)}</option>
                ))}
              </select>
            </label>
          </div>

          {!loadingOptions && !optionsError && terms.length === 0 && (
            <p className={`form-help ${styles.message}`} role="status">
              No terms are available yet. <Link href="/admin/terms">Set up a term</Link> before enrolling students.
            </p>
          )}
          {optionsError && <p className={`form-help ${styles.message}`} role="alert">{optionsError}</p>}
          {formError && <p className={`form-help ${styles.message}`} role="alert">{formError}</p>}
          {successMessage && <p className={`form-help ${styles.message} ${styles.success}`} role="status">{successMessage}</p>}
          <button
            className={`primary-button ${styles.submit}`}
            type="submit"
            disabled={isPending || loadingOptions || Boolean(optionsError)}
            aria-busy={isPending}
          >
            {isPending ? "Enrolling..." : "Enroll Student"}
          </button>
        </form>

        {selectedStudent && (
          <>
            <div className={`admin-table-title ${styles.tableHeading}`}>
              <div>
                <h2>Selected student&apos;s enrollments</h2>
                <p>{studentName(selectedStudent)} ({selectedStudent.student_id})</p>
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>SUBJECT CODE</th>
                    <th>SUBJECT TITLE</th>
                    <th>TERM</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingEnrollments ? (
                    <tr><td colSpan={3}>Loading enrollments...</td></tr>
                  ) : enrollments.length === 0 ? (
                    <tr><td colSpan={3}>No enrollments found for this student.</td></tr>
                  ) : enrollments.map((enrollment) => (
                    <tr key={enrollment.id}>
                      <td className="table-id">{enrollment.subject_code}</td>
                      <td><strong>{enrollment.subject_title}</strong></td>
                      <td>{termName(enrollment)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        </section>
      )}

      {activeTab === "current" && (
        <section className={`admin-table-card ${styles.enrollmentList}`}>
        <div className={`admin-table-title ${styles.listTitle}`}>
          <div>
            <h2>Current enrollments</h2>
            <p>Search and filter enrollments across all students.</p>
          </div>
          <div className={styles.filters}>
            <label className="search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                aria-label="Search enrollments by student, subject, or term"
                placeholder="Search enrollments..."
                value={enrollmentSearch}
                onChange={(event) => setEnrollmentSearch(event.target.value)}
              />
            </label>
            <select
              className={styles.filterSelect}
              aria-label="Filter enrollments by subject"
              value={subjectFilter}
              onChange={(event) => setSubjectFilter(event.target.value)}
            >
              <option value="">All subjects</option>
              {subjects.map((subject) => (
                <option key={subject.subject_code} value={subject.subject_code}>
                  {subject.subject_code}
                </option>
              ))}
            </select>
            <select
              className={styles.filterSelect}
              aria-label="Filter enrollments by term"
              value={termFilter}
              onChange={(event) => setTermFilter(event.target.value)}
            >
              <option value="">All terms</option>
              {terms.map((term) => (
                <option key={term.id} value={term.id}>{termName(term)}</option>
              ))}
            </select>
          </div>
        </div>
        {allEnrollmentsError && <p className={`form-help ${styles.message}`} role="alert">{allEnrollmentsError}</p>}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>STUDENT ID</th>
                <th>STUDENT NAME</th>
                <th>SUBJECT CODE</th>
                <th>SUBJECT TITLE</th>
                <th>TERM</th>
              </tr>
            </thead>
            <tbody>
              {loadingAllEnrollments ? (
                <tr><td colSpan={5}>Loading enrollments...</td></tr>
              ) : filteredEnrollments.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    {allEnrollmentsError
                      ? "Could not load enrollments."
                      : allEnrollments.length === 0
                        ? "No student enrollments yet."
                        : "No enrollments match these search and filter options."}
                  </td>
                </tr>
              ) : filteredEnrollments.map((enrollment) => (
                <tr key={enrollment.id}>
                  <td className="table-id">{enrollment.student_id}</td>
                  <td><strong>{studentName(enrollment)}</strong></td>
                  <td className="table-id">{enrollment.subject_code}</td>
                  <td>{enrollment.subject_title}</td>
                  <td>{termName(enrollment)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loadingAllEnrollments && !allEnrollmentsError && (
          <div className={styles.tableFooter}>
            Showing {filteredEnrollments.length} of {allEnrollments.length} enrollments
          </div>
        )}
        </section>
      )}
    </>
  );
}
