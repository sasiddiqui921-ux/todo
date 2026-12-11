(() => {
  const STORAGE_KEY = "todo.tasks.v1";

  const form = document.getElementById("task-form"); //1
  const input = document.getElementById("task-input");//2
  const priority = document.getElementById("priority");//3
  const dueDate = document.getElementById("due-date");//4
  const list = document.getElementById("task-list");//5
  const empty = document.getElementById("empty");//6
  const summary = document.getElementById("summary");//7
  const search = document.getElementById("search");//8
  const filterButtons = document.querySelectorAll(".filter");//9

  let tasks = load();
  let filter = "all";
  let query = "";
  let editingId = null;

  function load() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      /* storage unavailable; tasks stay in memory */
    }
  }

  function addTask(text, prio, due) {
    tasks.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      text,
      priority: prio,
      due: due || "",
      done: false,
    });
    commit();
  }

  function commit() {
    save();
    render();
  }

  function isOverdue(task) {
    if (!task.due || task.done) return false;
    const today = new Date().toISOString().slice(0, 10);
    return task.due < today;
  }

  function visibleTasks() {
    return tasks.filter((t) => {
      if (filter === "active" && t.done) return false;
      if (filter === "completed" && !t.done) return false;
      return t.text.toLowerCase().includes(query);
    });
  }

  function render() {
    list.innerHTML = "";
    const shown = visibleTasks();

    shown.forEach((task) => {
      const li = document.createElement("li");
      li.className = `task ${task.priority}${task.done ? " done" : ""}`;
      li.dataset.id = task.id;

      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = task.done;
      check.setAttribute("aria-label", "Mark complete");
      check.dataset.action = "toggle";

      const body = document.createElement("div");
      body.className = "body";

      if (editingId === task.id) {
        const edit = document.createElement("input");
        edit.type = "text";
        edit.className = "edit-input";
        edit.value = task.text;
        edit.dataset.role = "edit";
        body.append(edit);
        setTimeout(() => edit.focus(), 0);
      } else {
        const title = document.createElement("div");
        title.className = "title";
        title.textContent = task.text;
        const meta = document.createElement("div");
        meta.className = "meta" + (isOverdue(task) ? " overdue" : "");
        const parts = [task.priority + " priority"];
        if (task.due) parts.push((isOverdue(task) ? "Overdue: " : "Due ") + formatDate(task.due));
        meta.textContent = parts.join(", ");
        body.append(title, meta);
      }

      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(
        makeBtn(editingId === task.id ? "Save" : "Edit", editingId === task.id ? "save" : "edit", "icon"),
        makeBtn("Delete", "delete", "icon delete")
      );

      li.append(check, body, actions);
      list.append(li);
    });

    const remaining = tasks.filter((t) => !t.done).length;
    summary.textContent = tasks.length
      ? `${remaining} of ${tasks.length} tasks left`
      : "Nothing here yet";

    empty.hidden = shown.length > 0;
    if (!shown.length) {
      empty.textContent = tasks.length
        ? "No tasks match this view."
        : "Add your first task above.";
    }
  }

  function makeBtn(label, action, cls) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.className = cls;
    b.dataset.action = action;
    return b;
  }

  function formatDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function finishEdit(li) {
    const field = li.querySelector('[data-role="edit"]');
    const task = tasks.find((t) => t.id === li.dataset.id);
    const text = field ? field.value.trim() : "";
    if (task && text) task.text = text;
    editingId = null;
    commit();
  }

  //form submit (adding a task)
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    addTask(text, priority.value, dueDate.value);
    input.value = "";
    dueDate.value = "";
    input.focus();
  });

  //	click anywhere in the list
  list.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const li = target.closest("li");
    const id = li.dataset.id;
    const action = target.dataset.action;

    if (action === "delete") {
      tasks = tasks.filter((t) => t.id !== id);
      if (editingId === id) editingId = null;
      commit();
    } else if (action === "edit") {
      editingId = id;
      render();
    } else if (action === "save") {
      finishEdit(li);
    }
  });

//checkbox change
  list.addEventListener("change", (e) => {
    if (e.target.dataset.action !== "toggle") return;
    const id = e.target.closest("li").dataset.id;
    const task = tasks.find((t) => t.id === id);
    if (task) task.done = e.target.checked;
    commit();
  });

  //key pressed in the list
  list.addEventListener("keydown", (e) => {
    if (e.target.dataset.role !== "edit") return;
    if (e.key === "Enter") finishEdit(e.target.closest("li"));
    if (e.key === "Escape") {
      editingId = null;
      render();
    }
  });

  //	click on a filter button
  filterButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      filter = btn.dataset.filter;
      filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
      render();
    })
  );

  //	typing in the search box
  search.addEventListener("input", () => {
    query = search.value.trim().toLowerCase();
    render();
  });

  //"Clear completed" and "Clear all"
  document.getElementById("clear-completed").addEventListener("click", () => {
    if (!tasks.some((t) => t.done)) return;
    tasks = tasks.filter((t) => !t.done);
    commit();
  });

  document.getElementById("clear-all").addEventListener("click", () => {
    if (tasks.length && confirm("Delete all tasks? This can't be undone.")) {
      tasks = [];
      commit();
    }
  });

  render();
})();
