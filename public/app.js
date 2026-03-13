// app.js — เชื่อมต่อ UI กับ REST API ด้วย fetch()

// ===== State =====
let todos = [];
let currentFilter = 'all';

// ===== DOM =====
const input            = document.getElementById('todo-input');
const addBtn           = document.getElementById('add-btn');
const todoList         = document.getElementById('todo-list');
const footer           = document.getElementById('footer');
const filterBtns       = document.querySelectorAll('.filter-btn');
const clearCompleteBtn = document.getElementById('clear-completed-btn');
const statTotal        = document.getElementById('stat-total');
const statActive       = document.getElementById('stat-active');
const statDone         = document.getElementById('stat-done');
const statBar          = document.getElementById('stat-bar');
const statPct          = document.getElementById('stat-pct');
const badgeCount       = document.getElementById('badge-count');

// ===== API Functions =====

/**
 * loadTodos — GET /api/todos
 * ดึง todo ทั้งหมดจาก server แล้ว render ใหม่
 */
async function loadTodos() {
  const res = await fetch('/api/todos');
  if (!res.ok) return;
  todos = await res.json();
  render();
}

/**
 * addTodo — POST /api/todos
 * รับ text จาก input แล้วส่งไปสร้าง todo ใหม่ที่ server
 * หลังเสร็จเรียก loadTodos() เพื่อ refresh รายการ
 */
async function addTodo() {
  const text = input.value.trim();
  if (!text) return;

  const res = await fetch('/api/todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) return;
  input.value = '';
  await loadTodos();
}

/**
 * toggleTodo — PUT /api/todos/:id
 * สลับสถานะ done/undone ของ todo แล้ว refresh
 * @param {number} id
 */
async function toggleTodo(id) {
  const res = await fetch(`/api/todos/${id}`, { method: 'PUT' });
  if (!res.ok) return;
  await loadTodos();
}

/**
 * deleteTodo — DELETE /api/todos/:id
 * ลบ todo แล้ว refresh
 * @param {number} id
 */
async function deleteTodo(id) {
  const res = await fetch(`/api/todos/${id}`, { method: 'DELETE' });
  if (!res.ok) return;
  await loadTodos();
}

/**
 * clearCompleted — DELETE ทุก todo ที่ done === true
 * เรียก deleteTodo แบบ parallel แล้ว refresh
 */
async function clearCompleted() {
  const done = todos.filter((t) => t.done);
  await Promise.all(done.map((t) => fetch(`/api/todos/${t.id}`, { method: 'DELETE' })));
  await loadTodos();
}

// ===== Render =====

/** อัปเดต UI ทั้งหมด: list + stats + footer */
function render() {
  renderList();
  updateStats();
}

/** render รายการ todo ตาม currentFilter */
function renderList() {
  const filtered = todos.filter((t) => {
    if (currentFilter === 'active')    return !t.done;
    if (currentFilter === 'completed') return t.done;
    return true;
  });

  if (filtered.length === 0) {
    todoList.innerHTML = `
      <li class="flex flex-col items-center justify-center py-14 gap-2 text-gray-600">
        <svg class="w-10 h-10 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2
               M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
        </svg>
        <span class="text-sm">ไม่มีรายการ</span>
      </li>`;
    return;
  }

  todoList.innerHTML = filtered.map((t, i) => `
    <li class="todo-item ${t.done ? 'done' : ''} flex items-center gap-4 px-6 py-3.5 group
               hover:bg-dark-600/40 transition-colors"
        data-id="${t.id}">

      <span class="text-xs text-gray-600 w-5 text-right flex-shrink-0">${i + 1}</span>

      <button class="checkbox-btn flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-all
                     ${t.done ? 'bg-primary border-primary' : 'border-dark-500 hover:border-primary/60 bg-transparent'}"
              aria-label="toggle">
        ${t.done
          ? `<svg class="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
               <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
             </svg>`
          : ''}
      </button>

      <span class="todo-text flex-1 text-sm ${t.done ? 'text-gray-500' : 'text-gray-200'}">
        ${escapeHtml(t.text)}
      </span>

      <span class="hidden sm:inline-flex text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0
                   ${t.done ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}">
        ${t.done ? 'Done' : 'Active'}
      </span>

      <button class="delete-btn opacity-0 group-hover:opacity-100 flex-shrink-0
                     w-7 h-7 flex items-center justify-center rounded-lg
                     text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition-all"
              aria-label="delete">
        <svg class="w-3.5 h-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7
               m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
        </svg>
      </button>

    </li>`).join('');
}

/** อัปเดต stat cards + footer counter */
function updateStats() {
  const total       = todos.length;
  const doneCount   = todos.filter((t) => t.done).length;
  const activeCount = total - doneCount;
  const pct         = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  statTotal.textContent  = total;
  statActive.textContent = activeCount;
  statDone.textContent   = doneCount;
  statBar.style.width    = `${pct}%`;
  statPct.textContent    = `${pct}%`;
  badgeCount.textContent = `${total} task${total !== 1 ? 's' : ''}`;

  footer.textContent = activeCount > 0
    ? `เหลืออีก ${activeCount} รายการ`
    : total > 0 ? 'เสร็จหมดแล้ว! 🎉' : '';

  clearCompleteBtn.classList.toggle('hidden', doneCount === 0);
}

/** escape HTML ป้องกัน XSS */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ===== Events =====

addBtn.addEventListener('click', addTodo);

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTodo();
});

// Event delegation: checkbox = toggle, trash = delete
todoList.addEventListener('click', (e) => {
  const li = e.target.closest('.todo-item');
  if (!li) return;
  const id = parseInt(li.dataset.id);
  if (e.target.closest('.checkbox-btn')) toggleTodo(id);
  else if (e.target.closest('.delete-btn')) deleteTodo(id);
});

// Filter tabs
filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    filterBtns.forEach((b) => {
      b.classList.remove('text-primary', 'border-primary');
      b.classList.add('text-gray-500', 'border-transparent');
    });
    btn.classList.add('text-primary', 'border-primary');
    btn.classList.remove('text-gray-500', 'border-transparent');
    render();
  });
});

clearCompleteBtn.addEventListener('click', clearCompleted);

// ===== Init =====
loadTodos();
