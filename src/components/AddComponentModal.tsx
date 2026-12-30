"use client";

import { Plus, Save, X } from "lucide-react";
import type { GradeComponent } from "@/lib/types";

export function AddComponentModal({
  onClose,
  onSave,
  component,
}: {
  onClose: () => void;
  onSave: (component: Omit<GradeComponent, "id">) => void;
  component?: GradeComponent;
}) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    onSave({
      name: String(form.get("name")),
      type: String(form.get("type")),
      max: String(form.get("max")),
      weight: `${form.get("weight")}%`,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">
          <div>
            <h2>{component ? "Edit component" : "Add component"}</h2>
            <p>{component ? "Update the grade component details." : "Enter the grade component details."}</p>
          </div>
          <button onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <label>
            Component name
            <input name="name" required maxLength={150} defaultValue={component?.name} placeholder="e.g. Activities/Exercise" />
          </label>
          <label>
            Type
            <input name="type" required maxLength={50} defaultValue={component?.type} placeholder="e.g. Activity" />
          </label>
          <label>
            Maximum score
            <input name="max" type="number" min="1" required defaultValue={component?.max ?? "100"} placeholder="100" />
          </label>
          <label>
            Weight (%)
            <input
              name="weight"
              type="number"
              min="0"
              max="100"
              step="0.01"
              required
              defaultValue={component?.weight.replace("%", "")}
              placeholder="20"
            />
          </label>
          <button className="primary-button" type="submit">
            {component ? (
              <Save size={16} />
            ) : (
              <Plus size={16} />
            )}
            {component ? "Save changes" : "Add component"}
          </button>
        </form>
      </div>
    </div>
  );
}
