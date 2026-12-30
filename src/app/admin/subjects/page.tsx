"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AddSubjectModal } from "@/components/AddSubjectModal";
import { DeleteSubjectModal } from "@/components/DeleteSubjectModal";
import { SubjectToast, type SubjectToastMessage } from "@/components/SubjectToast";
import actionStyles from "@/components/SubjectActions.module.css";
import type { AdminSubject } from "@/lib/types";

const MINIMUM_ADD_LOADING_MS = 700;

export default function AdminSubjectsPage() {
  const [subjects, setSubjects] = useState<AdminSubject[]>([]);
  const [addingSubject, setAddingSubject] = useState(false);
  const [subjectToEdit, setSubjectToEdit] = useState<AdminSubject | null>(null);
  const [subjectToDelete, setSubjectToDelete] = useState<AdminSubject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingSubjectId, setDeletingSubjectId] = useState<string | null>(null);
  const [toast, setToast] = useState<SubjectToastMessage | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSubjects() {
      try {
        const response = await fetch("/api/admin/subjects", { signal: controller.signal });
        const result = await response.json() as { error?: string; subjects?: AdminSubject[] };
        if (!response.ok || !Array.isArray(result.subjects)) {
          throw new Error(result.error || "Could not load subjects.");
        }
        setSubjects(result.subjects);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : "Could not load subjects.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadSubjects();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const saveSubject = async (subject: Omit<AdminSubject, "id">) => {
    const startedAt = Date.now();
    const response = await fetch(
      subjectToEdit ? `/api/admin/subjects/${encodeURIComponent(subjectToEdit.id)}` : "/api/admin/subjects",
      {
      method: subjectToEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subject),
      }
    );
    const result = await response.json() as { error?: string; subject?: AdminSubject };
    const savedSubject = result.subject;
    if (!response.ok || !savedSubject) {
      throw new Error(result.error || "Could not save subject.");
    }
    setSubjects((current) => {
      const updated = subjectToEdit
        ? current.map((item) => item.id === savedSubject.id ? savedSubject : item)
        : [...current, savedSubject];
      return updated.sort((first, second) => first.subject_code.localeCompare(second.subject_code));
    });
    setError("");
    if (subjectToEdit) {
      setToast({ type: "success", message: "Subject changes saved successfully." });
    } else {
      const remaining = MINIMUM_ADD_LOADING_MS - (Date.now() - startedAt);
      if (remaining > 0) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, remaining));
      }
      setToast({ type: "success", message: "Subject added successfully." });
    }
  };

  const closeModal = () => {
    setAddingSubject(false);
    setSubjectToEdit(null);
  };

  const deleteSubject = async (subject: AdminSubject) => {
    setDeletingSubjectId(subject.id);
    setError("");
    setToast(null);
    try {
      const response = await fetch(`/api/admin/subjects/${encodeURIComponent(subject.id)}`, {
        method: "DELETE",
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Could not delete subject.");
      }
      setSubjects((current) => current.filter((item) => item.id !== subject.id));
      setSubjectToDelete(null);
      setToast({ type: "success", message: `${subject.subject_code} deleted successfully.` });
    } catch (deleteError) {
      setToast({
        type: "error",
        message: deleteError instanceof Error ? deleteError.message : "Could not delete subject.",
      });
    } finally {
      setDeletingSubjectId(null);
    }
  };

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span /> ADMIN DASHBOARD
          </div>
          <h1>Subjects</h1>
          <p>Manage subjects available in the system.</p>
        </div>
        <button className="primary-button" onClick={() => setAddingSubject(true)}>
          <Plus size={17} /> Add Subject
        </button>
      </div>

      <section className="admin-table-card">
        <div className="admin-table-title">
          <div>
            <h2>Subjects</h2>
            <p>Subject records in the database.</p>
          </div>
        </div>
        {error && <p className="form-help" role="alert">{error}</p>}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SUBJECT CODE</th>
                <th>SUBJECT TITLE</th>
                <th>UNITS</th>
                <th>COURSE / PROGRAM</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5}>Loading subjects...</td></tr>
              ) : subjects.length === 0 ? (
                <tr><td colSpan={5}>{error ? "Could not load subjects." : "No subjects have been added yet."}</td></tr>
              ) : subjects.map((subject) => (
                  <tr key={subject.id}>
                    <td className="table-id">{subject.subject_code}</td>
                    <td><strong>{subject.subject_title}</strong></td>
                    <td>{subject.units}</td>
                    <td>{subject.course_program}</td>
                    <td>
                      <button
                        type="button"
                        className={actionStyles.button}
                        onClick={() => setSubjectToEdit(subject)}
                        aria-label={`Edit ${subject.subject_code}`}
                        title="Edit subject"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className={`${actionStyles.button} ${actionStyles.delete}`}
                        onClick={() => setSubjectToDelete(subject)}
                        disabled={deletingSubjectId !== null}
                        aria-label={`Delete ${subject.subject_code}`}
                        title="Delete subject"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {(addingSubject || subjectToEdit) && (
        <AddSubjectModal
          onClose={closeModal}
          onSave={saveSubject}
          subject={subjectToEdit ?? undefined}
        />
      )}
      {subjectToDelete && (
        <DeleteSubjectModal
          subject={subjectToDelete}
          saving={deletingSubjectId === subjectToDelete.id}
          onClose={() => setSubjectToDelete(null)}
          onConfirm={() => void deleteSubject(subjectToDelete)}
        />
      )}
      {toast && <SubjectToast toast={toast} onDismiss={() => setToast(null)} />}
    </>
  );
}
