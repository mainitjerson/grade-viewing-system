"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  FileBarChart2,
  GraduationCap,
  LockKeyhole,
} from "lucide-react";
import { StudentLayout } from "@/components/StudentLayout";
import { Badge } from "@/components/Badge";

type PostedGradeComponent = {
  id: string;
  componentType: string;
  componentName: string;
  maxScore: number;
  rawScore: number;
  datePosted: string | null;
};

type StudentEnrollmentGrades = {
  enrollmentId: string;
  subjectCode: string;
  subjectTitle: string;
  schoolYear: string;
  semester: string;
  totalComponents: number;
  runningGrade: number | null;
  gradeEquivalent: string | null;
  postedComponents: PostedGradeComponent[];
};

const semesterNames: Record<string, string> = {
  FIRST_SEM: "1st Sem",
  SECOND_SEM: "2nd Sem",
  SUMMER: "Summer",
};

function termName(enrollment: StudentEnrollmentGrades) {
  return `${enrollment.schoolYear} — ${semesterNames[enrollment.semester] ?? enrollment.semester}`;
}

function componentCategory(component: PostedGradeComponent) {
  if (component.componentType === "ACTIVITY") return "Activities";
  if (component.componentType === "QUIZ") return "Quizzes";
  if (component.componentType === "PROJECT") return "Projects";
  if (component.componentType === "TERM_EXAM") return "Term Exams";
  if (/attendance|participation/i.test(component.componentName)) return "Attendance / Participation";
  return "Other";
}

