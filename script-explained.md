# Understanding `script.js`: a beginner's guide

`script.js` runs a **to-do list app**. This guide has two parts:

- **Part A: line-by-line explanation.** What each piece of code does, top to bottom.
- **Part B: execution flow.** The order the browser actually runs the code, from page load to each user action.

---

## The big idea first

The app keeps **one list of tasks in memory** (the `tasks` array). Whenever something changes (add, delete, edit, tick), it does two things:

1. **Saves** the list to the browser's storage so it's still there after a refresh.
2. **Re-draws** (renders) the whole list on the page from that array.

Most of the code is either *changing `tasks`* or *drawing `tasks`*.

---

# Part A: line-by-line explanation

## Line 1 and line 227: the wrapper

```js
(() => {
  ...
})();
```

This is an **IIFE** (Immediately Invoked Function Expression): a function that's created and run straight away. It keeps all the variables private, so names like `tasks` or `filter` can't clash with other scripts on the page.

---

## Line 2: the storage key

```js
const STORAGE_KEY = "todo.tasks.v1";
```

`localStorage` is a small key/value store inside the browser. This string is the "name" the tasks are saved under. `const` means the variable can't be reassigned.

---

## Lines 4–12: grabbing elements from the HTML

```js
const form = document.getElementById("task-form");
```

`document.getElementById("x")` finds the HTML element with `id="x"`. Each line stores a reference to one part of the page so the script can read or change it later:

| Variable   | What it is on the page                     |
|------------|--------------------------------------------|
| `form`     | the "add task" form                        |
| `input`    | the text box where you type the task       |
| `priority` | the priority dropdown (low/medium/high)    |
| `dueDate`  | the date picker                            |
| `list`     | the `<ul>` where tasks are shown           |
| `empty`    | the message shown when there are no tasks  |
| `summary`  | the text like "3 of 5 tasks left"          |
| `search`   | the search box                             |

Line 12 uses `querySelectorAll(".filter")`, which finds **every** element with `class="filter"` (the All / Active / Completed buttons).

---

## Lines 14–17: the app's "state"

```js
let tasks = load();     // the array of all tasks (loaded from storage)
let filter = "all";     // which filter button is selected
let query = "";         // what's typed in the search box
let editingId = null;   // id of the task being edited (null = none)
```

`let` is used because these values **change** while the app runs. They're the app's memory.

---

## Lines 19–25: `load()`, reading saved tasks

```js
return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
```

- `localStorage.getItem(...)` returns the saved text (or `null` if nothing has been saved).
- `JSON.parse(...)` turns that text back into a real JavaScript array.
- `|| []` means: if the result is empty or `null`, use an empty array instead.
- `try { } catch { }`: if anything goes wrong (for example corrupted data), it returns `[]` instead of crashing.

## Lines 27–33: `save()`, writing tasks

```js
localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
```

`JSON.stringify` turns the array into text, because localStorage can only store strings. The `try/catch` handles cases where storage is blocked (for example some private browsing modes).

---

## Lines 35–44: `addTask()`, creating a new task

```js
tasks.unshift({ id: ..., text, priority: prio, due: due || "", done: false });
commit();
```

- `unshift` adds the new task to the **start** of the array, so the newest shows first.
- Each task is an **object** with five properties.
- **The `id`:** `Date.now().toString(36)` is the current time converted to a short base-36 string, and `Math.random()...slice(2, 6)` adds 4 random characters. Together they make a unique ID such as `"lq8z3k4f2a"`.
- `text,` is shorthand for `text: text`.
- After that it calls `commit()`.

## Lines 46–49: `commit()`

Save, then redraw. Every change ends with this.

---

## Lines 51–55: `isOverdue(task)`

```js
if (!task.due || task.done) return false;
const today = new Date().toISOString().slice(0, 10);
return task.due < today;
```

