"use client";

import { Plus, X } from "lucide-react";

export function AddStudentModal({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (student: { id: string; name: string; email: string }) => void;
}) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    onAdd({
      id: String(form.get("id")),
      name: String(form.get("name")),
      email: String(form.get("email")),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">
          <div>
            <h2>Add student</h2>
            <p>Enter the details below to get started.</p>
          </div>
          <button onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <label>
            Student ID
            <input name="id" required placeholder="e.g. 2024-00128" />
          </label>
          <label>
            Full name
            <input name="name" required placeholder="Enter full name" />
          </label>
          <label>
            Email address
            <input name="email" type="email" required placeholder="student@bulsu.edu.ph" />
          </label>
          <button className="primary-button" type="submit">
            <Plus size={16} /> Add student
          </button>
        </form>
      </div>
    </div>
  );
}
