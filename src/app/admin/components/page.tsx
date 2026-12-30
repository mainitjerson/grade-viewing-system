"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { initialComponents } from "@/lib/admin-data";
import type { GradeComponent } from "@/lib/types";
import { AddComponentModal } from "@/components/AddComponentModal";

export default function AdminComponentsPage() {
  const [components, setComponents] = useState<GradeComponent[]>(initialComponents);
  const [modal, setModal] = useState(false);

  const addComponent = (component: GradeComponent) => {
    setComponents([...components, component]);
    setModal(false);
  };

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span /> ADMIN DASHBOARD
          </div>
          <h1>Grade Components</h1>
          <p>Manage the components that make up your students’ grades.</p>
        </div>
        <button className="primary-button" onClick={() => setModal(true)}>
          <Plus size={17} /> Add Component
        </button>
      </div>

      <section className="admin-table-card">
        <div className="admin-table-title">
          <div>
            <h2>Grade components</h2>
            <p>Mathematics in the Modern World · GE 101</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>COMPONENT NAME</th>
                <th>TYPE</th>
                <th>MAX SCORE</th>
                <th>WEIGHT</th>
              </tr>
            </thead>
            <tbody>
              {components.map((c) => (
                <tr key={c.name}>
                  <td>
                    <strong>{c.name}</strong>
                  </td>
                  <td>{c.type}</td>
                  <td>{c.max}</td>
                  <td>{c.weight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modal && <AddComponentModal onClose={() => setModal(false)} onAdd={addComponent} />}
    </>
  );
}
