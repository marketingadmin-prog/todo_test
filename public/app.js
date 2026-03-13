// app.js — Client-side JavaScript สำหรับ Todo List App

// ===== State =====
let todos = [];
let currentFilter = 'all';

// ===== DOM Elements =====
const input            = document.getElementById('todo-input');
const addBtn           = document.getElementById('add-btn');
const todoList         = document.getElementById('todo-list');
const footer           = document.getElementById('footer');
const filterBtns       = document.querySelectorAll('.filter-btn');
const clearCompleteBtn = document.getElementById('clear-completed-btn');

// ===== API Helpers =====

async function fetchTodos() {
  const res = await fetch('/api/todos');
  todos = await res.json();
  render();
}

async function addTodo(text) {
  const res = await fetch('/api/todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) return;
  const newTodo = await res.json();
  todos.push(newTodo);
  render();
}

async function toggleTodo(id) {
  const res = await fetch(`/api/todos/${id}`, { method: 'PATCH' });
  if (!res.ok) return;
  const updated = await res.json();
  todos = todos.map((t) => (t.id === id ? updated : t));
  render();
}

async function deleteTodo(id) {
  const res = await fetch(`/api/todos/${id}`, { method: 'DELETE' });
  if (!res.ok) return;
  todos = todos.filter((t) => t.id !== id);
  render();
}

async function clearCompleted() {
  // ลบทีละรายการแบบ parallel
  const completed = todos.filter((t) => t.completed);
  await Promise.all(completed.map((t) => fetch(`/api/todos/${t.id}`, { method: 'DELETE' })));
  todos = todos.filter((t) => !t.completed);
  render();
}

// ===== Render =====

function render() {
  const filtered = todos.filter((t) => {
    if (currentFilter === 'active')    return !t.completed;
    if (currentFilter === 'completed') return t.completed;
    return true;
  });

  if (filtered.length === 0) {
    // Empty state
    todoList.innerHTML = `
      <li class="flex flex-col items-center justify-center py-12 gap-2 text-zinc-600">
        <span class="text-3xl">✓</span>
        <span class="text-sm">ไม่มีรายการ</span>
      </li>`;
  } else {
    todoList.innerHTML = filtered.map((t) => `
      <li class="todo-item flex items-center gap-3 px-4 py-3 group ${t.completed ? 'completed' : ''}" data-id="${t.id}">

        <!-- Checkbox -->
        <button
          class="checkbox-btn flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all
                 ${t.completed
                   ? 'bg-violet-600 border-violet-600'
                   : 'border-zinc-600 hover:border-violet-400'}"
          aria-label="toggle"
        >
          ${t.completed ? '<svg class="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>' : ''}
        </button>

        <!-- Text -->
        <span class="todo-text flex-1 text-sm ${t.completed ? 'text-zinc-500' : 'text-zinc-100'}">
          ${escapeHtml(t.text)}
        </span>

        <!-- Delete -->
        <button
          class="delete-btn text-zinc-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all text-lg leading-none"
          aria-label="delete"
        >✕</button>

      </li>`).join('');
  }

  // Footer counter
  const remaining = todos.filter((t) => !t.completed).length;
  footer.textContent = remaining > 0
    ? `เหลืออีก ${remaining} รายการ`
    : todos.length > 0 ? 'เสร็จหมดแล้ว!' : '';

  // แสดงปุ่ม clear completed เฉพาะเมื่อมีรายการที่เสร็จแล้ว
  const hasCompleted = todos.some((t) => t.completed);
  clearCompleteBtn.classList.toggle('hidden', !hasCompleted);
}

/** escape HTML ป้องกัน XSS */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ===== Event Listeners =====

addBtn.addEventListener('click', () => {
  const text = input.value.trim();
  if (!text) return;
  addTodo(text);
  input.value = '';
});

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addBtn.click();
});

// Event delegation สำหรับ checkbox และปุ่มลบ
todoList.addEventListener('click', (e) => {
  const li = e.target.closest('.todo-item');
  if (!li) return;
  const id = parseInt(li.dataset.id);

  if (e.target.closest('.checkbox-btn')) toggleTodo(id);
  else if (e.target.closest('.delete-btn'))  deleteTodo(id);
});

// Filter tabs
filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    filterBtns.forEach((b) => {
      b.classList.remove('text-violet-400', 'border-violet-500');
      b.classList.add('text-zinc-500', 'border-transparent');
    });
    btn.classList.add('text-violet-400', 'border-violet-500');
    btn.classList.remove('text-zinc-500', 'border-transparent');
    render();
  });
});

clearCompleteBtn.addEventListener('click', clearCompleted);

// ===== Init =====
fetchTodos();
