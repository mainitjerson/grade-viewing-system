"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { Plus, MoreHorizontal, X } from "lucide-react";
import type { GradeBreakdown } from "@/lib/grade-computation";
import {
  addComponent,
  removeOrArchiveComponent,
  toggleAllScores,
  toggleComponentScores,
  updateComponent,
  upsertScore,
} from "./actions";
import styles from "./ScoresGrid.module.css";

type SubjectOption = {
  subject_code: string;
  subject_title: string;
};

type TermOption = {
  id: string;
  school_year: string;
  semester: string;
};

type ScoreComponent = {
  id: string;
  componentType: string;
  componentName: string;
  maxScore: number;
  scoreCount: number;
  postedCount: number;
  allPosted: boolean;
};

type StudentScore = {
  rawScore: number;
  status: "DRAFT" | "POSTED";
};

type ScoreStudent = {
  enrollmentId: string;
  studentId: string;
  name: string;
  postedCount: number;
  runningAverage: number | null;
  gradeEquivalent: string | null;
  gradeBreakdown: GradeBreakdown;
  scores: Record<string, StudentScore>;
};

type ScoreSheet = {
  components: ScoreComponent[];
  weights: GradeBreakdown["weights"];
  students: ScoreStudent[];
  scoreCount: number;
  postedScoreCount: number;
  allScoresPosted: boolean;
};

type AddComponentForm = {
  componentType: "ACTIVITY" | "QUIZ" | "TERM_EXAM" | "PROJECT" | "OTHER";
  componentName: string;
  maxScore: string;
};

type ScoreConfirmation =
  | {
    type: "post-all" | "unpost-all";
    subjectCode: string;
    termId: string;
    title: string;
    message: string;
    confirmLabel: string;
  }
  | {
    type: "post-component" | "unpost-component";
    componentId: string;
    title: string;
    message: string;
    confirmLabel: string;
  }
  | {
    type: "remove-component";
    componentId: string;
    title: string;
    message: string;
    confirmLabel: string;
  };

const componentTypes: AddComponentForm["componentType"][] = [
  "ACTIVITY",
  "QUIZ",
  "TERM_EXAM",
  "PROJECT",
  "OTHER",
];

const BULK_POSTING_COMPONENT_THRESHOLD = 5;

type ScoreGroup = {
  key: "activityProject" | "quiz" | "attendance" | "termExam" | "other";
  label: string;
  components: ScoreComponent[];
};

function getScoreGroups(components: ScoreComponent[]): ScoreGroup[] {
  const groups: ScoreGroup[] = [
    { key: "activityProject", label: "Activities / Projects", components: [] },
    { key: "quiz", label: "Quizzes", components: [] },
    { key: "attendance", label: "Attendance", components: [] },
    { key: "termExam", label: "Term Exams", components: [] },
    { key: "other", label: "Other", components: [] },
  ];

  for (const component of components) {
    const key = component.componentType === "QUIZ"
      ? "quiz"
      : component.componentType === "TERM_EXAM"
        ? "termExam"
        : /attendance|participation/i.test(component.componentName)
          ? "attendance"
          : component.componentType === "ACTIVITY" || component.componentType === "PROJECT"
            ? "activityProject"
            : "other";
    groups.find((group) => group.key === key)?.components.push(component);
  }

  return groups;
}

function displayWeight(weight: number) {
  return `${Number.isInteger(weight) ? weight : Number(weight.toFixed(2))}%`;
}

function isComponentType(value: string): value is AddComponentForm["componentType"] {
  return value === "ACTIVITY"
    || value === "QUIZ"
    || value === "TERM_EXAM"
    || value === "PROJECT"
    || value === "OTHER";
}

const semesterNames: Record<string, string> = {
  FIRST_SEM: "1st Sem",
  SECOND_SEM: "2nd Sem",
  SUMMER: "Summer",
};

function termName(term: TermOption) {
  return `${term.school_year} — ${semesterNames[term.semester] ?? term.semester}`;
}