- A task with no due date, or one that's already done, is never overdue.
- `toISOString()` gives something like `"2026-12-11T10:30:00.000Z"`, and `.slice(0, 10)` keeps just `"2026-12-11"`.
- Dates in `YYYY-MM-DD` format can be compared as plain strings, so `"2026-12-01" < "2026-12-11"` is `true`.

## Lines 57–63: `visibleTasks()`, which tasks to show

`tasks.filter(fn)` builds a new array containing only the items where `fn` returns `true`:

- If the "active" filter is on, done tasks are hidden.
- If the "completed" filter is on, unfinished tasks are hidden.
- Then only tasks whose text contains the search `query` are kept. Lowercasing both sides makes the search case-insensitive.

---

## Lines 65–125: `render()`, drawing the page

This is the biggest function. It rebuilds the list from scratch every time it runs.

- **Line 66:** `list.innerHTML = ""` empties the list.
- **Line 67:** gets the tasks that should be shown.

**Lines 69–112:** for each task:

- **70–72:** creates an `<li>`. Its class is built with a **template literal** (backticks with `${}`). For example a done, high-priority task gets `"task high done"`; CSS uses these classes for styling. `li.dataset.id = task.id` sets the attribute `data-id="..."` so the code can later tell which task was clicked.
- **74–78:** creates the checkbox. `dataset.action = "toggle"` marks it so the event code knows what it does. `aria-label` helps screen readers.
- **80–81:** creates a `<div class="body">` to hold the text.
- **83–90 (edit mode):** if this task is the one being edited, it shows a text input with the current text instead. `setTimeout(() => edit.focus(), 0)` puts the cursor in it right after it appears on the page.
- **91–101 (normal mode):** shows the title, plus a "meta" line such as `"high priority, Due 15 Dec 2026"`. If the task is overdue it gets an extra `overdue` class (probably shown in red) and the text says "Overdue:".
  - `textContent` (not `innerHTML`) is used for the task text. This is safer, because if a user types HTML it's shown as plain text instead of being run.
- **103–108:** adds the action buttons. The first is "Edit", or "Save" if that task is being edited. The second is "Delete".
- **110–111:** puts the checkbox, body and buttons inside the `<li>`, then adds the `<li>` to the list.

**Lines 114–117:** counts tasks that aren't done and updates the summary. The `? :` is the **ternary operator**, a short if/else: if there are any tasks, it shows "X of Y tasks left"; otherwise "Nothing here yet".

**Lines 119–124:** the empty message is hidden when tasks are shown. When none are shown, it explains why: either nothing matches the filter, or no tasks exist yet.

---

## Lines 127–134: `makeBtn()`

A small helper that creates a `<button>` with a label, an action name (`data-action`) and a CSS class. It saves writing the same five lines over and over.

## Lines 136–143: `formatDate()`

Turns `"2026-12-15"` into a readable date such as "15 Dec 2026".

- `iso.split("-")` gives `["2026","12","15"]`, and `.map(Number)` turns those into `[2026,12,15]`.
- `const [y, m, d] = ...` is **destructuring**: it unpacks the array into three variables.
- `m - 1` is needed because JavaScript months start at 0 (January = 0).
- `toLocaleDateString(undefined, ...)` formats the date in the user's own language and region.

## Lines 145–152: `finishEdit(li)`

Saves an edit:

1. Finds the edit text box inside that `<li>`.
2. Finds the matching task in the array (`tasks.find` returns the first match).
3. Updates the text only if the new text isn't empty.
4. Leaves edit mode (`editingId = null`) and calls `commit()`.

---

## Lines 154 onward: event listeners (reacting to the user)

`element.addEventListener("event", function)` means "when this happens, run this function". The `e` passed in is the **event object**, which holds details about what happened.

### Lines 154–162: submitting the form

- `e.preventDefault()` stops the browser's default behaviour of reloading the page when a form is submitted.
- `.trim()` removes spaces from both ends. If the text is empty, it stops (`return`).
- Otherwise it adds the task, clears the inputs and puts the cursor back in the text box.

