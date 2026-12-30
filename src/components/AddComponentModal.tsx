"use client";

import { Plus, X } from "lucide-react";
import type { GradeComponent } from "@/lib/types";

export function AddComponentModal({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (component: GradeComponent) => void;
}) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    onAdd({
      name: String(form.get("name")),
      type: String(form.get("type")),
      max: String(form.get("max")),
      weight: `${form.get("weight")}%`,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">
          <div>
            <h2>Add component</h2>
            <p>Enter the details below to get started.</p>
          </div>
          <button onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <label>
            Component name
            <input name="name" required placeholder="e.g. Activities" />
          </label>
          <label>
            Type
            <input name="type" required placeholder="e.g. Coursework" />
          </label>
          <label>
            Maximum score
            <input name="max" type="number" min="1" required placeholder="100" />
          </label>
          <label>
            Weight (%)
            <input name="weight" type="number" min="0" max="100" required placeholder="30" />
          </label>
          <button className="primary-button" type="submit">
            <Plus size={16} /> Add component
          </button>
        </form>
      </div>
    </div>
  );
}
