'use client'

import { AddComponentModal } from '@/components/AddComponentModal'
import { DeleteComponentModal } from '@/components/DeleteComponentModal'
import actionStyles from '@/components/SubjectActions.module.css'
import { initialComponents } from '@/lib/admin-data'
import type { GradeComponent } from '@/lib/types'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

export default function AdminComponentsPage() {
  const [components, setComponents] = useState<GradeComponent[]>(initialComponents)
  const [addingComponent, setAddingComponent] = useState(false)
  const [componentToEdit, setComponentToEdit] = useState<GradeComponent | null>(null)
  const [componentToDelete, setComponentToDelete] = useState<GradeComponent | null>(null)

  const saveComponent = (component: Omit<GradeComponent, 'id'>) => {
    if (componentToEdit) {
      setComponents((current) =>
        current.map((item) =>
          item.id === componentToEdit.id ? { ...component, id: item.id } : item,
        ),
      )
    } else {
      setComponents((current) => [...current, { ...component, id: crypto.randomUUID() }])
    }
    closeModal()
  }

  const closeModal = () => {
    setAddingComponent(false)
    setComponentToEdit(null)
  }

  const deleteComponent = () => {
    if (!componentToDelete) return
    setComponents((current) => current.filter((item) => item.id !== componentToDelete.id))
    setComponentToDelete(null)
  }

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
        <button className="primary-button" onClick={() => setAddingComponent(true)}>
          <Plus size={17} /> Add Component
        </button>
      </div>

      <section className="admin-table-card">
        <div className="admin-table-title">
          <div>
            <h2>Grade components</h2>
            <p>Configure each category and its contribution to the final grade.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>COMPONENT NAME</th>
                <th>TYPE</th>
                {/* <th>MAX SCORE</th> */}
                <th>WEIGHT</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {components.length === 0 ? (
                <tr>
                  <td colSpan={5}>No grade components have been added yet.</td>
                </tr>
              ) : (
                components.map((component) => (
                  <tr key={component.id}>
                    <td>
                      <strong>{component.name}</strong>
                    </td>
                    <td>{component.type}</td>
                    {/* <td>{component.max}</td> */}
                    <td>{component.weight}</td>
                    <td>
                      <button
                        type="button"
                        className={actionStyles.button}
                        onClick={() => setComponentToEdit(component)}
                        aria-label={`Edit ${component.name}`}
                        title="Edit component"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className={`${actionStyles.button} ${actionStyles.delete}`}
                        onClick={() => setComponentToDelete(component)}
                        aria-label={`Delete ${component.name}`}
                        title="Delete component"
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
      </section>

      {(addingComponent || componentToEdit) && (
        <AddComponentModal
          onClose={closeModal}
          onSave={saveComponent}
          component={componentToEdit ?? undefined}
        />
      )}
      {componentToDelete && (
        <DeleteComponentModal
          component={componentToDelete}
          onClose={() => setComponentToDelete(null)}
          onConfirm={deleteComponent}
        />
      )}
    </>
  )
}