### Lines 164–181: clicks inside the list (event delegation)

Instead of attaching a listener to every single button, there is **one listener on the whole list**. This is called **event delegation**, and it's useful because the buttons are destroyed and recreated on every render.

- `e.target` is the exact element that was clicked.
- `.closest("[data-action]")` walks up from the clicked element to find the nearest one with a `data-action` attribute. If there isn't one, the click is ignored.
- `.closest("li")` finds which task the click belongs to, and `dataset.id` gives its id.
- Then, depending on the action:
  - **delete:** keeps every task except this one, then commits.
  - **edit:** sets `editingId` and redraws, which shows the edit box.
  - **save:** calls `finishEdit`.

### Lines 183–189: ticking a checkbox

The `change` event fires when the checkbox changes. The code finds the task and sets `done` to match the checkbox, then commits.

### Lines 191–198: keyboard while editing

Only applies when typing in the edit box. **Enter** saves the edit; **Escape** cancels it (it leaves edit mode without saving the text).

### Lines 200–206: filter buttons

For each filter button, a click:

- sets `filter` from the button's `data-filter` attribute (for example "active");
- uses `classList.toggle("active", b === btn)` to highlight only the clicked button (it adds the class when the second argument is true and removes it when false);
- redraws.

### Lines 208–211: search box

The `input` event fires on every keystroke. The code updates `query` and redraws, so the list filters as you type.

### Lines 213–217: "Clear completed"

`tasks.some(...)` checks whether at least one task is done. If none are, nothing happens; otherwise it keeps only the unfinished tasks.

### Lines 219–224: "Clear all"

`confirm(...)` shows the browser's OK/Cancel popup. The list is emptied only if there are tasks **and** the user clicks OK.

---

## Line 226: first render

```js
render();
```

Draws the saved tasks once when the page first loads. After that, every user action causes another render.

---

# Part B: execution flow, from start to end

This part follows the code **in the order the browser actually runs it**, instead of top to bottom. That order is different from how the file is written, which is what usually confuses beginners.

## B1. What happens when the page loads

### Step 0: the browser reaches `<script src="script.js">`

It reads the file. The first thing it sees is:

```js
(() => {        // line 1
   ...
})();           // line 227
```

The `()` at the very end means "run this function now", so everything inside starts running immediately, from top to bottom.

### Step 1: line 2 creates the storage key

```js
const STORAGE_KEY = "todo.tasks.v1";
```

This just remembers a name. Nothing visible happens yet.

### Step 2: lines 4–12 find elements on the page

The script "holds on to" each part of the HTML page so it can use it later. Still nothing visible.

### Step 3: line 14 is the first real jump

```js
let tasks = load();
```

To work out `tasks`, JavaScript has to **jump down to `load()` on line 19** and run it:

```js
function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}
```

- **First visit ever:** nothing is saved, so `getItem` returns `null`, `JSON.parse(null)` gives `null`, and `null || []` gives `[]`, an empty array.
- **Later visits:** it gets back the saved text, for example `'[{"id":"abc","text":"Buy milk",...}]'`, and `JSON.parse` turns it into a real array of task objects.

Then execution **jumps back to line 14**, and `tasks` holds that array.

> 💡 How can line 14 call `load()` when `load` is defined later, on line 19? Functions written as `function name() {}` are **hoisted**: JavaScript knows about them before it runs any line.

### Step 4: lines 15–17 set the starting state

```js
let filter = "all";      // show all tasks
let query = "";          // no search text
let editingId = null;    // nothing being edited
```

### Step 5: lines 19–152 define functions, but don't run them

`load`, `save`, `addTask`, `commit`, `isOverdue`, `visibleTasks`, `render`, `makeBtn`, `formatDate` and `finishEdit` are **recipes**. Defining a function does not run it. JavaScript just notes they exist.