export function StudentDashboard({ studentName }: { studentName: string }) {
  const [enrollments, setEnrollments] = useState<StudentEnrollmentGrades[]>([]);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadGrades() {
      try {
        const response = await fetch("/api/student/grades", {
          signal: controller.signal,
          cache: "no-store",
        });
        const result = await response.json() as {
          error?: string;
          enrollments?: StudentEnrollmentGrades[];
        };
        const availableEnrollments = result.enrollments;
        if (!response.ok || !Array.isArray(availableEnrollments)) {
          throw new Error(result.error || "Could not load your posted grades.");
        }
        setEnrollments(availableEnrollments);
        setSelectedEnrollmentId((current) =>
          availableEnrollments.some((enrollment) => enrollment.enrollmentId === current)
            ? current
            : availableEnrollments[0]?.enrollmentId ?? "",
        );
        setError("");
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : "Could not load your posted grades.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadGrades();
    const refreshTimer = window.setInterval(() => void loadGrades(), 30_000);
    return () => {
      controller.abort();
      window.clearInterval(refreshTimer);
    };
  }, []);

  const selectedEnrollment = enrollments.find(
    (enrollment) => enrollment.enrollmentId === selectedEnrollmentId,
  ) ?? null;
  const gradeGroups = useMemo(() => {
    if (!selectedEnrollment) return [];
    const groups = new Map<string, PostedGradeComponent[]>();
    for (const component of selectedEnrollment.postedComponents) {
      const name = componentCategory(component);
      const current = groups.get(name) ?? [];
      current.push(component);
      groups.set(name, current);
    }
    return Array.from(groups, ([name, components]) => ({ name, components }));
  }, [selectedEnrollment]);

  const postedCount = selectedEnrollment?.postedComponents.length ?? 0;
  const totalComponents = selectedEnrollment?.totalComponents ?? 0;
  const grade = selectedEnrollment?.runningGrade ?? null;
  const progress = grade === null ? 0 : Math.max(0, Math.min(100, grade));
  const currentTerm = selectedEnrollment ? termName(selectedEnrollment) : "No term selected";

  return (
    <StudentLayout studentName={studentName}>
      <main className="dashboard page-wrap">
        <div className="breadcrumb">
          Student Portal <span>/</span> <strong>My Dashboard</strong>
        </div>
        <div className="welcome-row">
          <div>
            <div className="eyebrow">
              <span /> STUDENT DASHBOARD
            </div>
            <h1>
              Good day, {studentName.split(" ")[0]} <span className="wave">✦</span>
            </h1>
            <p>Here&apos;s an overview of your posted scores.</p>
          </div>
          <div className="date-chip">
            <CalendarDays size={16} />
            <span>{currentTerm}</span>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="main-column">
            <section className="subject-card">
              <div className="subject-card-top">
                <div>
                  <span className="overline">ENROLLED SUBJECT</span>
                  <div className="subject-name-row">
                    <div className="subject-icon">
                      <BookOpen size={20} />
                    </div>
                    <div>
                      <h2>{selectedEnrollment?.subjectTitle ?? "Your subjects"}</h2>
                      <p>
                        {selectedEnrollment
                          ? `${selectedEnrollment.subjectCode} · ${currentTerm}`
                          : "Subjects you're enrolled in appear here"}
                      </p>
                    </div>
                  </div>
                </div>
                {enrollments.length > 0 && (
                  <label className="subject-select">
                    <span className="sr-only">Select subject and term</span>
                    <select
                      value={selectedEnrollmentId}
                      onChange={(event) => setSelectedEnrollmentId(event.target.value)}
                      aria-label="Select subject and term"
                    >
                      {enrollments.map((enrollment) => (
                        <option key={enrollment.enrollmentId} value={enrollment.enrollmentId}>
                          {enrollment.subjectCode} — {enrollment.subjectTitle} · {termName(enrollment)}
                        </option>
                      ))}
                    </select>
                    <span>Change subject</span>
                    <ChevronDown size={15} />
                  </label>
                )}
              </div>
              <div className="subject-meta">
                <span>
                  <CalendarDays size={15} /> {currentTerm}
                </span>
                <span>
                  <ClipboardList size={15} /> {postedCount} of {totalComponents} components posted
                </span>
              </div>
            </section>

            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span /> YOUR PERFORMANCE
                </div>
                <h2>Grade breakdown</h2>
                <p>Scores appear here after your instructor posts them.</p>
              </div>
              <span className="updated">
                <span /> Refreshes automatically
              </span>
            </div>

            <div className="grade-table">
              <div className="table-heading">
                <span>GRADE COMPONENT</span>
                <span>SCORE</span>
                <span>STATUS</span>
              </div>
              {loading ? (
                <div className="grade-row"><span>Loading your posted scores...</span></div>
              ) : error ? (
                <div className="grade-row" role="alert">{error}</div>
              ) : !selectedEnrollment ? (
                <div className="grade-row">You are not enrolled in any subjects yet.</div>
              ) : gradeGroups.length === 0 ? (
                <div className="grade-row">No scores have been posted for this subject yet.</div>
              ) : gradeGroups.map((group, index) => {
                const isExpanded = expandedCategories.has(group.name);
                const panelId = `grade-category-${index}`;
                return (
                  <div className="category" key={group.name}>
                    <button
                      type="button"
                      className="category-heading category-toggle"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={() => setExpandedCategories((current) => {
                        const next = new Set(current);
                        if (next.has(group.name)) next.delete(group.name);
                        else next.add(group.name);
                        return next;
                      })}
                    >
                      <span className={`category-icon icon-${index % 3}`}>
                        <ClipboardList size={16} />
                      </span>
                      <span className="category-heading-copy">
                        <strong>{group.name}</strong>
                        <small>{group.components.length} posted {group.components.length === 1 ? "score" : "scores"}</small>
                      </span>
                      <ChevronDown className="category-toggle-chevron" size={17} aria-hidden="true" />
                    </button>
                    <div id={panelId} hidden={!isExpanded}>
                      {group.components.map((component) => (
                        <div className="grade-row" key={component.id}>
                          <div className="grade-name">
                            <strong>{component.componentName}</strong>
                            <small>{component.datePosted ?? "Posted"}</small>
                          </div>
                          <span className="score">{component.rawScore} / {component.maxScore}</span>
                          <Badge posted />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="grade-note">
              <CircleHelp size={15} /> Only scores posted by your instructor are visible here.
            </p>
          </div>

          <aside className="side-column">
            <section className="summary-card">
              <div className="summary-top">
                <span className="overline">GRADE SUMMARY</span>
                <span className="summary-icon">
                  <FileBarChart2 size={18} />
                </span>
              </div>
              <p className="summary-label">Running grade from posted scores</p>
              <div className="big-grade">
                {grade === null ? "—" : grade.toFixed(2)}
                {grade !== null && <span>%</span>}
              </div>
              <div className="grade-progress">
                <span style={{ width: `${progress}%` }} />
              </div>
              <div className="summary-caption">
                <span>Based on posted scores</span>
                <strong>
                  <CheckCircle2 size={14} /> Current
                </strong>
              </div>
              <div className="summary-divider" />
              <div className="summary-line">
                <span>Components posted</span>
                <strong>{postedCount} <span>/ {totalComponents}</span></strong>
              </div>
              <div className="summary-line">
                <span>Grade equivalent</span>
                <strong>{selectedEnrollment?.gradeEquivalent ?? "—"}</strong>
              </div>
              <div className="summary-foot">
                <span className="gold-spark">✦</span> New scores appear when posted.
              </div>
            </section>

            <section className="info-card">
              <div className="info-icon">
                <GraduationCap size={19} />
              </div>
              <h3>A little reminder</h3>
              <p>Your grades update when your instructor posts scores. This page checks for updates automatically.</p>
              <div className="info-divider" />
              <span>Questions about a grade?</span>
              <p className="info-last">Please reach out to your subject instructor directly.</p>
            </section>

            <Link href="/settings" className="settings-link">
              <span className="settings-icon">
                <LockKeyhole size={17} />
              </span>
              <span>
                <strong>Account settings</strong>
                <small>Manage your password</small>
              </span>
              <ArrowRight size={16} />
            </Link>
          </aside>
        </div>
      </main>
    </StudentLayout>
  );
}
