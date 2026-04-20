// Supabase client initialization and helper functions

const SUPABASE_URL = 'https://bhndbhvyiefdrfiijvxb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJobmRiaHZ5aWVmZHJmaWlqdnhiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU3NDY0NzEsImV4cCI6MjA5MTMyMjQ3MX0.laIBkZ_M4E1GbNJ5eS2XGDvYirKK6hLwqS21PvCiYDg';

// Initialize the Supabase client
let supabase;
try {
  console.log('window.supabase:', typeof window.supabase, window.supabase);
  supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  console.log('Supabase client initialized successfully');
} catch (e) {
  console.error('Failed to initialize Supabase client:', e);
  document.addEventListener('DOMContentLoaded', () => {
    document.body.innerHTML = '<div style="padding:2rem;color:red;">'
      + '<h2>Supabase failed to load</h2>'
      + '<p>Error: ' + e.message + '</p>'
      + '<p>window.supabase is: ' + typeof window.supabase + '</p>'
      + '<p>Try hard-refreshing with Cmd+Shift+R</p></div>';
  });
}

// ── Courses ──────────────────────────────────────────────

async function getCourses() {
  const { data, error } = await supabase
    .from('courses')
    .select('*')
    .order('display_order');
  if (error) throw error;
  return data;
}

async function getCourse(id) {
  const { data, error } = await supabase
    .from('courses')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

async function addCourse(name, description, sourceUrl) {
  const { data: courses } = await supabase
    .from('courses')
    .select('display_order')
    .order('display_order', { ascending: false })
    .limit(1);
  const nextOrder = courses.length > 0 ? courses[0].display_order + 1 : 0;

  const { data, error } = await supabase
    .from('courses')
    .insert({ name, description, source_url: sourceUrl, display_order: nextOrder })
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function deleteCourse(id) {
  const { error } = await supabase
    .from('courses')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// ── Modules ──────────────────────────────────────────────

async function getModules(courseId) {
  const { data, error } = await supabase
    .from('modules')
    .select('*')
    .eq('course_id', courseId)
    .order('position');
  if (error) throw error;
  return data;
}

async function addModule(courseId, name, description) {
  const { data: modules } = await supabase
    .from('modules')
    .select('position')
    .eq('course_id', courseId)
    .order('position', { ascending: false })
    .limit(1);
  const nextPosition = modules.length > 0 ? modules[0].position + 1 : 0;

  const { data, error } = await supabase
    .from('modules')
    .insert({ course_id: courseId, name, description, position: nextPosition })
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function toggleModule(id, isComplete) {
  const { data, error } = await supabase
    .from('modules')
    .update({
      is_complete: !isComplete,
      completed_at: !isComplete ? new Date().toISOString() : null
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function deleteModule(id) {
  const { error } = await supabase
    .from('modules')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// ── Notes ────────────────────────────────────────────────

async function getNotes(moduleId) {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('module_id', moduleId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

async function addNote(moduleId, content) {
  const { data, error } = await supabase
    .from('notes')
    .insert({ module_id: moduleId, content })
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function updateNote(id, content) {
  const { data, error } = await supabase
    .from('notes')
    .update({ content, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function deleteNote(id) {
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// ── Time Entries ─────────────────────────────────────────

async function getTimeEntries(moduleId) {
  const { data, error } = await supabase
    .from('time_entries')
    .select('*')
    .eq('module_id', moduleId)
    .order('date', { ascending: false });
  if (error) throw error;
  return data;
}

async function addTimeEntry(moduleId, minutes, date, note) {
  const { data, error } = await supabase
    .from('time_entries')
    .insert({ module_id: moduleId, minutes, date, note })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── Aggregations (for charts) ────────────────────────────

async function getCourseProgress() {
  const courses = await getCourses();
  const progress = [];

  for (const course of courses) {
    const { data: modules } = await supabase
      .from('modules')
      .select('is_complete')
      .eq('course_id', course.id);

    const total = modules.length;
    const complete = modules.filter(m => m.is_complete).length;

    progress.push({
      ...course,
      total_modules: total,
      complete_modules: complete,
      percent: total > 0 ? Math.round((complete / total) * 100) : 0
    });
  }
  return progress;
}

async function getWeeklyTime(weeksBack = 8) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - (weeksBack * 7));

  const { data, error } = await supabase
    .from('time_entries')
    .select('minutes, date, module_id, modules(course_id, courses(name))')
    .gte('date', startDate.toISOString().split('T')[0])
    .order('date');
  if (error) throw error;
  return data;
}

// ── Utility ──────────────────────────────────────────────

function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

function formatDateTime(dateStr) {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit'
  });
}
