'use client'

import { useState, useEffect } from 'react'

export default function Home() {
  const [tasks, setTasks] = useState([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [taskInput, setTaskInput] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [dueDate, setDueDate] = useState('')
  const [category, setCategory] = useState('')
  const [notes, setNotes] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [sortBy, setSortBy] = useState('dateAdded')

  // Get unique categories from existing tasks
  const existingCategories = [...new Set(tasks.map(t => t.category).filter(c => c))]

  // Filter suggestions based on input
  const suggestions = existingCategories.filter(cat => 
    cat.toLowerCase().includes(category.toLowerCase()) && cat.toLowerCase() !== category.toLowerCase()
  )

  const addTask = () => {
    if (taskInput.trim() === '') return
    const newTask = {
      id: Date.now(),
      title: taskInput,
      priority: priority,
      completed: false,
      dueDate: dueDate,
      category: category.trim(),
      notes: notes.trim(),
      showNotes: false
    }
    setTasks([...tasks, newTask])
    setTaskInput('')
    setDueDate('')
    setCategory('')
    setNotes('')
  }

  const toggleComplete = (id) => {
    setTasks(tasks.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    ))
  }

  const toggleNotes = (id) => {
    setTasks(tasks.map(task =>
      task.id === id ? { ...task, showNotes: !task.showNotes } : task
    ))
  }

  const deleteTask = (id) => {
    setTasks(tasks.filter(task => task.id !== id))
  }

  // Sort tasks
  const getSortedTasks = () => {
    const tasksCopy = [...tasks]
    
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
      
      case 'dateAdded':
      default:
        return tasksCopy.sort((a, b) => b.id - a.id)
    }
  }

  useEffect(() => {
    const saved = localStorage.getItem('tasks')
    if (saved) {
      setTasks(JSON.parse(saved))
    }
    setIsLoaded(true)
  }, [])

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('tasks', JSON.stringify(tasks))
    }
  }, [tasks, isLoaded])

  const sortedTasks = getSortedTasks()

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-8 text-gray-800">Task Manager</h1>
        
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <input 
            type="text" 
            value={taskInput} 
            onChange={(e) => setTaskInput(e.target.value)} 
            onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && addTask()} 
            placeholder="Enter a new task..." 
            className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4" 
          />
          
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add notes (optional)..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4 resize-none"
            rows="3"
          />
          
          <input 
            type="date" 
            value={dueDate} 
            onChange={(e) => setDueDate(e.target.value)} 
            className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4" 
          />
          
          <div className="flex gap-4 items-start">
            <div className="relative flex-1">
              <input
                type="text"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value)
                  setShowSuggestions(true)
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Category (e.g., Work, Personal)"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
              
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg mt-1 shadow-lg">
                  {suggestions.map((suggestion, index) => (
                    <div
                      key={index}
                      onClick={() => {
                        setCategory(suggestion)
                        setShowSuggestions(false)
                      }}
                      className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    >
                      {suggestion}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <select 
              value={priority} 
              onChange={(e) => setPriority(e.target.value)} 
              className="px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
            
            <button 
              onClick={addTask} 
              className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 font-semibold"
            >
              Add Task
            </button>
          </div>
        </div>

        {/* Sort Controls */}
        <div className="bg-white p-4 rounded-lg shadow-md mb-6">
          <div className="flex items-center gap-4">
            <span className="font-semibold text-gray-700">Sort by:</span>
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="dateAdded">Date Added (Newest)</option>
              <option value="priority">Priority</option>
              <option value="dueDate">Due Date</option>
              <option value="category">Category</option>
              <option value="completion">Completion Status</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {sortedTasks.map(task => (
            <div 
              key={task.id} 
              className="bg-white p-4 rounded-lg shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 flex-1">
                  <input 
                    type="checkbox" 
                    checked={task.completed} 
                    onChange={() => toggleComplete(task.id)} 
                    className="w-5 h-5 cursor-pointer" 
                  />
                  
                  <div className="flex-1">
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
                        className="w-full px-2 py-1 border border-blue-500 rounded"
                        autoFocus
                      />
                    ) : (
                      <p
                        className={task.completed ? 'line-through text-gray-400 text-lg cursor-pointer' : 'text-gray-800 text-lg cursor-pointer'}
                        onClick={() => {
                          setTasks(tasks.map(t =>
                            t.id === task.id ? { ...t, editing: true } : t
                          ))
                        }}
                      >
                        {task.title}
                      </p>
                    )}
                    
                    <div className="flex gap-2 mt-1 flex-wrap items-center">
                      {task.category && (
                        <span className="text-sm font-semibold text-purple-600 bg-purple-100 px-2 py-1 rounded">
                          {task.category}
                        </span>
                      )}
                      <span className={task.priority === 'High' ? 'text-red-500 text-sm font-semibold' : task.priority === 'Medium' ? 'text-yellow-500 text-sm font-semibold' : 'text-green-500 text-sm font-semibold'}>
                        {task.priority}
                      </span>
                      {task.notes && (
                        <button
                          onClick={() => toggleNotes(task.id)}
                          className="text-sm text-blue-600 hover:text-blue-800 underline"
                        >
                          {task.showNotes ? 'Hide notes' : 'Show notes'}
                        </button>
                      )}
                    </div>
                    
                    {task.dueDate && (
                      <div className="text-sm text-gray-600 mt-1">
                        Due: {new Date(task.dueDate).toLocaleDateString()}
                      </div>
                    )}

                    {task.showNotes && task.notes && (
                      <div className="mt-2 p-3 bg-gray-50 rounded border border-gray-200">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{task.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
                
                <button 
                  onClick={() => deleteTask(task.id)} 
                  className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 ml-4"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        {tasks.length === 0 && (
          <p className="text-center text-gray-500 mt-8">
            No tasks yet. Add one above to get started!
          </p>
        )}
      </div>
    </div>
  )
}