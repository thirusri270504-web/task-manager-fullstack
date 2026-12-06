
import React, { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:8080/api/tasks";

function App() {
  const [tasks, setTasks] = useState([]);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [status, setStatus] = useState("To Do");
  const [dueDate, setDueDate] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
const [filterStatus, setFilterStatus] = useState("All");
const [filterPriority, setFilterPriority] = useState("All");
const [sortOption, setSortOption] = useState("newest");

  const fetchTasks = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      setTasks(data);
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const addTask = async (e) => {
    e.preventDefault();

    const task = { title, description, status, priority , dueDate, };

    try {
      const response = await fetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(task),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to save task");
      }

      resetForm();
      fetchTasks();
    } catch (error) {
      console.error("Error saving task:", error);
    }
  };

  const [viewTask, setViewTask] = useState(null);

  const editTask = (task) => {
    setEditingId(task.id);
    setTitle(task.title);
    setDescription(task.description || "");
    setStatus(task.status);
    setPriority(task.priority);
    setDueDate(task.dueDate || "");
  };


  const updateTaskStatus = async () => {
  try {
    const response = await fetch(`${API_URL}/${viewTask.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(viewTask),
    });

    if (!response.ok) {
      throw new Error("Failed to update task status");
    }

    await fetchTasks();
    setViewTask(null);

  } catch (error) {
    console.error("Error updating task status:", error);
  }
};


  const totalTasks = tasks.length;

const completedTasks = tasks.filter(
  (task) => task.status === "Done"
).length;

const pendingTasks = tasks.filter(
  (task) => task.status === "To Do"
).length;

const inProgressTasks = tasks.filter(
  (task) => task.status === "In Progress"
).length;

const completionPercentage =
  totalTasks === 0
    ? 0
    : Math.round((completedTasks / totalTasks) * 100);


const filteredTasks = tasks.filter((task) => {
  const matchesSearch = task.title
    .toLowerCase()
    .includes(searchTerm.toLowerCase());

  const matchesStatus =
    filterStatus === "All" || task.status === filterStatus;

  const matchesPriority =
    filterPriority === "All" || task.priority === filterPriority;

  return matchesSearch && matchesStatus && matchesPriority;
});

// Sorting Logic
const sortedTasks = [...filteredTasks].sort((a, b) => {
  if (sortOption === "newest") {
    return b.id - a.id;
  }

  if (sortOption === "oldest") {
    return a.id - b.id;
  }

  if (sortOption === "dueDate") {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return new Date(a.dueDate) - new Date(b.dueDate);
  }

  if (sortOption === "priority") {
    const priorityOrder = {
      High: 3,
      Medium: 2,
      Low: 1,
    };

    return priorityOrder[b.priority] - priorityOrder[a.priority];
  }

  return 0;
});




  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPriority("Medium");
    setStatus("To Do");
    setEditingId(null);
    setDueDate("");
  };


  const exportTasks = () => {
  const headers = [
    "ID",
    "Title",
    "Description",
    "Status",
    "Priority",
    "Due Date",
  ];




  const rows = tasks.map((task) => [
    task.id,
    task.title,
    task.description || "",
    task.status,
    task.priority,
    task.dueDate || "",
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "my-tasks.csv";
  link.click();

  URL.revokeObjectURL(url);
};


  const importTasks = async (e) => {
  const file = e.target.files[0];

  if (file && !file.name.toLowerCase().endsWith(".csv")) {
  alert("Please upload only CSV files!");
  e.target.value = "";
  return;
}

  if (!file) return;

  const text = await file.text();

  const lines = text.split(/\r?\n/).filter((line) => line.trim());

if (lines.length <= 1) {
  alert("CSV file is empty or has no task records!");
  e.target.value = "";
  return;
}

  const importedTasks = lines.slice(1).map((line) => {
    const values = line.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g);

    const columns = values.map((value) =>
      value.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"')
    );

    return {
      title: columns[1],
      description: columns[2],
      status: columns[3] || "To Do",
      priority: columns[4] || "Medium",
      dueDate: columns[5] || null,
    };
  });

  let importedCount = 0;

  try {
    for (const task of importedTasks) {
      const normalizedTitle = task.title.trim().toLowerCase();

if (!normalizedTitle || tasks.some(
  (existingTask) =>
    existingTask.title.trim().toLowerCase() === normalizedTitle
)) {
  continue;
}

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(task),
      });

      if (!response.ok) {
        throw new Error("Failed to import task");
      }

      importedCount++;
    }

    await fetchTasks();
    alert(`${importedCount} task(s) imported successfully. Duplicate tasks were skipped.`);
  } catch (error) {
    console.error("Import error:", error);
    alert("Error importing tasks!");
  }

  e.target.value = "";
};

 const deleteTask = async (id) => {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this task?"
  );

  if (!confirmDelete) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error("Failed to delete task");
    }

    setSelectedTasks((previousSelected) =>
  previousSelected.filter((selectedId) => selectedId !== id)
);

    fetchTasks();
  } catch (error) {
    console.error("Error deleting task:", error);
  }
};


const handleTaskSelection = (taskId) => {
  setSelectedTasks((previousSelected) =>
    previousSelected.includes(taskId)
      ? previousSelected.filter((id) => id !== taskId)
      : [...previousSelected, taskId]
  );
};

const deleteSelectedTasks = async () => {
  if (selectedTasks.length === 0) {
    alert("Please select at least one task!");
    return;
  }

  const confirmDelete = window.confirm(
    `Are you sure you want to delete ${selectedTasks.length} selected task(s)?`
  );

  if (!confirmDelete) return;

  try {
    const responses = await Promise.all(
      selectedTasks.map((id) =>
        fetch(`${API_URL}/${id}`, {
          method: "DELETE",
        })
      )
    );

    if (responses.some((response) => !response.ok)) {
      throw new Error("Failed to delete selected tasks");
    }

    setSelectedTasks([]);
    await fetchTasks();

    alert("Selected tasks deleted successfully!");
  } catch (error) {
    console.error("Bulk delete error:", error);
    alert("Error deleting selected tasks!");
  }
};

  return (
    <div className="app">
      <header>
        <h1>Task Manager</h1>
        <p>Organize your work and manage your daily tasks.</p>
      </header>

      <main>


<section className="dashboard">
  <div className="dashboard-card">
    <h3>Total Tasks</h3>
    <h2>{totalTasks}</h2>
  </div>

  <div className="dashboard-card">
    <h3>Completed</h3>
    <h2>{completedTasks}</h2>
  </div>

  <div className="dashboard-card">
    <h3>Pending</h3>
    <h2>{pendingTasks}</h2>
  </div>

  <div className="dashboard-card">
    <h3>In Progress</h3>
    <h2>{inProgressTasks}</h2>
  </div>
</section>


<section className="progress-section">
  <div className="progress-heading">
    <h3>Overall Progress</h3>
    <h3>{completionPercentage}%</h3>
  </div>

  <div className="progress-bar">
    <div
      className="progress-fill"
      style={{ width: `${completionPercentage}%` }}
    ></div>
  </div>

  <p>
    {completedTasks} of {totalTasks} tasks completed
  </p>
</section>


        <section className="task-form">
          <h2>{editingId ? "Edit Task" : "Create New Task"}</h2>

          <form onSubmit={addTask}>
            <input
              type="text"
              placeholder="Task title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <textarea
              placeholder="Task description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option>To Do</option>
              <option>In Progress</option>
              <option>Done</option>
            </select>

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>

            <div>
       <label>Due Date:</label>
      <button
  type="button"
  onClick={deleteSelectedTasks}
  disabled={selectedTasks.length === 0}
>
  Delete Selected ({selectedTasks.length})
</button>

<label>
  <input
    type="checkbox"
    checked={tasks.length > 0 && selectedTasks.length === tasks.length}
    onChange={(e) =>
      setSelectedTasks(
        e.target.checked ? tasks.map((task) => task.id) : []
      )
    }
  />
  Select All Tasks
</label>

      <input
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        />
      </div>  

            <button type="submit">
              {editingId ? "Update Task" : "Add Task"}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </form>
        </section>

        <section className="task-list">
         <h2>My Tasks ({filteredTasks.length})</h2>

         <button type="button" onClick={exportTasks}>
  Export Tasks to CSV
</button>

<label className="import-button">
  Import Tasks from CSV
 <input
  type="file"
  accept=".csv"
  onChange={importTasks}
/>
</label>

          
<div className="filters">
  <input
    type="text"
    placeholder="Search tasks..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
  />

  <select
    value={filterStatus}
    onChange={(e) => setFilterStatus(e.target.value)}
  >
    <option value="All">All Status</option>
    <option value="To Do">To Do</option>
    <option value="In Progress">In Progress</option>
    <option value="Done">Done</option>
  </select>

  <button
  type="button"
  onClick={() => {
    setSearchTerm("");
    setFilterStatus("All");
    setFilterPriority("All");
  }}
>
  Clear Filters
</button>

 <select
  value={sortOption}
  onChange={(e) => setSortOption(e.target.value)}
>
  <option value="newest">Newest First</option>
  <option value="oldest">Oldest First</option>
  <option value="dueDate">Due Date - Earliest First</option>
  <option value="priority">Priority - High to Low</option>
</select>
</div>


       {filteredTasks.length === 0 ? (
  <p>No matching tasks found!</p>
) : (
  sortedTasks.map((task) => (
    <div className="task-card" key={task.id}>
      
    <input
  type="checkbox"
  checked={selectedTasks.includes(task.id)}
  onChange={() => handleTaskSelection(task.id)}
/>
      <h3>{task.title}</h3>
      <p>{task.description}</p>
    <p>
  Status: <span className={`status-badge ${task.status.toLowerCase().replace(" ", "-")}`}>
    {task.status}
  </span>
</p>




<p>
  Due Date: {task.dueDate || "Not set"}
  {task.dueDate &&
  new Date(task.dueDate) < new Date(new Date().toDateString()) &&
  task.status !== "Done" && (
    <span className="overdue-badge">Overdue</span>
  )}
</p>

<p>
  Priority: <span className={`priority-badge ${task.priority.toLowerCase()}`}>
    {task.priority}
  </span>
</p>

      <button onClick={() => setViewTask(task)}>
  View Details
</button>

      <button onClick={() => editTask(task)}>
        Edit
      </button>

      <button onClick={() => deleteTask(task.id)}>
        Delete
      </button>
    </div>
  ))
)}


{viewTask && (
  <div className="task-modal">
    <div className="task-modal-content">
      <h2>Task Details</h2>

      <h3>{viewTask.title}</h3>

      <p>Description: {viewTask.description || "No description"}</p>
      

    <div>
  <label>Status: </label>
  <select
    value={viewTask.status}
    onChange={(e) =>
      setViewTask({
        ...viewTask,
        status: e.target.value,
      })
    }
  >
    <option value="To Do">To Do</option>
    <option value="In Progress">In Progress</option>
    <option value="Done">Done</option>
  </select>
</div>

      <p>Priority: {viewTask.priority}</p>
      <p>Due Date: {viewTask.dueDate || "Not set"}</p>


      <button onClick={updateTaskStatus}>
  Save Status
</button>

      <button onClick={() => setViewTask(null)}>
        Close
      </button>
    </div>
  </div>
)}
        </section>
      </main>
    </div>
  );
}

export default App;