export default function ScoresGrid() {
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [terms, setTerms] = useState<TermOption[]>([]);
  const [subjectCode, setSubjectCode] = useState("");
  const [termId, setTermId] = useState("");
  const [sheet, setSheet] = useState<ScoreSheet | null>(null);
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});
  const [cellErrors, setCellErrors] = useState<Record<string, string>>({});
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [optionsError, setOptionsError] = useState("");
  const [sheetError, setSheetError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [savingCell, setSavingCell] = useState<string | null>(null);
  const [busyComponent, setBusyComponent] = useState<string | null>(null);
  const [updatingAllScores, setUpdatingAllScores] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState<ScoreConfirmation | null>(null);
  const [confirmationError, setConfirmationError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [addingComponent, setAddingComponent] = useState(false);
  const [editingComponentId, setEditingComponentId] = useState<string | null>(null);
  const [addForm, setAddForm] = useState<AddComponentForm>({
    componentType: "ACTIVITY",
    componentName: "",
    maxScore: "100",
  });
  const [addError, setAddError] = useState("");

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
        const availableSubjects = result.subjects;
        const availableTerms = result.terms;
        if (!response.ok || !Array.isArray(availableSubjects) || !Array.isArray(availableTerms)) {
          throw new Error(result.error || "Could not load subjects and terms.");
        }
        setSubjects(availableSubjects);
        setTerms(availableTerms);
        if (availableSubjects.length > 0) {
          setSubjectCode((current) => current || availableSubjects[0]?.subject_code || "");
        }
        if (availableTerms.length > 0) {
          setTermId((current) => current || availableTerms[0]?.id || "");
        }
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
    if (!subjectCode || !termId) {
      return;
    }

    const controller = new AbortController();
    async function loadSheet() {
      setLoadingSheet(true);
      setSheetError("");
      try {
        const query = new URLSearchParams({ subjectCode, termId });
        const response = await fetch(`/api/admin/scores?${query}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const result = await response.json() as ScoreSheet & { error?: string };
        if (!response.ok || !Array.isArray(result.components) || !Array.isArray(result.students)) {
          throw new Error(result.error || "Could not load this score sheet.");
        }
        setSheet(result);
        setEditedValues({});
        setCellErrors({});
      } catch (error) {
        if (!controller.signal.aborted) {
          setSheetError(error instanceof Error ? error.message : "Could not load this score sheet.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingSheet(false);
      }
    }

    void loadSheet();
    return () => controller.abort();
  }, [subjectCode, termId, refreshKey]);

  const cellKey = (enrollmentId: string, componentId: string) => `${enrollmentId}:${componentId}`;

  async function saveScore(student: ScoreStudent, component: ScoreComponent) {
    const key = cellKey(student.enrollmentId, component.id);
    if (!Object.prototype.hasOwnProperty.call(editedValues, key)) return;
    const value = editedValues[key] ?? student.scores[component.id]?.rawScore.toString() ?? "";
    if (value.trim() === "") {
      setCellErrors((current) => ({ ...current, [key]: "Enter a score." }));
      return;
    }

    const validation = z.number()
      .finite("Enter a valid score.")
      .min(0, "Score cannot be negative.")
      .max(component.maxScore, `Score cannot exceed ${component.maxScore}.`)
      .safeParse(Number(value));
    if (!validation.success) {
      setCellErrors((current) => ({ ...current, [key]: validation.error.issues[0]?.message ?? "Enter a valid score." }));
      return;
    }

    setSavingCell(key);
    try {
      const result = await upsertScore({
        enrollmentId: student.enrollmentId,
        componentId: component.id,
        rawScore: validation.data,
      });
      if (!result.success) {
        setCellErrors((current) => ({ ...current, [key]: result.message }));
        return;
      }

      setCellErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setCellErrors((current) => ({
        ...current,
        [key]: error instanceof Error ? error.message : "Could not save this score. Please try again.",
      }));
    } finally {
      setSavingCell(null);
    }
  }

  function requestScorePosting() {
    if (!sheet || sheet.scoreCount === 0 || !subjectCode || !termId) return;
    const posting = !sheet.allScoresPosted;
    const subjectName = selectedSubject?.subject_title ?? subjectCode;
    const termLabel = selectedTerm ? termName(selectedTerm) : "";
    setConfirmationError("");
    setPendingConfirmation({
      type: posting ? "post-all" : "unpost-all",
      subjectCode,
      termId,
      title: posting ? "Post all scores?" : "Unpost all scores?",
      message: `${posting ? "Post" : "Unpost"} all ${sheet.scoreCount} scores for ${subjectName} ${termLabel}?`,
      confirmLabel: posting ? "Post All Scores" : "Unpost All Scores",
    });
  }

  function requestComponentPosting(component: ScoreComponent) {
    if (component.scoreCount === 0) return;
    const posting = !component.allPosted;
    setConfirmationError("");
    setPendingConfirmation({
      type: posting ? "post-component" : "unpost-component",
      componentId: component.id,
      title: posting ? "Post component scores?" : "Unpost component scores?",
      message: `${posting ? "Post" : "Unpost"} all ${component.scoreCount} scores for "${component.componentName}"?`,
      confirmLabel: posting ? "Post Scores" : "Unpost Scores",
    });
  }

  function editComponent(component: ScoreComponent) {
    setEditingComponentId(component.id);
    setAddForm({
      componentType: isComponentType(component.componentType) ? component.componentType : "OTHER",
      componentName: component.componentName,
      maxScore: String(component.maxScore),
    });
    setAddError("");
    setAddingComponent(true);
  }

  async function removeComponent(component: ScoreComponent) {
    setBusyComponent(component.id);
    try {
      const preview = await removeOrArchiveComponent({ componentId: component.id });
      if (!preview.success) {
        setSheetError(preview.message);
        return;
      }

      setConfirmationError("");
      setPendingConfirmation({
        type: "remove-component",
        componentId: component.id,
        title: preview.scoreCount === 0 ? "Delete component?" : "Archive component?",
        message: preview.scoreCount === 0
          ? `Delete "${component.componentName}"? This cannot be undone.`
          : `This component has ${preview.scoreCount} scores, ${preview.postedCount} already posted to students. It will be archived instead; existing scores will be kept and the column hidden.`,
        confirmLabel: preview.scoreCount === 0 ? "Delete Component" : "Archive Component",
      });
    } catch (error) {
      setSheetError(error instanceof Error ? error.message : "Could not remove this component.");
    } finally {
      setBusyComponent(null);
    }
  }

  async function confirmPendingAction() {
    if (!pendingConfirmation) return;
    setConfirming(true);
    setConfirmationError("");
    switch (pendingConfirmation.type) {
      case "post-all":
      case "unpost-all":
        setUpdatingAllScores(true);
        break;
      case "post-component":
      case "unpost-component":
      case "remove-component":
        setBusyComponent(pendingConfirmation.componentId);
        break;
    }
    try {
      let result:
        | Awaited<ReturnType<typeof toggleAllScores>>
        | Awaited<ReturnType<typeof toggleComponentScores>>
        | Awaited<ReturnType<typeof removeOrArchiveComponent>>;
      switch (pendingConfirmation.type) {
        case "post-all":
        case "unpost-all":
          result = await toggleAllScores({
            subjectCode: pendingConfirmation.subjectCode,
            termId: pendingConfirmation.termId,
          });
          break;
        case "post-component":
        case "unpost-component":
          result = await toggleComponentScores(pendingConfirmation.componentId);
          break;
        case "remove-component":
          result = await removeOrArchiveComponent({
            componentId: pendingConfirmation.componentId,
            confirmed: true,
          });
          break;
      }
      if (!result.success) {
        setConfirmationError(result.message);
        return;
      }

      setPendingConfirmation(null);
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setConfirmationError(error instanceof Error ? error.message : "The requested action could not be completed.");
    } finally {
      setConfirming(false);
      setUpdatingAllScores(false);
      setBusyComponent(null);
    }
  }

  async function submitComponent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAddError("");
    try {
      const result = editingComponentId
        ? await updateComponent({
          componentId: editingComponentId,
          componentType: addForm.componentType,
          componentName: addForm.componentName,
          maxScore: Number(addForm.maxScore),
        })
        : await addComponent({
          subjectCode,
          termId,
          componentType: addForm.componentType,
          componentName: addForm.componentName,
          maxScore: Number(addForm.maxScore),
        });
      if (!result.success) {
        setAddError(result.message);
        return;
      }

      setAddingComponent(false);
      setEditingComponentId(null);
      setAddForm({
        componentType: "ACTIVITY",
        componentName: "",
        maxScore: "100",
      });
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setAddError(error instanceof Error ? error.message : "Could not add this component.");
    }
  }

  const selectedSubject = subjects.find((subject) => subject.subject_code === subjectCode);
  const selectedTerm = terms.find((term) => term.id === termId);
  const scoreGroups = getScoreGroups(sheet?.components ?? []);
  const visibleScoreGroups = scoreGroups.filter((group) => group.key !== "other" || group.components.length > 0);
  const scoreSheetColSpan = (sheet?.components.length ?? 0) + 8;

  function renderComponentHeader(component: ScoreComponent) {
    return (
      <th key={component.id} className={styles.componentHeader}>
        <div className={styles.componentTitle}>
          <span className={styles.componentName} title={component.componentName}>
            {component.componentName}
          </span>
          <details className={styles.menu}>
            <summary aria-label={`Actions for ${component.componentName}`} title="Column actions">
              <MoreHorizontal size={15} />
            </summary>
            <div className={styles.menuItems}>
              <button
                type="button"
                disabled={busyComponent === component.id || updatingAllScores}
                onClick={() => editComponent(component)}
              >
                Edit Component
              </button>
              <button
                type="button"
                className={styles.removeAction}
                disabled={busyComponent === component.id || updatingAllScores}
                onClick={() => void removeComponent(component)}
              >
                Remove Column
              </button>
            </div>
          </details>
        </div>
        <span className={styles.componentMeta} aria-label={`Maximum score ${component.maxScore}`}>
          {component.maxScore}
        </span>
        <span className={`${styles.componentState} ${component.allPosted ? styles.postedState : ""}`}>
          <span className={`${styles.stateIndicatorDot} ${component.allPosted ? styles.postedDot : ""}`} />
          {component.allPosted
            ? `Posted ${component.postedCount}/${component.scoreCount}`
            : component.scoreCount > 0
              ? `Draft ${component.postedCount}/${component.scoreCount}`
              : "No scores"}
        </span>
        <button
          type="button"
          className={styles.componentPostButton}
          onClick={() => requestComponentPosting(component)}
          disabled={component.scoreCount === 0 || busyComponent === component.id || updatingAllScores}
        >
          {busyComponent === component.id
            ? "Updating..."
            : component.allPosted
              ? "Unpost"
              : "Post"}
        </button>
      </th>
    );
  }

  function renderStudentComponentScore(student: ScoreStudent, component: ScoreComponent) {
    const key = cellKey(student.enrollmentId, component.id);
    const stored = student.scores[component.id];
    const value = editedValues[key] ?? stored?.rawScore.toString() ?? "";
    const statusText = stored?.status === "POSTED" ? "Posted" : stored ? "Draft" : "Empty";
    return (
      <td key={component.id} className={styles.scoreCell}>
        <div className={styles.scoreInputRow}>
          <span
            className={`${styles.scoreStatusDot} ${stored?.status === "POSTED" ? styles.scorePostedDot : ""}`}
            title={statusText}
            aria-label={statusText}
          />
          <input
            className={stored?.status === "POSTED" ? styles.postedInput : ""}
            type="number"
            inputMode="decimal"
            min="0"
            max={component.maxScore}
            step="any"
            aria-label={`${component.componentName} score for ${student.name}`}
            aria-invalid={Boolean(cellErrors[key])}
            aria-describedby={cellErrors[key] ? `${key}-error` : undefined}
            value={value}
            disabled={savingCell === key || updatingAllScores}
            onChange={(event) => {
              setEditedValues((current) => ({ ...current, [key]: event.target.value }));
              setCellErrors((current) => {
                const next = { ...current };
                delete next[key];
                return next;
              });
            }}
            onBlur={() => void saveScore(student, component)}
          />
        </div>
        {cellErrors[key] && <small id={`${key}-error`} className={styles.cellError} role="alert">{cellErrors[key]}</small>}
      </td>
    );
  }

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow"><span /> ADMIN DASHBOARD</div>
          <h1>Scores</h1>
          <p>Encode and release student scores for each component.</p>
        </div>
      </div>

      <section className={`admin-table-card ${styles.card}`}>
        <div className={`admin-table-title ${styles.title}`}>
          <div>
            <h2>Score sheet</h2>
            <p>{selectedSubject ? `${selectedSubject.subject_title} · ${selectedSubject.subject_code}` : "Choose a subject and term."}{selectedTerm ? ` · ${termName(selectedTerm)}` : ""}</p>
          </div>
          <div className={styles.filters}>
            <label>
              <span>Subject</span>
              <select
                value={subjectCode}
                onChange={(event) => {
                  setSubjectCode(event.target.value);
                  setSheet(null);
                  setLoadingSheet(false);
                  setSheetError("");
                  setEditedValues({});
                }}
                disabled={loadingOptions || subjects.length === 0}
                aria-label="Select subject"
              >
                <option value="">Select subject</option>
                {subjects.map((subject) => (
                  <option key={subject.subject_code} value={subject.subject_code}>
                    {subject.subject_code} — {subject.subject_title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Term</span>
              <select
                value={termId}
                onChange={(event) => {
                  setTermId(event.target.value);
                  setSheet(null);
                  setLoadingSheet(false);
                  setSheetError("");
                  setEditedValues({});
                }}
                disabled={loadingOptions || terms.length === 0}
                aria-label="Select term"
              >
                <option value="">Select term</option>
                {terms.map((term) => (
                  <option key={term.id} value={term.id}>{termName(term)}</option>
                ))}
              </select>
            </label>
            {(sheet?.components.length ?? 0) >= BULK_POSTING_COMPONENT_THRESHOLD && (
              <div className={styles.postControls}>
                <button
                  type="button"
                  className="primary-button"
                  onClick={requestScorePosting}
                  disabled={!sheet || sheet.scoreCount === 0 || loadingSheet || updatingAllScores}
                  aria-busy={updatingAllScores}
                >
                  {updatingAllScores
                    ? "Updating scores..."
                    : sheet?.allScoresPosted
                      ? "Unpost All Scores"
                      : "Post All Scores"}
                </button>
                <span className={styles.postingState}>
                  <span className={`${styles.componentDot} ${sheet?.allScoresPosted ? styles.postedDot : ""}`} />
                  {sheet?.allScoresPosted
                    ? "All scores posted"
                    : sheet?.scoreCount
                      ? `${sheet.postedScoreCount}/${sheet.scoreCount} posted`
                      : "No scores yet"}
                </span>
              </div>
            )}
          </div>
        </div>

        {optionsError && <p className={`form-help ${styles.message}`} role="alert">{optionsError}</p>}
        {!loadingOptions && !optionsError && (subjects.length === 0 || terms.length === 0) && (
          <p className={styles.emptyState}>Add at least one subject and one term before encoding scores.</p>
        )}
        {sheetError && <p className={`form-help ${styles.message}`} role="alert">{sheetError}</p>}

        <div className="table-scroll">
          <table className={styles.grid}>
            <thead>
              <tr>
                <th rowSpan={2} className={styles.studentHeader}>NAME</th>
                {visibleScoreGroups.map((group) => {
                  const summaryColumns = group.key === "termExam" ? 3 : group.key === "other" ? 0 : 1;
                  return (
                    <th
                      key={group.key}
                      colSpan={group.components.length + summaryColumns}
                      className={styles.groupHeader}
                    >
                      {group.label}
                    </th>
                  );
                })}
                <th rowSpan={2} className={styles.addHeader}>
                  <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => {
                      setAddingComponent((current) => !current);
                      setEditingComponentId(null);
                      setAddError("");
                    }}
                    disabled={!subjectCode || !termId}
                  >
                    <Plus size={14} /> Add Component
                  </button>
                </th>
              </tr>
              <tr>
                {visibleScoreGroups.flatMap((group) => {
                  const componentHeaders = group.components.map(renderComponentHeader);
                  if (group.key === "other") return componentHeaders;
                  const contribution = (
                    <th key={`${group.key}-weighted`} className={styles.summaryHeader}>
                      Weighted
                      <small>{displayWeight(sheet?.weights[group.key] ?? 0)}</small>
                    </th>
                  );
                  if (group.key !== "termExam") return [...componentHeaders, contribution];
                  return [
                    ...componentHeaders,
                    contribution,
                    <th key="running-average-header" className={styles.averageHeader} title="Running average from posted scores">
                      Running Grade
                    </th>,
                    <th key="equivalent-header" className={styles.equivalentHeader}>Equivalent</th>,
                  ];
                })}
              </tr>
              {addingComponent && (
                <tr>
                  <th colSpan={scoreSheetColSpan} className={styles.formCell}>
                    <strong className={styles.formHeading}>{editingComponentId ? "Edit Component" : "Add Component"}</strong>
                    <form className={styles.addForm} onSubmit={(event) => void submitComponent(event)}>
                      <label>
                        Type
                        <select
                          value={addForm.componentType}
                          onChange={(event) => setAddForm((current) => ({
                              ...current,
                              ...(isComponentType(event.target.value) ? {
                                componentType: event.target.value,
                              } : {}),
                            }))}
                        >
                          {componentTypes.map((type) => <option key={type} value={type}>{type.replace("_", " ")}</option>)}
                        </select>
                      </label>
                      <label>
                        Name
                        <input
                          value={addForm.componentName}
                          onChange={(event) => setAddForm((current) => ({ ...current, componentName: event.target.value }))}
                          maxLength={150}
                          required
                        />
                      </label>
                      <label>
                        Max score
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={addForm.maxScore}
                          onChange={(event) => setAddForm((current) => ({ ...current, maxScore: event.target.value }))}
                          required
                        />
                      </label>
                      {addError && <span className={styles.formError} role="alert">{addError}</span>}
                      <button type="submit" className="primary-button">{editingComponentId ? "Save Changes" : "Add"}</button>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          setAddingComponent(false);
                          setEditingComponentId(null);
                        }}
                      >
                        Cancel
                      </button>
                    </form>
                  </th>
                </tr>
              )}
            </thead>
            <tbody>
              {loadingOptions || loadingSheet ? (
                <tr><td colSpan={scoreSheetColSpan}>Loading score sheet...</td></tr>
              ) : !subjectCode || !termId ? (
                <tr><td colSpan={scoreSheetColSpan}>Select a subject and term to view scores.</td></tr>
              ) : !sheetError && sheet && sheet.students.length === 0 ? (
                <tr><td colSpan={scoreSheetColSpan}>No students are enrolled in this subject and term.</td></tr>
              ) : sheet?.students.map((student) => (
                <tr key={student.enrollmentId}>
                  <td className={styles.studentCell}>
                    <strong>{student.name}</strong>
                    <span>{student.studentId}</span>
                    <small>{student.postedCount}/{sheet.components.length} posted</small>
                  </td>
                  {visibleScoreGroups.flatMap((group) => {
                    const componentScores = group.components.map((component) =>
                      renderStudentComponentScore(student, component));
                    if (group.key === "other") return componentScores;
                    const contribution = student.gradeBreakdown[group.key];
                    const summaryCell = (
                      <td key={`${group.key}-weighted`} className={styles.weightedCell}>
                        {contribution === null ? "—" : contribution.toFixed(2)}
                      </td>
                    );
                    if (group.key !== "termExam") return [...componentScores, summaryCell];
                    return [
                      ...componentScores,
                      summaryCell,
                      <td key="running-average" className={styles.averageCell}>
                        {student.runningAverage === null ? "—" : student.runningAverage.toFixed(2)}
                      </td>,
                      <td key="grade-equivalent" className={styles.equivalentCell}>
                        {student.gradeEquivalent ?? "—"}
                      </td>,
                    ];
                  })}
                  <td aria-label="Add component column" className={styles.addCell} />
                </tr>
              ))}
              {!loadingOptions && !loadingSheet && sheet && sheet.students.length > 0 && sheet.components.length === 0 && (
                <tr><td colSpan={scoreSheetColSpan} className={styles.emptyState}>No active grade components. Add a component to start entering scores.</td></tr>
              )}
              {sheetError && !loadingSheet && (
                <tr><td colSpan={scoreSheetColSpan}>Score sheet unavailable.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {pendingConfirmation && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!confirming) {
              setPendingConfirmation(null);
              setConfirmationError("");
            }
          }}
        >
          <section
            className={`modal ${styles.confirmModal}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="score-confirmation-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-title">
              <div>
                <h2 id="score-confirmation-title">{pendingConfirmation.title}</h2>
                <p>Review this action before continuing.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingConfirmation(null);
                  setConfirmationError("");
                }}
                aria-label="Close dialog"
                disabled={confirming}
              >
                <X size={20} />
              </button>
            </div>
            <p className={styles.confirmMessage}>{pendingConfirmation.message}</p>
            {confirmationError && <p className={styles.confirmError} role="alert">{confirmationError}</p>}
            <div className={styles.confirmActions}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setPendingConfirmation(null);
                  setConfirmationError("");
                }}
                disabled={confirming}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => void confirmPendingAction()}
                disabled={confirming}
                aria-busy={confirming}
              >
                {confirming ? "Saving..." : pendingConfirmation.confirmLabel}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
