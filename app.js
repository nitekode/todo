"use strict";

// The Task List lives in memory only: reloading the page clears it.
// Each Task is { id, text, done }.
const taskList = [];
let nextTaskId = 1;

const addTaskForm = document.getElementById("add-task-form");
const newTaskText = document.getElementById("new-task-text");
const taskListElement = document.getElementById("task-list");

// Appends a Task with the trimmed text at the bottom of the Task List.
// Returns the new Task, or null when the text is empty or whitespace-only.
function addTask(text) {
  const trimmed = text.trim();
  if (trimmed === "") {
    return null;
  }
  const task = { id: nextTaskId++, text: trimmed, done: false };
  taskList.push(task);
  return task;
}

// Removes the Task with the id from the Task List, if it is there.
function deleteTask(id) {
  const index = taskList.findIndex((task) => task.id === id);
  if (index !== -1) {
    taskList.splice(index, 1);
  }
}

// Marks the Task with the id as Done, or makes it not done again.
function setTaskDone(id, done) {
  const task = taskList.find((task) => task.id === id);
  if (task) {
    task.done = done;
  }
}

// Builds the list item for one Task: the Done checkbox, the text, and the
// actions. A later ticket adds the Edit button to the actions.
function renderTask(task) {
  const item = document.createElement("li");
  item.className = task.done ? "task task-done" : "task";
  item.dataset.taskId = String(task.id);

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-checkbox";
  checkbox.checked = task.done;
  checkbox.setAttribute("aria-label", `Done: ${task.text}`);
  checkbox.addEventListener("change", () => {
    setTaskDone(task.id, checkbox.checked);
    renderTaskList();
    focusInTask(task.id, ".task-checkbox");
  });

  const text = document.createElement("span");
  text.className = "task-text";
  text.textContent = task.text;

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "task-delete";
  deleteButton.textContent = "Delete";
  deleteButton.setAttribute("aria-label", `Delete ${task.text}`);
  deleteButton.addEventListener("click", () => {
    const index = taskList.indexOf(task);
    deleteTask(task.id);
    renderTaskList();
    focusAfterDelete(index);
  });

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(deleteButton);

  item.append(checkbox, text, actions);
  return item;
}

// Re-rendering replaces the Task's elements, so this puts the keyboard
// focus back on the element matching the selector in the Task's new item.
function focusInTask(id, selector) {
  const item = taskListElement.querySelector(`[data-task-id="${id}"]`);
  item?.querySelector(selector)?.focus();
}

// Moves the focus to the Delete button of the Task that took the deleted
// one's place, or of the one above it, or to the text box when the Task
// List is empty, so keyboard users can go on deleting.
function focusAfterDelete(index) {
  const next = taskList[Math.min(index, taskList.length - 1)];
  if (next) {
    focusInTask(next.id, ".task-delete");
  } else {
    newTaskText.focus();
  }
}

function renderTaskList() {
  taskListElement.replaceChildren(...taskList.map(renderTask));
}

addTaskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (addTask(newTaskText.value)) {
    newTaskText.value = "";
    renderTaskList();
  }
  newTaskText.focus();
});

renderTaskList();
