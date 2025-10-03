'use client'

import { useState, useEffect } from 'react'

export default function Home() {
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [selectedView, setSelectedView] = useState('inbox')
  const [draggedTask, setDraggedTask] = useState(null)
  
  // Form states
  const [taskInput, setTaskInput] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [dueDate, setDueDate] = useState('')
  const [category, setCategory] = useState('')
  const [notes, setNotes] = useState('')
  const [selectedProject, setSelectedProject] = useState('')
  const [taskType, setTaskType] = useState('Single')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [sortBy, setSortBy] = useState('manual')
  
  // Project form
  const [projectInput, setProjectInput] = useState('')
  const [showProjectForm, setShowProjectForm] = useState(false)

  // Subtask input
  const [addingSubtaskTo, setAddingSubtaskTo] = useState(null)
  const [subtaskInput, setSubtaskInput] = useState('')

  // Undo functionality
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)

  const existingCategories = [...new Set(tasks.map(t => t.category).filter(c => c))]

  const suggestions = existingCategories.filter(cat => 
    cat.toLowerCase().includes(category.toLowerCase()) && cat.toLowerCase() !== category.toLowerCase()
  )

  const saveToHistory = () => {
    const newHistory = history.slice(0, historyIndex + 1)
    newHistory.push({ tasks: [...tasks], projects: [...projects] })
    setHistory(newHistory)
    setHistoryIndex(newHistory.length - 1)
  }

  const undo = () => {
    if (historyIndex > 0) {
      const previousState = history[historyIndex - 1]
      setTasks(previousState.tasks)
      setProjects(previousState.projects)
      setHistoryIndex(historyIndex - 1)
    }
  }

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [historyIndex, history])

  const addProject = () => {
    if (projectInput.trim() === '') return
    saveToHistory()
    const newProject = {
      id: Date.now(),
      name: projectInput.trim(),
      color: '#4A90E2',
      type: 'Parallel'
    }
    setProjects([...projects, newProject])
    setProjectInput('')
    setShowProjectForm(false)
  }

  const deleteProject = (id) => {
    saveToHistory()
    setProjects(projects.filter(p => p.id !== id))
    setTasks(tasks.map(t => t.projectId === id ? {...t, projectId: null} : t))
  }

  const updateProjectType = (id, type) => {
    saveToHistory()
    setProjects(projects.map(p => p.id === id ? {...p, type} : p))
  }

  const addTask = () => {
    if (taskInput.trim() === '') return
    saveToHistory()
    
    let maxOrder = 0
    if (selectedView === 'inbox') {
      const inboxTasks = tasks.filter(t => !t.projectId && !t.parentId)
      maxOrder = inboxTasks.length > 0 ? Math.max(...inboxTasks.map(t => t.order || 0)) : 0
    } else if (selectedView.startsWith('project-')) {
      const projectId = Number(selectedView.replace('project-', ''))
      const projectTasks = tasks.filter(t => t.projectId === projectId && !t.parentId)
      maxOrder = projectTasks.length > 0 ? Math.max(...projectTasks.map(t => t.order || 0)) : 0
    }
    
    const newTask = {
      id: Date.now(),
      title: taskInput,
      priority: priority,
      completed: false,
      dueDate: dueDate,
      category: category.trim(),
      notes: notes.trim(),
      showNotes: false,
      projectId: selectedProject ? Number(selectedProject) : null,
      type: taskType,
      subtasks: [],
      parentId: null,
      order: maxOrder + 1
    }
    setTasks([...tasks, newTask])
    setTaskInput('')
    setDueDate('')
    setCategory('')
    setNotes('')
    setTaskType('Single')
  }

  const addSubtask = (parentId) => {
    if (subtaskInput.trim() === '') return
    saveToHistory()
    
    const siblings = tasks.filter(t => t.parentId === parentId)
    const maxOrder = siblings.length > 0 ? Math.max(...siblings.map(t => t.order || 0)) : 0
    
    const newSubtask = {
      id: Date.now(),
      title: subtaskInput,
      priority: 'Medium',
      completed: false,
      dueDate: '',
      category: '',
      notes: '',
      showNotes: false,
      projectId: tasks.find(t => t.id === parentId)?.projectId || null,
      type: 'Single',
      subtasks: [],
      parentId: parentId,
      order: maxOrder + 1
    }
    setTasks([...tasks, newSubtask])
    setSubtaskInput('')
    setAddingSubtaskTo(null)
  }

  const isTaskBlocked = (task) => {
    if (task.projectId && !task.parentId) {
      const project = projects.find(p => p.id === task.projectId)
      if (project && project.type === 'Sequential') {
        const projectTasks = tasks
          .filter(t => t.projectId === task.projectId && !t.parentId)
          .sort((a, b) => (a.order || 0) - (b.order || 0))
        
        const taskIndex = projectTasks.findIndex(t => t.id === task.id)
        return projectTasks.slice(0, taskIndex).some(t => !t.completed)
      }
    }
    
    if (task.parentId) {
      const parent = tasks.find(t => t.id === task.parentId)
      if (parent && parent.type === 'Sequential') {
        const siblings = tasks
          .filter(t => t.parentId === task.parentId)
          .sort((a, b) => (a.order || 0) - (b.order || 0))
        
        const taskIndex = siblings.findIndex(t => t.id === task.id)
        return siblings.slice(0, taskIndex).some(t => !t.completed)
      }
    }
    
    return false
  }

  const toggleComplete = (id) => {
    const task = tasks.find(t => t.id === id)
    
    if (!task.completed && isTaskBlocked(task)) {
      alert('Complete previous tasks first in this sequential list')
      return
    }
    
    saveToHistory()
    setTasks(tasks.map(t =>
      t.id === id ? { ...t, completed: !t.completed } : t
    ))
  }

  const toggleNotes = (id) => {
    setTasks(tasks.map(task =>
      task.id === id ? { ...task, showNotes: !task.showNotes } : task
    ))
  }

  const toggleExpanded = (id) => {
    setTasks(tasks.map(task =>
      task.id === id ? { ...task, expanded: !task.expanded } : task
    ))
  }

  const deleteTask = (id) => {
    saveToHistory()
    const subtaskIds = tasks.filter(t => t.parentId === id).map(t => t.id)
    setTasks(tasks.filter(task => task.id !== id && !subtaskIds.includes(task.id)))
  }

  const handleDragStart = (e, task) => {
    setDraggedTask(task)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDropOnProject = (e, projectId) => {
    e.preventDefault()
    e.stopPropagation()
    
    console.log('Drop on project:', projectId, 'Dragged task:', draggedTask)
    
    if (!draggedTask) {
      console.log('No dragged task')
      return
    }
    
    if (draggedTask.parentId) {
      alert('Cannot move subtasks to a different project')
      setDraggedTask(null)
      return
    }

    console.log('Moving task to project', projectId)
    saveToHistory()
    setTasks(prevTasks => prevTasks.map(t => 
      t.id === draggedTask.id ? { ...t, projectId: projectId } : t
    ))
    setDraggedTask(null)
  }

  const handleDrop = (e, targetTask, targetSection = null) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!draggedTask || draggedTask.id === targetTask.id) {
      setDraggedTask(null)
      return
    }

    // Allow moving between projects if not a subtask
    if (draggedTask.parentId !== targetTask.parentId) {
      if (draggedTask.parentId || targetTask.parentId) {
        alert('Cannot move subtasks between tasks')
        setDraggedTask(null)
        return
      }
    }

    // Moving to different project
    if (draggedTask.projectId !== targetTask.projectId) {
      saveToHistory()
      setTasks(prevTasks => prevTasks.map(t => 
        t.id === draggedTask.id ? { ...t, projectId: targetTask.projectId } : t
      ))
      setDraggedTask(null)
      return
    }

    // Reordering within same context - separate by task type
    const isSameType = draggedTask.type === targetTask.type || 
                       (draggedTask.type === 'Single' && targetTask.type === 'Single')
    
    if (!isSameType) {
      alert('Can only reorder tasks within the same type (Sequential/Parallel/Single)')
      setDraggedTask(null)
      return
    }

    // Get tasks in the same section (same type within project/parent)
    const contextTasks = tasks
      .filter(t => 
        t.projectId === targetTask.projectId && 
        t.parentId === targetTask.parentId &&
        (t.type === targetTask.type || (t.type === 'Single' && targetTask.type === 'Single'))
      )
      .sort((a, b) => (a.order || 0) - (b.order || 0))

    const draggedIndex = contextTasks.findIndex(t => t.id === draggedTask.id)
    const targetIndex = contextTasks.findIndex(t => t.id === targetTask.id)

    if (draggedIndex === -1 || targetIndex === -1) {
      setDraggedTask(null)
      return
    }

    const reordered = [...contextTasks]
    const [removed] = reordered.splice(draggedIndex, 1)
    reordered.splice(targetIndex, 0, removed)

    const updatedTasks = reordered.map((task, index) => ({
      ...task,
      order: index + 1
    }))

    saveToHistory()
    setTasks(prevTasks => prevTasks.map(t => {
      const updated = updatedTasks.find(ut => ut.id === t.id)
      return updated || t
    }))

    setDraggedTask(null)
  }

  const getSortedTasks = (taskList) => {
    const tasksCopy = [...taskList]
    
    switch(sortBy) {
      case 'priority':
        const priorityOrder = { 'High': 1, 'Medium': 2, 'Low': 3 }
        return tasksCopy.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
      case 'dueDate':
        return tasksCopy.sort((a, b) => {
          if (!a.dueDate) return 1
          if (!b.dueDate) return -1
          return new Date(a.dueDate) - new Date(b.dueDate)
        })
      case 'category':
        return tasksCopy.sort((a, b) => (a.category || '').localeCompare(b.category || ''))
      case 'completion':
        return tasksCopy.sort((a, b) => a.completed - b.completed)
      case 'manual':
      default:
        return tasksCopy.sort((a, b) => (a.order || 0) - (b.order || 0))
    }
  }

  useEffect(() => {
    const savedTasks = localStorage.getItem('tasks')
    const savedProjects = localStorage.getItem('projects')
    if (savedTasks) {
      setTasks(JSON.parse(savedTasks))
    }
    if (savedProjects) {
      setProjects(JSON.parse(savedProjects))
    }
    setIsLoaded(true)
  }, [])

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('tasks', JSON.stringify(tasks))
      localStorage.setItem('projects', JSON.stringify(projects))
    }
  }, [tasks, projects, isLoaded])

  const getDisplayTasks = () => {
    let tasksToDisplay = []
    
    if (selectedView === 'inbox') {
      tasksToDisplay = tasks.filter(t => !t.projectId && !t.parentId)
    } else if (selectedView.startsWith('project-')) {
      const projectId = Number(selectedView.replace('project-', ''))
      tasksToDisplay = tasks.filter(t => t.projectId === projectId && !t.parentId)
    } else if (selectedView === 'today') {
      const today = new Date().toISOString().split('T')[0]
      tasksToDisplay = tasks.filter(t => t.dueDate === today && !t.parentId)
    } else if (selectedView === 'upcoming') {
      const today = new Date().toISOString().split('T')[0]
      tasksToDisplay = tasks.filter(t => t.dueDate && t.dueDate > today && !t.parentId)
    } else {
      tasksToDisplay = tasks.filter(t => !t.parentId)
    }

    // Separate by type: Sequential and Parallel tasks go to their sections, Single tasks are considered Parallel
    const parallelTasks = tasksToDisplay.filter(t => t.type === 'Parallel' || t.type === 'Single')
    const sequentialTasks = tasksToDisplay.filter(t => t.type === 'Sequential')

    return {
      parallel: getSortedTasks(parallelTasks),
      sequential: getSortedTasks(sequentialTasks)
    }
  }

  const displayTaskGroups = getDisplayTasks()
  const hasParallel = displayTaskGroups.parallel.length > 0
  const hasSequential = displayTaskGroups.sequential.length > 0
  const currentProject = selectedView.startsWith('project-') 
    ? projects.find(p => p.id === Number(selectedView.replace('project-', '')))
    : null

  return (
    <div className="flex h-screen bg-white">
      <div className="w-64 bg-gray-50 border-r border-gray-200 flex flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-gray-800">Tasks</h1>
        </div>

        <nav className="flex-1 px-3">
          <div className="mb-6">
            <button
              onClick={() => setSelectedView('inbox')}
              className={`w-full text-left px-3 py-2 rounded-md mb-1 flex items-center gap-3 ${
                selectedView === 'inbox' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
              }`}
              title="Tasks without a project"
            >
              <span className="text-lg">📥</span>
              <span className="font-medium">Inbox</span>
              <span className="ml-auto text-sm text-gray-500">
                {tasks.filter(t => !t.projectId && !t.parentId).length}
              </span>
            </button>

            <button
              onClick={() => setSelectedView('today')}
              className={`w-full text-left px-3 py-2 rounded-md mb-1 flex items-center gap-3 ${
                selectedView === 'today' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
              }`}
              title="Tasks due today"
            >
              <span className="text-lg">📅</span>
              <span className="font-medium">Today</span>
              <span className="ml-auto text-sm text-gray-500">
                {tasks.filter(t => t.dueDate === new Date().toISOString().split('T')[0] && !t.parentId).length}
              </span>
            </button>

            <button
              onClick={() => setSelectedView('upcoming')}
              className={`w-full text-left px-3 py-2 rounded-md flex items-center gap-3 ${
                selectedView === 'upcoming' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
              }`}
              title="Tasks due in the future"
            >
              <span className="text-lg">📆</span>
              <span className="font-medium">Upcoming</span>
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between px-3 mb-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Projects</h3>
              <button
                onClick={() => setShowProjectForm(!showProjectForm)}
                className="text-gray-400 hover:text-gray-600"
                title="Create new project"
              >
                +
              </button>
            </div>

            {showProjectForm && (
              <div className="mb-2 px-3">
                <input
                  type="text"
                  value={projectInput}
                  onChange={(e) => setProjectInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addProject()}
                  onBlur={() => {
                    if (projectInput.trim()) addProject()
                    setShowProjectForm(false)
                  }}
                  placeholder="New project..."
                  className="w-full px-2 py-1 text-sm border border-blue-300 rounded focus:outline-none focus:border-blue-500"
                  autoFocus
                />
              </div>
            )}

            <div className="space-y-1">
              {projects.map(project => (
                <div key={project.id}>
                  <div
                    className={`group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer ${
                      selectedView === `project-${project.id}` ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                    } ${draggedTask && !draggedTask.parentId ? 'border-2 border-dashed border-transparent hover:border-blue-400' : ''}`}
                    onClick={() => setSelectedView(`project-${project.id}`)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDropOnProject(e, project.id)}
                    title={draggedTask && !draggedTask.parentId ? 'Drop task here to move to this project' : ''}
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                      <span className="font-medium text-sm">{project.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">
                        {tasks.filter(t => t.projectId === project.id && !t.parentId).length}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteProject(project.id)
                        }}
                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500"
                        title="Delete project"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  
                  {selectedView === `project-${project.id}` && (
                    <div className="px-6 py-1">
                      <select
                        value={project.type}
                        onChange={(e) => updateProjectType(project.id, e.target.value)}
                        className="w-full text-xs px-2 py-1 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                        onClick={(e) => e.stopPropagation()}
                        title="Parallel: tasks can be done in any order. Sequential: tasks must be completed in order"
                      >
                        <option value="Parallel">Parallel</option>
                        <option value="Sequential">Sequential</option>
                      </select>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </nav>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b border-gray-200 bg-white px-8 py-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-3xl font-bold text-gray-800">
              {selectedView === 'inbox' && 'Inbox'}
              {selectedView === 'today' && 'Today'}
              {selectedView === 'upcoming' && 'Upcoming'}
              {currentProject && currentProject.name}
            </h2>
            {currentProject && (
              <span className="text-sm px-3 py-1 bg-gray-100 text-gray-600 rounded-full">
                {currentProject.type}
              </span>
            )}
          </div>
          
          <div className="mt-4">
            <input
              type="text"
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  addTask()
                }
              }}
              placeholder="+ New To-Do"
              className="w-full px-4 py-3 bg-gray-50 rounded-lg border border-transparent hover:border-gray-300 focus:border-blue-500 focus:bg-white focus:outline-none transition-all"
              title="Press Enter to add task, or type to show more options"
            />
          </div>
        </div>

        {taskInput && (
          <div className="border-b border-gray-200 bg-gray-50 px-8 py-4">
            <div className="grid grid-cols-4 gap-4 mb-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Task Type</label>
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
                  title="Single: standalone task. Parallel: subtasks can be done in any order. Sequential: subtasks must be completed in order"
                >
                  <option>Single</option>
                  <option>Parallel</option>
                  <option>Sequential</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Project</label>
                <select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
                >
                  <option value="">None</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </div>
            </div>

            <div className="mb-3">
              <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
              <div className="relative">
                <input
                  type="text"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value)
                    setShowSuggestions(true)
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="e.g., Work, Personal"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
                />
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute z-10 w-full bg-white border border-gray-300 rounded-md mt-1 shadow-lg max-h-40 overflow-y-auto">
                    {suggestions.map((suggestion, index) => (
                      <div
                        key={index}
                        onClick={() => {
                          setCategory(suggestion)
                          setShowSuggestions(false)
                        }}
                        className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer"
                      >
                        {suggestion}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 resize-none"
                rows="2"
              />
            </div>

            <div className="flex justify-end gap-2 mt-3">
              <button
                onClick={() => {
                  setTaskInput('')
                  setNotes('')
                  setCategory('')
                  setDueDate('')
                  setTaskType('Single')
                }}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={addTask}
                className="px-4 py-2 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600"
              >
                Add
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-8 py-4">
          {!hasParallel && !hasSequential ? (
            <div className="text-center py-12">
              <p className="text-gray-400 text-lg">No tasks</p>
            </div>
          ) : (
            <div className="space-y-6">
              {hasParallel && (
                <div>
                  {hasSequential && (
                    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                      Parallel Tasks
                    </h3>
                  )}
                  <div className="space-y-1">
                    {displayTaskGroups.parallel.map(task => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        tasks={tasks}
                        toggleComplete={toggleComplete}
                        toggleNotes={toggleNotes}
                        toggleExpanded={toggleExpanded}
                        deleteTask={deleteTask}
                        setTasks={setTasks}
                        projects={projects}
                        addingSubtaskTo={addingSubtaskTo}
                        setAddingSubtaskTo={setAddingSubtaskTo}
                        subtaskInput={subtaskInput}
                        setSubtaskInput={setSubtaskInput}
                        addSubtask={addSubtask}
                        isTaskBlocked={isTaskBlocked}
                        handleDragStart={handleDragStart}
                        handleDragOver={handleDragOver}
                        handleDrop={handleDrop}
                        draggedTask={draggedTask}
                      />
                    ))}
                  </div>
                </div>
              )}

              {hasSequential && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                    Sequential Tasks
                  </h3>
                  <div className="space-y-1">
                    {displayTaskGroups.sequential.map(task => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        tasks={tasks}
                        toggleComplete={toggleComplete}
                        toggleNotes={toggleNotes}
                        toggleExpanded={toggleExpanded}
                        deleteTask={deleteTask}
                        setTasks={setTasks}
                        projects={projects}
                        addingSubtaskTo={addingSubtaskTo}
                        setAddingSubtaskTo={setAddingSubtaskTo}
                        subtaskInput={subtaskInput}
                        setSubtaskInput={setSubtaskInput}
                        addSubtask={addSubtask}
                        isTaskBlocked={isTaskBlocked}
                        handleDragStart={handleDragStart}
                        handleDragOver={handleDragOver}
                        handleDrop={handleDrop}
                        draggedTask={draggedTask}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function TaskCard({ 
  task, 
  tasks, 
  toggleComplete, 
  toggleNotes, 
  toggleExpanded,
  deleteTask, 
  setTasks, 
  projects,
  addingSubtaskTo,
  setAddingSubtaskTo,
  subtaskInput,
  setSubtaskInput,
  addSubtask,
  isTaskBlocked,
  handleDragStart,
  handleDragOver,
  handleDrop,
  draggedTask
}) {
  const taskProject = projects.find(p => p.id === task.projectId)
  const subtasks = tasks.filter(t => t.parentId === task.id).sort((a, b) => (a.order || 0) - (b.order || 0))
  const hasSubtasks = subtasks.length > 0 || task.type === 'Sequential' || task.type === 'Parallel'
  const blocked = isTaskBlocked(task)
  
  return (
    <div 
      className={`group ${draggedTask?.id === task.id ? 'opacity-30' : ''}`}
      draggable={!blocked}
      onDragStart={(e) => !blocked && handleDragStart(e, task)}
      onDragOver={handleDragOver}
      onDrop={(e) => handleDrop(e, task)}
    >
      <div className={`flex items-start gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors ${
        blocked ? 'opacity-50' : 'cursor-move'
      }`}>
        {hasSubtasks && (
          <button
            onClick={() => toggleExpanded(task.id)}
            className="mt-1 text-gray-400 hover:text-gray-600"
            title={task.expanded ? "Collapse subtasks" : "Expand subtasks"}
          >
            {task.expanded ? '▼' : '▶'}
          </button>
        )}
        
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => toggleComplete(task.id)}
          disabled={blocked}
          className={`mt-1 w-5 h-5 rounded-full border-2 border-gray-300 ${
            blocked ? 'cursor-not-allowed' : 'cursor-pointer'
          } checked:bg-blue-500 checked:border-blue-500`}
          title={blocked ? "Complete previous tasks first" : "Mark as complete"}
        />

        <div className="flex-1 min-w-0">
          {task.editing ? (
            <input
              type="text"
              value={task.title}
              onChange={(e) => {
                setTasks(tasks.map(t =>
                  t.id === task.id ? { ...t, title: e.target.value } : t
                ))
              }}
              onBlur={() => {
                setTasks(tasks.map(t =>
                  t.id === task.id ? { ...t, editing: false } : t
                ))
              }}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  setTasks(tasks.map(t =>
                    t.id === task.id ? { ...t, editing: false } : t
                  ))
                }
              }}
              className="w-full px-2 py-1 border border-blue-500 rounded focus:outline-none"
              autoFocus
              title="Press Enter to save, or click outside to cancel"
            />
          ) : (
            <p
              className={`cursor-pointer text-base ${
                task.completed ? 'line-through text-gray-400' : blocked ? 'text-gray-400' : 'text-gray-800'
              }`}
              onClick={() => {
                if (!blocked) {
                  setTasks(tasks.map(t =>
                    t.id === task.id ? { ...t, editing: true } : t
                  ))
                }
              }}
              title="Click to edit task name"
            >
              {task.title}
              {blocked && <span className="ml-2 text-xs text-gray-500">🔒 Blocked</span>}
            </p>
          )}

          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {task.type !== 'Single' && (
              <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                {task.type}
              </span>
            )}
            {task.dueDate && (
              <span className="text-xs text-gray-500">
                📅 {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
            )}
            {taskProject && (
              <span className="text-xs text-blue-600">
                • {taskProject.name}
              </span>
            )}
            {task.category && (
              <span className="text-xs px-2 py-0.5 bg-purple-100 text-purple-700 rounded">
                {task.category}
              </span>
            )}
            {task.priority === 'High' && (
              <span className="text-xs text-red-500">! High</span>
            )}
            {task.notes && (
              <button
                onClick={() => toggleNotes(task.id)}
                className="text-xs text-gray-500 hover:text-gray-700"
                title={task.showNotes ? "Hide notes" : "Show notes"}
              >
                💬 {task.showNotes ? 'Hide' : 'Notes'}
              </button>
            )}
            {hasSubtasks && (
              <button
                onClick={() => setAddingSubtaskTo(task.id)}
                className="text-xs text-blue-500 hover:text-blue-700"
                title="Add a subtask to this task"
              >
                + Add subtask
              </button>
            )}
          </div>

          {task.showNotes && task.notes && (
            <div className="mt-2 p-3 bg-gray-50 rounded text-sm text-gray-600">
              {task.notes}
            </div>
          )}

          {task.expanded && (
            <div className="mt-2 ml-4 space-y-1">
              {subtasks.map((subtask) => {
                const subtaskBlocked = isTaskBlocked(subtask)
                return (
                  <div 
                    key={subtask.id} 
                    className={`flex items-start gap-2 py-2 ${subtaskBlocked ? 'opacity-50' : ''} ${draggedTask?.id === subtask.id ? 'opacity-30' : ''}`}
                    draggable={!subtaskBlocked}
                    onDragStart={(e) => !subtaskBlocked && handleDragStart(e, subtask)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, subtask)}
                  >
                    <input
                      type="checkbox"
                      checked={subtask.completed}
                      onChange={() => toggleComplete(subtask.id)}
                      disabled={subtaskBlocked}
                      className={`mt-0.5 w-4 h-4 rounded border-2 border-gray-300 ${
                        subtaskBlocked ? 'cursor-not-allowed' : 'cursor-pointer'
                      } checked:bg-blue-500 checked:border-blue-500`}
                    />
                    <p className={`text-sm flex-1 ${
                      subtask.completed ? 'line-through text-gray-400' : subtaskBlocked ? 'text-gray-400' : 'text-gray-700'
                    }`}>
                      {subtask.title}
                      {subtaskBlocked && <span className="ml-2 text-xs">🔒</span>}
                    </p>
                    <button
                      onClick={() => deleteTask(subtask.id)}
                      className="text-gray-400 hover:text-red-500 text-xs"
                      title="Delete subtask"
                    >
                      ×
                    </button>
                  </div>
                )
              })}
              
              {addingSubtaskTo === task.id && (
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={subtaskInput}
                    onChange={(e) => setSubtaskInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        addSubtask(task.id)
                      }
                    }}
                    onBlur={() => {
                      if (subtaskInput.trim()) {
                        addSubtask(task.id)
                      } else {
                        setAddingSubtaskTo(null)
                      }
                    }}
                    placeholder="New subtask..."
                    className="flex-1 px-2 py-1 text-sm border border-blue-300 rounded focus:outline-none focus:border-blue-500"
                    autoFocus
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <button
          onClick={() => deleteTask(task.id)}
          className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-opacity"
          title="Delete task"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}