### Step 6: lines 154–224 attach event listeners, which also don't run yet

```js
form.addEventListener("submit", (e) => { ... });
```

This means: "**Later**, when the form is submitted, run this code." The code inside the arrow function does **not** run now. It's like setting up doorbells: they only ring when someone presses them.

Seven "doorbells" are set up:

| Line     | Doorbell                                  |
|----------|-------------------------------------------|
| 154      | form submit (adding a task)               |
| 164      | click anywhere in the list                |
| 183      | checkbox change                           |
| 191      | key pressed in the list                   |
| 200      | click on a filter button                  |
| 208      | typing in the search box                  |
| 213, 219 | "Clear completed" and "Clear all"         |

### Step 7: line 226, the first thing you actually see

```js
render();
```

Now the page gets drawn. Execution **jumps to `render()` (line 65)**:

1. **Line 66** `list.innerHTML = ""` empties the list on screen.
2. **Line 67** `const shown = visibleTasks();` **jumps to line 57**:
   - It goes through every task and keeps one only if it matches the filter (`"all"`, so everything passes) and the search (`""`, which every text "includes").
   - It returns the kept tasks, and execution goes back to line 67.
3. **Lines 69–112** create an `<li>` for each task (a checkbox, title, meta line, Edit and Delete buttons). These lines **jump to `makeBtn()`** (line 127) twice per task, and to `isOverdue()` / `formatDate()` if the task has a due date.
4. **Lines 114–117** update the summary text.
5. **Lines 119–124** show or hide the "empty" message.

### Step 8: the script finishes

The function ends at line 227. **Nothing else runs on its own now.** The app just waits for the user to trigger one of the doorbells.

```
LOAD FLOW
line 2  → line 4-12 → line 14 ──► load() (19) ──► back to 14
        → line 15-17 → (functions defined) → (listeners attached)
        → line 226 ──► render() (65) ──► visibleTasks() (57)
                                      ──► makeBtn() / formatDate() / isOverdue()
        → done, waiting...
```

---

## B2. What happens when the user does something

Each of these is a separate "mini flow" that starts at an event listener.

### A. Adding a task

The user types **"Buy milk"**, picks **high**, picks **2026-12-15**, and clicks Add.

```
form submit → line 154
```

| Line | What happens |
|------|--------------|
| 155  | `e.preventDefault()` stops the page from reloading |
| 156  | `text = "Buy milk"` (with extra spaces trimmed) |
| 157  | the text isn't empty, so the code continues |
| 158  | `addTask("Buy milk", "high", "2026-12-15")` **jumps to line 35** |

Inside `addTask` (line 35):

| Line  | What happens |
|-------|--------------|
| 36–42 | a new object `{id:"lq8z3k4f2a", text:"Buy milk", priority:"high", due:"2026-12-15", done:false}` is put at the **front** of `tasks` |
| 43    | `commit()` **jumps to line 46** |

Inside `commit` (line 46):

| Line | What happens |
|------|--------------|
| 47   | `save()` **jumps to line 27**: the array becomes text and is stored in localStorage, then execution comes back |
| 48   | `render()` **jumps to line 65**: the whole list is redrawn and the new task appears on screen |

Back in the submit handler:

| Line    | What happens |
|---------|--------------|
| 159–160 | clears the text box and the date |
| 161     | puts the cursor back in the text box |

```
submit(154) → addTask(35) → commit(46) → save(27)
                                       → render(65) → visibleTasks(57) → makeBtn(127)...
            → clear inputs (159-161)
```

### B. Ticking a checkbox (marking a task done)

```
checkbox change → line 183
```

| Line | What happens |
|------|--------------|
| 184  | is this a checkbox with `data-action="toggle"`? Yes, so the code continues |
| 185  | `closest("li")` finds the task's `<li>` and reads its `data-id` |
| 186  | `tasks.find(...)` finds the matching object in the array |
| 187  | `task.done = true` (or `false` if unticked) |
| 188  | `commit()`, which saves and re-renders |

