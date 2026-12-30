"use client";

import { useState } from "react";
import { LoaderCircle, Plus, Save, X } from "lucide-react";
import type { AdminStudent } from "@/lib/types";
import styles from "./SubjectForm.module.css";

type StudentInput = Omit<AdminStudent, "id" | "has_account">;

function parseStatus(status: string): StudentInput["status"] {
  if (
    status === "ACTIVE" ||
    status === "INACTIVE" ||
    status === "GRADUATED" ||
    status === "DROPPED"
  ) {
    return status;
  }
  throw new Error("Choose a valid student status.");
}

export function AddStudentModal({
  onClose,
  onSave,
  student,
}: {
  onClose: () => void;
  onSave: (student: StudentInput) => Promise<void>;
  student?: AdminStudent;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [studentId, setStudentId] = useState(student?.student_id ?? "");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);

    try {
      await onSave({
        student_id: String(form.get("student_id")).trim(),
        first_name: String(form.get("first_name")).trim(),
        middle_name: String(form.get("middle_name")).trim() || null,
        last_name: String(form.get("last_name")).trim(),
        email: String(form.get("email")).trim(),
        course_program: String(form.get("course_program")).trim(),
        year_level: Number(form.get("year_level")),
        status: parseStatus(String(form.get("status"))),
      });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not add student.");
    } finally {
      setSaving(false);
    }

  };

  return (
    <div className="modal-backdrop" onClick={saving ? undefined : onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-title">
          <div>
            <h2>{student ? "Edit student" : "Add student"}</h2>
            <p>{student ? "Update the student details below." : "Add a student master record to the system."}</p>
          </div>
          <button onClick={onClose} aria-label="Close" disabled={saving}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <label>
            Student ID
            <input
              name="student_id"
              type="text"
              inputMode="numeric"
              pattern="[0-9]+"
              title="Use digits only."
              required
              maxLength={50}
              value={studentId}
              onChange={(event) => setStudentId(event.target.value.replace(/[^0-9]/g, ""))}
              placeholder="e.g. 202400128"
            />
          </label>
          <label>
            First name
            <input name="first_name" required maxLength={100} defaultValue={student?.first_name} placeholder="First name" />
          </label>
          <label>
            Middle name <span>(optional)</span>
            <input name="middle_name" maxLength={100} defaultValue={student?.middle_name ?? ""} placeholder="Middle name" />
          </label>
          <label>
            Last name
            <input name="last_name" required maxLength={100} defaultValue={student?.last_name} placeholder="Last name" />
          </label>
          <label>
            Email address
            <input name="email" type="email" required maxLength={255} defaultValue={student?.email} placeholder="student@bulsu.edu.ph" />
          </label>
          <label>
            Course / program
            <input name="course_program" required maxLength={100} defaultValue={student?.course_program} placeholder="e.g. BS Computer Science" />
          </label>
          <label>
            Year level
            <select name="year_level" required defaultValue={student?.year_level ?? ""}>
              <option value="" disabled>Select year level</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select>
          </label>
          <label>
            Student status
            <select name="status" defaultValue={student?.status ?? "ACTIVE"}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="GRADUATED">Graduated</option>
              <option value="DROPPED">Dropped</option>
            </select>
          </label>
          {error && <p className="form-help" role="alert">{error}</p>}
          {saving && student && (
            <p className="form-help" role="status">
              Saving student changes. Please wait.
            </p>
          )}
          <button className="primary-button" type="submit" disabled={saving} aria-busy={saving}>
            {saving ? (
              <LoaderCircle size={16} className={styles.spinner} aria-hidden="true" />
            ) : (
              student ? <Save size={16} /> : <Plus size={16} />
            )}
            {saving ? (student ? "Saving..." : "Adding...") : student ? "Save changes" : "Add student"}
          </button>
        </form>
      </div>
    </div>
  );
}
