"use client";

import { useState } from "react";
import { CheckCircle2, Clock3, Plus, Search, Users } from "lucide-react";
import { initialStudents } from "@/lib/admin-data";
import type { Student } from "@/lib/types";
import { AddStudentModal } from "@/components/AddStudentModal";

export default function AdminStudentsPage() {
  const [search, setSearch] = useState("");
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [modal, setModal] = useState(false);

  const filtered = students.filter((s) =>
    `${s.id} ${s.name} ${s.email}`.toLowerCase().includes(search.toLowerCase())
  );

  const addStudent = (student: { id: string; name: string; email: string }) => {
    setStudents([...students, { ...student, status: "Pending" }]);
    setModal(false);
  };

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span /> ADMIN DASHBOARD
          </div>
          <h1>Students</h1>
          <p>Manage student records and access to the portal.</p>
        </div>
        <button className="primary-button" onClick={() => setModal(true)}>
          <Plus size={17} /> Add Student ID
        </button>
      </div>

      <div className="admin-stats">
        <div>
          <span className="stat-icon">
            <Users size={19} />
          </span>
          <span>
            <small>TOTAL STUDENTS</small>
            <strong>{students.length}</strong>
          </span>
        </div>
        <div>
          <span className="stat-icon green">
            <CheckCircle2 size={19} />
          </span>
          <span>
            <small>ACTIVE STUDENTS</small>
            <strong>{students.filter((s) => s.status === "Active").length}</strong>
          </span>
        </div>
        <div>
          <span className="stat-icon gold">
            <Clock3 size={19} />
          </span>
          <span>
            <small>PENDING REGISTRATION</small>
            <strong>{students.filter((s) => s.status === "Pending").length}</strong>
          </span>
        </div>
      </div>

      <section className="admin-table-card">
        <div className="admin-table-title">
          <div>
            <h2>Student records</h2>
            <p>A list of students registered in the system.</p>
          </div>
          <label className="search">
            <Search size={16} />
            <input
              placeholder="Search students..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>STUDENT ID</th>
                <th>NAME</th>
                <th>EMAIL ADDRESS</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="table-id">{s.id}</td>
                  <td>
                    <span className="table-person">
                      <span>
                        {s.name
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                      <strong>{s.name}</strong>
                    </span>
                  </td>
                  <td>{s.email}</td>
                  <td>
                    <span className={`status ${s.status === "Active" ? "posted" : "pending"}`}>
                      <span className="status-dot" />
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          Showing {filtered.length} of {students.length} students
        </div>
      </section>

      {modal && <AddStudentModal onClose={() => setModal(false)} onAdd={addStudent} />}
    </>
  );
}
