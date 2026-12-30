import { subjects } from "@/lib/subjects-data";

export default function AdminSubjectsPage() {
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span /> ADMIN DASHBOARD
          </div>
          <h1>Subjects</h1>
          <p>View the subjects in the current semester.</p>
        </div>
      </div>

      <section className="admin-table-card">
        <div className="admin-table-title">
          <div>
            <h2>Current subjects</h2>
            <p>First Semester, 2024–2025</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SUBJECT CODE</th>
                <th>SUBJECT NAME</th>
                <th>INSTRUCTOR</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(subjects).map(([name, s]) => (
                <tr key={name}>
                  <td className="table-id">{s.code}</td>
                  <td>
                    <strong>{name}</strong>
                  </td>
                  <td>{s.instructor}</td>
                  <td>
                    <span className="status posted">
                      <span className="status-dot" />
                      Active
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
