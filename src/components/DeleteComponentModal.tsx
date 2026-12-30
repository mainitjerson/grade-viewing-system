"use client";

import { Trash2, X } from "lucide-react";
import type { GradeComponent } from "@/lib/types";
import styles from "./DeleteSubjectModal.module.css";

export function DeleteComponentModal({
  component,
  onClose,
  onConfirm,
}: {
  component: GradeComponent;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-component-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-title">
          <div>
            <h2 id="delete-component-title">Delete component?</h2>
            <p>This action cannot be undone.</p>
          </div>
          <button onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <p className={styles.details}><strong>{component.name}</strong> · {component.weight}</p>
        <div className={styles.actions}>
          <button className="secondary-button" onClick={onClose}>Cancel</button>
          <button className="primary-button" onClick={onConfirm}>
            <Trash2 size={16} /> Delete component
          </button>
        </div>
      </section>
    </div>
  );
}
