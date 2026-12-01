
import { useState } from 'react'
import { supabase } from '../services/supabase'

function TaskEditForm({ task, onTaskUpdated, onCancel }) {
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(
    task.description || ''
  )
  const [dueDate, setDueDate] = useState(
    task.due_date
      ? new Date(task.due_date).toISOString().split('T')[0]
      : ''
  )
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const { data, error } = await supabase
      .from('tasks')
      .update({
        title,
        description: description || null,
        due_date: dueDate
          ? new Date(dueDate).toISOString()
          : null
      })
      .eq('id', task.id)
      .select()
      .single()

    setLoading(false)

    if (error) {
      setMessage(error.message)
      return
    }

    onTaskUpdated(data)
  }

  return (
    <div className="card shadow-sm p-4 mb-4">
      <h5 className="fw-bold mb-3">Edit Task</h5>

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label">Task Title</label>
          <input
            type="text"
            className="form-control"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Description</label>
          <textarea
            className="form-control"
            rows="3"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Due Date</label>
          <input
            type="date"
            className="form-control"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        {message && (
          <div className="alert alert-danger">{message}</div>
        )}

        <button
          type="submit"
          className="btn btn-primary me-2"
          disabled={loading}
        >
          {loading ? 'Saving...' : 'Update Task'}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
        >
          Cancel
        </button>
      </form>
    </div>
  )
}

export default TaskEditForm
