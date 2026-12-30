"use client";

import { useState } from "react";
import { initialStudents } from "@/lib/admin-data";

export default function AdminScoresPage() {
  const [released, setReleased] = useState(false);
  const students = initialStudents;

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span /> ADMIN DASHBOARD
          </div>
          <h1>Scores</h1>
          <p>Encode and release student scores for each component.</p>
        </div>
      </div>

      <section className="admin-table-card">
        <div className="admin-table-title">
          <div>
            <h2>Score sheet</h2>
            <p>Mathematics in the Modern World · GE 101</p>
          </div>
          <button className={`release-toggle ${released ? "on" : ""}`} onClick={() => setReleased(!released)}>
            <span />
            {released ? "Released" : "Release scores"}
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>STUDENT</th>
                <th>ACTIVITIES / 100</th>
                <th>QUIZZES / 100</th>
                <th>TERM EXAMS / 100</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s, i) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                  </td>
                  {[94, 92, 91].map((score, j) => (
                    <td key={j}>
                      <input className="score-input" type="number" min="0" max="100" defaultValue={score - i} />
                    </td>
                  ))}
                  <td>
                    <span className={`status ${released ? "released" : "pending"}`}>
                      {released ? "Released" : "Draft"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
