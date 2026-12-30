"use client";

import { useState } from "react";
import { LoaderCircle, Trash2, X } from "lucide-react";
import type { AdminStudent } from "@/lib/types";
import styles from "./DeleteSubjectModal.module.css";
import formStyles from "./SubjectForm.module.css";

export function DeleteStudentModal({
  student,
  saving,
  onClose,
  onConfirm,
}: {
  student: AdminStudent;
  saving: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [confirmation, setConfirmation] = useState("");
  const name = [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(" ");

  return (
    <div className="modal-backdrop" onClick={saving ? undefined : onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-student-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-title">
          <div>
            <h2 id="delete-student-title">Delete student?</h2>
            <p>This action cannot be undone.</p>
          </div>
          <button onClick={onClose} aria-label="Close" disabled={saving}>
            <X size={20} />
          </button>
        </div>
        <p className={styles.details}>
          <strong>{student.student_id}</strong> — {name}
        </p>
        <p className={styles.warning}>
          This will also delete the student&apos;s portal account, enrollments, and related grades.
        </p>
        <label>
          Type student ID <strong>{student.student_id}</strong> to confirm
          <input
            type="text"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            maxLength={50}
            autoComplete="off"
            aria-label={`Type ${student.student_id} to confirm deletion`}
            disabled={saving}
          />
        </label>
        <div className={styles.actions}>
          <button className="secondary-button" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            className="primary-button"
            onClick={onConfirm}
            disabled={saving || confirmation.trim() !== student.student_id}
          >
            {saving ? (
              <LoaderCircle size={16} className={formStyles.spinner} aria-hidden="true" />
            ) : (
              <Trash2 size={16} />
            )}
            {saving ? "Deleting..." : "Delete student"}
          </button>
        </div>
      </section>
    </div>
  );
}
