'use client'

import { AddStudentModal } from '@/components/AddStudentModal'
import { DeleteStudentModal } from '@/components/DeleteStudentModal'
import actionStyles from '@/components/SubjectActions.module.css'
import { SubjectToast, type SubjectToastMessage } from '@/components/SubjectToast'
import type { AdminStudent } from '@/lib/types'
import { CheckCircle2, Clock3, Pencil, Plus, Search, Trash2, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

function fullName(student: AdminStudent) {
  return [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(' ')
}

function sortStudents(students: AdminStudent[]) {
  return students.sort(
    (first, second) =>
      first.last_name.localeCompare(second.last_name) ||
      first.first_name.localeCompare(second.first_name) ||
      first.student_id.localeCompare(second.student_id),
  )
}

function formatStatus(status: AdminStudent['status']) {
  return status.charAt(0) + status.slice(1).toLowerCase()
}

export default function AdminStudentsPage() {
  const [search, setSearch] = useState('')
  const [students, setStudents] = useState<AdminStudent[]>([])
  const [addingStudent, setAddingStudent] = useState(false)
  const [studentToEdit, setStudentToEdit] = useState<AdminStudent | null>(null)
  const [studentToDelete, setStudentToDelete] = useState<AdminStudent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null)
  const [toast, setToast] = useState<SubjectToastMessage | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadStudents() {
      try {
        const response = await fetch('/api/admin/students', { signal: controller.signal })
        const result = (await response.json()) as { error?: string; students?: AdminStudent[] }
        if (!response.ok || !Array.isArray(result.students)) {
          throw new Error(result.error || 'Could not load students.')
        }
        setStudents(result.students)
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load students.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadStudents()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 3500)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return students
    return students.filter((student) =>
      [
        student.student_id,
        fullName(student),
        student.email,
        student.course_program,
        String(student.year_level),
      ].some((value) => value.toLowerCase().includes(query)),
    )
  }, [search, students])

  const saveStudent = async (student: Omit<AdminStudent, 'id' | 'has_account'>) => {
    const editingStudent = studentToEdit
    const isEditing = editingStudent !== null
    const response = await fetch(
      isEditing
        ? `/api/admin/students/${encodeURIComponent(editingStudent.id)}`
        : '/api/admin/students',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(student),
      },
    )
    const result = (await response.json()) as { error?: string; student?: AdminStudent }
    const savedStudent = result.student
    if (!response.ok || !savedStudent) {
      throw new Error(result.error || 'Could not save student.')
    }
    setStudents((current) =>
      sortStudents(
        isEditing
          ? current.map((item) => (item.id === savedStudent.id ? savedStudent : item))
          : [...current, savedStudent],
      ),
    )
    setError('')
    setAddingStudent(false)
    setStudentToEdit(null)
    setToast({
      type: 'success',
      message: isEditing ? 'Student changes saved successfully.' : 'Student added successfully.',
    })
  }

  const closeModal = () => {
    setAddingStudent(false)
    setStudentToEdit(null)
  }

  const deleteStudent = async (student: AdminStudent) => {
    setDeletingStudentId(student.id)
    setError('')
    setToast(null)
    try {
      const response = await fetch(`/api/admin/students/${encodeURIComponent(student.id)}`, {
        method: 'DELETE',
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) {
        throw new Error(result.error || 'Could not delete student.')
      }
      setStudents((current) => current.filter((item) => item.id !== student.id))
      setStudentToDelete(null)
      setToast({ type: 'success', message: `${student.student_id} deleted successfully.` })
    } catch (deleteError) {
      setToast({
        type: 'error',
        message: deleteError instanceof Error ? deleteError.message : 'Could not delete student.',
      })
    } finally {
      setDeletingStudentId(null)
    }
  }

  const activeCount = students.filter((student) => student.status === 'ACTIVE').length
  const pendingCount = students.filter((student) => !student.has_account).length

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
        <button className="primary-button" onClick={() => setAddingStudent(true)}>
          <Plus size={17} /> Add Student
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
            <strong>{activeCount}</strong>
          </span>
        </div>
        <div>
          <span className="stat-icon gold">
            <Clock3 size={19} />
          </span>
          <span>
            <small>PORTAL ACCOUNTS NEEDED</small>
            <strong>{pendingCount}</strong>
          </span>
        </div>
      </div>

      <section className="admin-table-card">
        <div className="admin-table-title">
          <div>
            <h2>Student records</h2>
            <p>Student master records and linked portal accounts.</p>
          </div>
          <label className="search">
            <Search size={16} />
            <input
              placeholder="Search students..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
        {error && (
          <p className="form-help" role="alert">
            {error}
          </p>
        )}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>STUDENT ID</th>
                <th>NAME</th>
                <th>EMAIL ADDRESS</th>
                <th>COURSE / PROGRAM</th>
                <th>YEAR</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7}>Loading students...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    {error
                      ? 'Could not load students.'
                      : search
                        ? 'No students match your search.'
                        : 'No student records yet.'}
                  </td>
                </tr>
              ) : (
                filtered.map((student) => (
                  <tr key={student.id}>
                    <td className="table-id">{student.student_id}</td>
                    <td>
                      <span className="table-person">
                        {/* <span>
                        {fullName(student)
                          .split(/\s+/)
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </span> */}
                        <strong>{fullName(student)}</strong>
                      </span>
                    </td>
                    <td>{student.email}</td>
                    <td>{student.course_program}</td>
                    <td>{student.year_level}</td>
                    <td>
                      <span
                        className={`status ${student.status === 'ACTIVE' ? 'posted' : 'pending'}`}
                      >
                        <span className="status-dot" />
                        {formatStatus(student.status)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={actionStyles.button}
                        onClick={() => setStudentToEdit(student)}
                        aria-label={`Edit ${student.student_id}`}
                        title="Edit student"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className={`${actionStyles.button} ${actionStyles.delete}`}
                        onClick={() => setStudentToDelete(student)}
                        disabled={deletingStudentId !== null}
                        aria-label={`Delete ${student.student_id}`}
                        title="Delete student"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          Showing {filtered.length} of {students.length} students
        </div>
      </section>

      {(addingStudent || studentToEdit) && (
        <AddStudentModal
          onClose={closeModal}
          onSave={saveStudent}
          student={studentToEdit ?? undefined}
        />
      )}
      {studentToDelete && (
        <DeleteStudentModal
          student={studentToDelete}
          saving={deletingStudentId === studentToDelete.id}
          onClose={() => setStudentToDelete(null)}
          onConfirm={() => void deleteStudent(studentToDelete)}
        />
      )}
      {toast && <SubjectToast toast={toast} onDismiss={() => setToast(null)} />}
    </>
  )
}
