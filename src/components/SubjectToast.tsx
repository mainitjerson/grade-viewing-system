"use client";

import { AlertCircle, CheckCircle2, X } from "lucide-react";
import styles from "./SubjectToast.module.css";

export type SubjectToastMessage = {
  type: "success" | "error";
  message: string;
};

export function SubjectToast({
  toast,
  onDismiss,
}: {
  toast: SubjectToastMessage;
  onDismiss: () => void;
}) {
  const Icon = toast.type === "success" ? CheckCircle2 : AlertCircle;

  return (
    <div
      className={`${styles.toast} ${toast.type === "success" ? styles.success : styles.error}`}
      role={toast.type === "success" ? "status" : "alert"}
      aria-live={toast.type === "success" ? "polite" : "assertive"}
    >
      <Icon size={19} aria-hidden="true" />
      <span>{toast.message}</span>
      <button onClick={onDismiss} aria-label="Dismiss notification">
        <X size={17} />
      </button>
    </div>
  );
}
