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

// Builds the list item for one Task. Later tickets add the Done checkbox
// before the text and the Edit and Delete buttons in the actions.
function renderTask(task) {
  const item = document.createElement("li");
  item.className = "task";
  item.dataset.taskId = String(task.id);

  const text = document.createElement("span");
  text.className = "task-text";
  text.textContent = task.text;

  const actions = document.createElement("div");
  actions.className = "task-actions";

  item.append(text, actions);
  return item;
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
