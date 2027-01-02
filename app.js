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

// Changes the text of the Task with the id to the trimmed text. Empty or
// whitespace-only text keeps the Task as it was. Returns whether it changed.
function editTask(id, text) {
  const trimmed = text.trim();
  const task = taskList.find((task) => task.id === id);
  if (!task || trimmed === "") {
    return false;
  }
  task.text = trimmed;
  return true;
}

// Builds the list item for one Task: the Done checkbox, the text, and the
// Edit and Delete actions.
function renderTask(task) {
  const item = document.createElement("li");
  item.className = task.done ? "task task-done" : "task";
  item.dataset.taskId = String(task.id);

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-checkbox";
  checkbox.checked = task.done;
  checkbox.addEventListener("change", () => {
    setTaskDone(task.id, checkbox.checked);
    renderTaskList();
    focusInTask(task.id, ".task-checkbox");
  });

  const text = document.createElement("span");
  text.className = "task-text";
  text.textContent = task.text;

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "task-edit";
  editButton.textContent = "Edit";
  editButton.addEventListener("click", () => {
    startEditing(task, item);
  });

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "task-delete";
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", () => {
    const index = taskList.indexOf(task);
    deleteTask(task.id);
    renderTaskList();
    focusAfterDelete(index);
  });

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(editButton, deleteButton);

  item.append(checkbox, text, actions);
  labelTask(item, task);
  return item;
}

// The checkbox and the buttons carry the Task's text in their accessible
// names, so screen readers can tell the Tasks apart.
function labelTask(item, task) {
  item.querySelector(".task-checkbox").setAttribute("aria-label", `Done: ${task.text}`);
  item.querySelector(".task-edit").setAttribute("aria-label", `Edit ${task.text}`);
  item.querySelector(".task-delete").setAttribute("aria-label", `Delete ${task.text}`);
}

// Turns the Task's text into a text box holding the current text, focused.
// Enter or leaving the box saves; Escape cancels. Only the first of these
// counts: the blur that follows Enter or Escape, when the box goes away,
// does nothing.
//
// Finishing puts the text back in place instead of re-rendering, so a click
// that caused the blur, such as on this Task's Delete button or on another
// Task, still lands on the element it was aimed at. A blur from a press
// saves at once but leaves the box until the press is released, as the
// text can wrap onto more lines than the box and would move the controls
// below the pointer before the click.
function startEditing(task, item) {
  const text = item.querySelector(".task-text");
  if (!text) {
    // Pressing Edit while editing blurred the box, which saved the text:
    // the box is only waiting for the press to be released.
    return;
  }
  const input = document.createElement("input");
  input.type = "text";
  input.className = "task-text-input";
  input.value = task.text;
  input.setAttribute("aria-label", `New text for ${task.text}`);

  let finished = false;
  function finish(save, keepFocus) {
    if (finished) {
      return;
    }
    finished = true;
    if (save && editTask(task.id, input.value)) {
      text.textContent = task.text;
      labelTask(item, task);
    }
    whenPointerReleased(() => input.replaceWith(text));
    if (keepFocus) {
      item.querySelector(".task-edit").focus();
    }
  }

  input.addEventListener("keydown", (event) => {
    if (event.isComposing) {
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      finish(true, true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      finish(false, true);
    }
  });
  input.addEventListener("blur", () => {
    finish(true, false);
  });

  text.replaceWith(input);
  input.focus();
  input.select();
}

// Whether a mouse button, finger or pen is pressed on the page, and what to
// do once it is released and its click has been handled.
let pointerIsDown = false;
const afterPointerRelease = [];

// Runs the callback at once, or, while a press is going on, after its click.
function whenPointerReleased(callback) {
  if (pointerIsDown) {
    afterPointerRelease.push(callback);
  } else {
    callback();
  }
}

// Listening in the capture phase sees the press before the blur it causes.
document.addEventListener("pointerdown", () => {
  pointerIsDown = true;
}, true);

for (const type of ["pointerup", "pointercancel"]) {
  document.addEventListener(type, () => {
    pointerIsDown = false;
    // The click is dispatched right after pointerup, in the same task, so a
    // timeout runs once it has been handled.
    setTimeout(() => {
      for (const callback of afterPointerRelease.splice(0)) {
        callback();
      }
    });
  }, true);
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
