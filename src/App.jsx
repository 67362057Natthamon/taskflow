
import { useState, useEffect } from 'react'
import { supabase } from './services/supabase'
import Auth from './components/Auth'
import TaskForm from './components/TaskForm'
import TaskEditForm from './components/TaskEditForm'

function App() {
  const [session, setSession] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  const [tasks, setTasks] = useState([])
  const [loadingTasks, setLoadingTasks] = useState(true)
  const [showTaskForm, setShowTaskForm] = useState(false)

  const [editingTask, setEditingTask] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const totalTasks = tasks.length

  const inProgressTasks = tasks.filter(
    (task) => task.status === 'In Progress'
  ).length

  const completedTasks = tasks.filter(
    (task) => task.status === 'Completed'
  ).length

  const filteredTasks = tasks
    .filter((task) =>
      task.title.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .filter((task) =>
      statusFilter === 'All' || task.status === statusFilter
    )

  // ตรวจสอบสถานะการเข้าสู่ระบบ
  useEffect(() => {
    let mounted = true

    const getSession = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (!error && mounted) {
        setSession(data.session)
        setCheckingSession(false)
      }
    }

    getSession()

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (mounted) {
          setSession(session)
          setCheckingSession(false)
        }
      })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session) return

    const fetchTasks = async () => {
      setLoadingTasks(true)

      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching tasks:', error.message)
      } else {
        setTasks(data)
      }

      setLoadingTasks(false)
    }

    fetchTasks()
  }, [session])

  // ระหว่างตรวจสอบสถานะ
  if (checkingSession) {
    return <div className="text-center mt-5">Loading...</div>
  }

  // ถ้ายังไม่ได้เข้าสู่ระบบ ให้แสดงหน้า Login
  if (!session) {
    return <Auth />
  }

  // ถ้าเข้าสู่ระบบแล้ว ให้แสดง Dashboard
  return (
    <div className="container-fluid">
      <div className="row">

        {/* Sidebar */}
        <aside className="col-md-2 sidebar p-4">
          <div className="mb-5">
            <h4 className="fw-bold">TaskFlow</h4>
            <button
              className="btn btn-outline-danger btn-sm mt-3"
              onClick={async () => {
                const { error } = await supabase.auth.signOut() //ออกจากระบบ
                if (error) {
                  alert(error.message)
                }
              }}
            >
              Logout
            </button>
          </div>

          <p className="text-secondary">MENU</p>

          <div className="menu-item active">
            Dashboard
          </div>

          <div className="menu-item">
            My Tasks
          </div>

          <div className="menu-item">
            Categories
          </div>
        </aside>

        {/* Main Content */}
        <main className="col-md-10 p-4">

          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h2 className="fw-bold">Dashboard</h2>
              <p className="text-secondary">
                Welcome back, {session.user.user_metadata?.full_name || session.user.email}!
                Here's your task overview.
              </p>
            </div>

            <button
              className="btn btn-primary"
              onClick={() => setShowTaskForm(!showTaskForm)}
            >
              + Add Task
            </button>
          </div>

          {showTaskForm && (
            <TaskForm
              userId={session.user.id}
              onTaskAdded={(newTask) => {
                setTasks((prevTasks) => [newTask, ...prevTasks])
                setShowTaskForm(false)
              }}
              onCancel={() => setShowTaskForm(false)}
            />
          )}

          {editingTask && (
            <TaskEditForm
              task={editingTask}
              onTaskUpdated={(updatedTask) => {
                setTasks((prevTasks) =>
                  prevTasks.map((item) =>
                    item.id === updatedTask.id ? updatedTask : item
                  )
                )
                setEditingTask(null)
              }}
              onCancel={() => setEditingTask(null)}
            />
          )}

          {/* Summary Cards */}
          <div className="row g-3 mb-4">

            <div className="col-md-4">
              <div className="summary-card">
                <p>Total Tasks</p>
                <h2>{totalTasks}</h2>
              </div>
            </div>

            <div className="col-md-4">
              <div className="summary-card">
                <p>In Progress</p>
                <h2>{inProgressTasks}</h2>
              </div>
            </div>

            <div className="col-md-4">
              <div className="summary-card">
                <p>Completed</p>
                <h2>{completedTasks}</h2>
              </div>
            </div>

          </div>

          {/* Task List */}
          <div className="task-container">
            <h4 className="fw-bold mb-4">Recent Tasks</h4>

            <div className="mb-3">
              <input
                type="text"
                className="form-control"
                placeholder="Search tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <button
              className="btn btn-outline-secondary btn-sm mb-3"
              onClick={() => {
                setSearchTerm('')
                setStatusFilter('All')
              }}
            >
              Clear Filters
            </button>

            {loadingTasks ? (
              <p className="text-secondary">Loading tasks...</p>
            ) : filteredTasks.length === 0 ? (
              <p className="text-secondary">
                {tasks.length === 0
                  ? 'No tasks yet. Click Add Task to create one.'
                  : 'No matching tasks found.'}
              </p>
            ) : (
              filteredTasks.map((task) => (

                <div
                  className="task-item"
                  key={task.id}
                >
                  <div>
                    <h6>{task.title}</h6>
                    <small>
                      {task.description || 'No description'}
                    </small>

                    {task.due_date && (
                      <div>
                        <small className="text-secondary">
                          Due: {new Date(task.due_date).toLocaleDateString('th-TH')}
                        </small>
                      </div>
                    )}
                  </div>

                  <select
                    className="form-select form-select-sm w-auto"
                    value={task.status}
                    onChange={async (e) => {
                      const newStatus = e.target.value

                      const { error } = await supabase
                        .from('tasks')
                        .update({ status: newStatus })
                        .eq('id', task.id)

                      if (error) {
                        alert(error.message)
                        return
                      }

                      setTasks((prevTasks) =>
                        prevTasks.map((item) =>
                          item.id === task.id
                            ? { ...item, status: newStatus }
                            : item
                        )
                      )
                    }}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>

                  <button
                    className="btn btn-outline-primary btn-sm me-2"
                    onClick={() => {
                      setEditingTask(task)
                      setShowTaskForm(false)
                    }}
                  >
                    Edit
                  </button>

                  <button // ปุ่มลบงานที่ไม่ต้องการออก
                    className="btn btn-outline-danger btn-sm ms-2"
                    onClick={async () => {
                      const confirmed = window.confirm(
                        'Are you sure you want to delete this task?'
                      )

                      if (!confirmed) return

                      const { error } = await supabase
                        .from('tasks')
                        .delete()
                        .eq('id', task.id)

                      if (error) {
                        alert(error.message)
                        return
                      }

                      setTasks((prevTasks) =>
                        prevTasks.filter((item) => item.id !== task.id)
                      )
                    }}
                  >
                    Delete
                  </button>


                </div>
              ))
            )}
          </div>

        </main>
      </div>
    </div>
  )
}

export default App
