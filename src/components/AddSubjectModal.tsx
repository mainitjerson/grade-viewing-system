"use client";

import { useState } from "react";
import { LoaderCircle, Plus, Save, X } from "lucide-react";
import type { AdminSubject } from "@/lib/types";
import styles from "./SubjectForm.module.css";

export function AddSubjectModal({
  onClose,
  onSave,
  subject,
}: {
  onClose: () => void;
  onSave: (subject: Omit<AdminSubject, "id">) => Promise<void>;
  subject?: AdminSubject;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    const form = new FormData(event.currentTarget);
    try {
      await onSave({
        subject_code: String(form.get("subject_code")).trim(),
        subject_title: String(form.get("subject_title")).trim(),
        units: Number(form.get("units")),
        course_program: String(form.get("course_program")).trim(),
      });
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not save subject.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={saving ? undefined : onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-title">
          <div>
            <h2>{subject ? "Edit subject" : "Add subject"}</h2>
            <p>{subject ? "Update the subject details below." : "Enter the subject details below."}</p>
          </div>
          <button onClick={onClose} aria-label="Close" disabled={saving}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <label>
            Subject code
            <input name="subject_code" required maxLength={20} defaultValue={subject?.subject_code} placeholder="e.g. GE 101" />
          </label>
          <label>
            Subject title
            <input name="subject_title" required maxLength={150} defaultValue={subject?.subject_title} placeholder="Enter subject title" />
          </label>
          <label>
            Units
            <input name="units" type="number" min="0.1" max="99.9" step="0.1" required defaultValue={subject?.units} placeholder="3" />
          </label>
          <label>
            Course / program
            <input name="course_program" required maxLength={100} defaultValue={subject?.course_program} placeholder="e.g. BS Computer Science" />
          </label>
          {error && <p className="form-help" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={saving} aria-busy={saving}>
            {saving ? (
              <LoaderCircle size={16} className={styles.spinner} aria-hidden="true" />
            ) : subject ? (
              <Save size={16} />
            ) : (
              <Plus size={16} />
            )}
            {saving ? (subject ? "Saving..." : "Adding...") : subject ? "Save changes" : "Add subject"}
          </button>
        </form>
      </div>
    </div>
  );
}
