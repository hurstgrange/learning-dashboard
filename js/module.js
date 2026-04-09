// Module detail page logic

function toggleForm(id) {
  const form = document.getElementById(id);
  form.classList.toggle('active');
}

let currentModule = null;
let currentCourseId = null;

async function loadModule() {
  const moduleId = getParam('id');
  if (!moduleId) { window.location.href = '/'; return; }

  // Get module
  const { data: mod, error } = await supabase
    .from('modules')
    .select('*, courses(id, name)')
    .eq('id', moduleId)
    .single();
  if (error) throw error;

  currentModule = mod;
  currentCourseId = mod.courses.id;

  // Header
  document.getElementById('moduleName').textContent = mod.name;
  document.getElementById('breadcrumbModule').textContent = mod.name;
  document.getElementById('breadcrumbCourse').textContent = mod.courses.name;
  document.getElementById('breadcrumbCourse').href = '/course.html?id=' + mod.courses.id;
  document.title = mod.name + ' — Learning Dashboard';

  if (mod.description) {
    document.getElementById('moduleDesc').textContent = mod.description;
  }

  // Toggle button state
  updateToggleButton();

  // Set default date for time entry
  document.getElementById('timeDate').value = new Date().toISOString().split('T')[0];

  // Load notes and time
  await Promise.all([loadNotes(), loadTimeEntries()]);
}

function updateToggleButton() {
  const btn = document.getElementById('toggleBtn');
  if (currentModule.is_complete) {
    btn.textContent = 'Mark Incomplete';
    btn.className = 'btn btn-secondary';
  } else {
    btn.textContent = 'Mark Complete';
    btn.className = 'btn btn-primary';
  }
}

async function handleToggle() {
  currentModule = await toggleModule(currentModule.id, currentModule.is_complete);
  // Re-fetch to get the courses relation
  const { data } = await supabase
    .from('modules')
    .select('*, courses(id, name)')
    .eq('id', currentModule.id)
    .single();
  currentModule = data;
  updateToggleButton();
}

// ── Notes ────────────────────────────────────────────────

async function loadNotes() {
  const notes = await getNotes(currentModule.id);
  const container = document.getElementById('notesList');

  if (notes.length === 0) {
    container.innerHTML = '<div class="empty-state"><p>No notes yet. Add your first reflection above.</p></div>';
    return;
  }

  container.innerHTML = notes.map(note => `
    <div class="note-card" id="note-${note.id}">
      <div class="note-meta">
        <span>${formatDateTime(note.created_at)}</span>
        ${note.updated_at !== note.created_at ? '<span style="font-style: italic;">edited</span>' : ''}
      </div>
      <div class="note-content" id="note-content-${note.id}">${escapeHtml(note.content)}</div>
      <div class="note-actions">
        <button class="btn btn-danger btn-sm" onclick="handleEditNote(${note.id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="handleDeleteNote(${note.id})">Delete</button>
      </div>
    </div>
  `).join('');
}

async function handleAddNote() {
  const content = document.getElementById('noteContent').value.trim();
  if (!content) return;

  await addNote(currentModule.id, content);
  document.getElementById('noteContent').value = '';
  toggleForm('addNoteForm');
  loadNotes();
}

async function handleEditNote(noteId) {
  const contentEl = document.getElementById('note-content-' + noteId);
  const currentText = contentEl.textContent;

  contentEl.innerHTML = `
    <textarea id="edit-note-${noteId}" style="width: 100%; min-height: 100px;">${escapeHtml(currentText)}</textarea>
    <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
      <button class="btn btn-primary btn-sm" onclick="saveEditNote(${noteId})">Save</button>
      <button class="btn btn-secondary btn-sm" onclick="loadNotes()">Cancel</button>
    </div>
  `;
}

async function saveEditNote(noteId) {
  const textarea = document.getElementById('edit-note-' + noteId);
  const content = textarea.value.trim();
  if (!content) return;

  await updateNote(noteId, content);
  loadNotes();
}

async function handleDeleteNote(noteId) {
  if (!confirm('Delete this note?')) return;
  await deleteNote(noteId);
  loadNotes();
}

// ── Time Entries ─────────────────────────────────────────

async function loadTimeEntries() {
  const entries = await getTimeEntries(currentModule.id);
  const container = document.getElementById('timeList');

  if (entries.length === 0) {
    container.innerHTML = '<div class="empty-state"><p>No time logged yet.</p></div>';
    return;
  }

  const totalMinutes = entries.reduce((sum, e) => sum + e.minutes, 0);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const totalStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  let html = `<p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 0.75rem;">Total: <strong style="color: var(--text);">${totalStr}</strong></p>`;

  html += entries.map(entry => `
    <div class="time-entry">
      <span class="minutes">${entry.minutes} min</span>
      <span class="date">${formatDate(entry.date)}</span>
      <span style="flex: 1; color: var(--text-muted); font-size: 0.85rem;">${entry.note ? escapeHtml(entry.note) : ''}</span>
    </div>
  `).join('');

  container.innerHTML = html;
}

async function handleAddTime() {
  const minutes = parseInt(document.getElementById('timeMinutes').value);
  const date = document.getElementById('timeDate').value;
  const note = document.getElementById('timeNote').value.trim();

  if (!minutes || minutes < 1 || !date) return;

  await addTimeEntry(currentModule.id, minutes, date, note || null);

  document.getElementById('timeMinutes').value = '';
  document.getElementById('timeNote').value = '';
  toggleForm('addTimeForm');
  loadTimeEntries();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Init
loadModule();