During the re-render, line 71 now adds the `done` class, so CSS shows the task crossed out, and line 114 counts one less task "left".

### C. Deleting a task

```
click in list → line 164
```

| Line    | What happens |
|---------|--------------|
| 165     | from whatever was clicked, finds the nearest element with `data-action`: the Delete button |
| 166     | found one, so the code continues (clicking empty space would stop here) |
| 167–168 | finds the `<li>` and the task's id |
| 169     | `action = "delete"` |
| 171–172 | `tasks.filter(t => t.id !== id)` builds a new array **without** that task |
| 173     | if that task was being edited, stops editing |
| 174     | `commit()`, which saves and re-renders, and the task is gone |

### D. Editing a task (a two-step flow)

**Step 1: clicking "Edit"**

```
click in list (164) → action = "edit" (175)
```

| Line | What happens |
|------|--------------|
| 176  | `editingId = id` remembers which task is being edited |
| 177  | `render()` only, with **no save**, because no data changed yet |

During that render, **line 83** sees `editingId === task.id` is true, so **lines 84–90** draw a text box instead of the title, and **line 106** labels the button "Save" with `data-action="save"`.

**Step 2: finishing the edit, three possible ways**

| How              | Path |
|------------------|------|
| Click **Save**   | 164 → 178 → `finishEdit(li)` (145) |
| Press **Enter**  | 191 → 193 → `finishEdit(li)` (145) |
| Press **Escape** | 191 → 194–196: `editingId = null`, `render()`, and the changes are thrown away |

Inside `finishEdit` (line 145):

| Line | What happens |
|------|--------------|
| 146  | finds the text box |
| 147  | finds the task object |
| 148  | reads the new text |
| 149  | if the text isn't empty, updates `task.text` |
| 150  | `editingId = null` leaves edit mode |
| 151  | `commit()`, which saves and re-renders with normal text again |

### E. Clicking a filter button (for example "Completed")

```
filter click → line 201
```

| Line | What happens |
|------|--------------|
| 202  | `filter = "completed"` |
| 203  | highlights this button and un-highlights the others |
| 204  | `render()` |

During the render, `visibleTasks()` line 60 now drops any task that is **not** done. The `tasks` array itself is unchanged: the code only shows fewer tasks, so nothing needs saving.

### F. Typing in the search box

```
input → line 208
```

| Line | What happens |
|------|--------------|
| 209  | `query = "milk"` (lowercased) |
| 210  | `render()`, and `visibleTasks()` line 61 keeps only tasks containing "milk" |

This runs on **every keystroke**, so the list updates live.

### G. Clear completed / Clear all

- **Line 213:** if any task is done (`some`), keeps only unfinished ones, then `commit()`.
- **Line 219:** if there are tasks and the user clicks OK in the popup, sets `tasks = []`, then `commit()`.

---

# The pattern behind it all

Every interaction follows the same three steps:

```
1. EVENT       the user does something → a listener runs
2. UPDATE      change the data (tasks / filter / query / editingId)
3. REDRAW      commit()  = save() + render()   ← when tasks changed
               render()  only                  ← when only the view changed
```

**The key idea:** the code never edits a single task on screen directly. It changes the **data**, then `render()` rebuilds the whole screen from that data. So the screen always matches the `tasks` array.

---

# Try it yourself

Add this as the first line inside `render()` (line 66):

```js
console.log("render ran", tasks);
```

Open the browser DevTools (F12) and go to the **Console** tab. Each time you click something you'll see the flow run and the array change.

# Good things to look up next

- `Array.filter`, `find`, `some`, `forEach`
- Template literals (backtick strings with `${}`)
- `dataset` and `data-*` attributes
- Event delegation with `closest()`
- `localStorage` with `JSON.stringify` / `JSON.parse`
- Function hoisting
