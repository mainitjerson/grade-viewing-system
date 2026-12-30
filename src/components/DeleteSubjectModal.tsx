"use client";

import { LoaderCircle, Trash2, X } from "lucide-react";
import type { AdminSubject } from "@/lib/types";
import styles from "./DeleteSubjectModal.module.css";
import formStyles from "./SubjectForm.module.css";

export function DeleteSubjectModal({
  subject,
  saving,
  onClose,
  onConfirm,
}: {
  subject: AdminSubject;
  saving: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={saving ? undefined : onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-subject-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-title">
          <div>
            <h2 id="delete-subject-title">Delete subject?</h2>
            <p>This action cannot be undone.</p>
          </div>
          <button onClick={onClose} aria-label="Close" disabled={saving}>
            <X size={20} />
          </button>
        </div>
        <p className={styles.details}>
          <strong>{subject.subject_code}</strong> — {subject.subject_title}
        </p>
        <p className={styles.warning}>
          Related grade components and scores may also be removed. Subjects linked to enrollments cannot be deleted.
        </p>
        <div className={styles.actions}>
          <button className="secondary-button" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="primary-button" onClick={onConfirm} disabled={saving}>
            {saving ? (
              <LoaderCircle size={16} className={formStyles.spinner} aria-hidden="true" />
            ) : (
              <Trash2 size={16} />
            )}
            {saving ? "Deleting..." : "Delete subject"}
          </button>
        </div>
      </section>
    </div>
  );
}
