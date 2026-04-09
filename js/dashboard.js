// Dashboard page logic

function toggleForm(id) {
  const form = document.getElementById(id);
  form.classList.toggle('active');
}

async function loadDashboard() {
  try {
    const progress = await getCourseProgress();
    renderCourseCards(progress);
    renderCompletionChart(progress);
    await renderTimeChart();
  } catch (err) {
    console.error('Dashboard load error:', err);
    document.getElementById('coursesGrid').innerHTML =
      `<div class="empty-state"><p style="color: var(--danger);">Error loading courses: ${err.message}</p><p style="margin-top: 0.5rem; font-size: 0.85rem;">Check browser console for details. Make sure RLS is disabled on all Supabase tables.</p></div>`;
  }
}

function renderCourseCards(courses) {
  const grid = document.getElementById('coursesGrid');

  if (courses.length === 0) {
    grid.innerHTML = '<div class="empty-state"><p>No courses yet. Add your first course above.</p></div>';
    return;
  }

  grid.innerHTML = courses.map(course => {
    const progressClass = course.percent === 100 ? 'complete' : '';
    return `
      <a href="/course.html?id=${course.id}" class="card" style="text-decoration: none; color: inherit;">
        <div class="card-header">
          <h3>${escapeHtml(course.name)}</h3>
        </div>
        ${course.description ? `<div class="description">${escapeHtml(course.description)}</div>` : ''}
        <div class="stats">
          <span><strong>${course.complete_modules}</strong> / ${course.total_modules} modules</span>
          <span><strong>${course.percent}%</strong> complete</span>
        </div>
        <div class="progress-bar ${progressClass}">
          <div class="fill" style="width: ${course.percent}%"></div>
        </div>
      </a>
    `;
  }).join('');
}

function renderCompletionChart(courses) {
  const ctx = document.getElementById('completionChart');
  if (!ctx) return;

  const coursesWithModules = courses.filter(c => c.total_modules > 0);

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: coursesWithModules.map(c => c.name),
      datasets: [{
        label: 'Completion %',
        data: coursesWithModules.map(c => c.percent),
        backgroundColor: coursesWithModules.map(c =>
          c.percent === 100 ? '#22c55e' : '#4f46e5'
        ),
        borderRadius: 6,
        barThickness: 28
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          max: 100,
          grid: { color: '#e2e5ea' },
          ticks: { color: '#6b7280', callback: v => v + '%' }
        },
        y: {
          grid: { display: false },
          ticks: { color: '#1a1d27', font: { size: 12 } }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: ctx => ctx.parsed.x + '% complete' }
        }
      }
    }
  });

  // Set canvas height based on number of courses
  ctx.parentElement.style.height = Math.max(200, coursesWithModules.length * 50) + 'px';
}

async function renderTimeChart() {
  const ctx = document.getElementById('timeChart');
  if (!ctx) return;

  let timeData;
  try {
    timeData = await getWeeklyTime(8);
  } catch {
    // No time entries yet — show empty chart
    timeData = [];
  }

  // Group by week and course
  const weeks = {};
  const courseNames = new Set();

  timeData.forEach(entry => {
    const date = new Date(entry.date);
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay());
    const weekKey = weekStart.toISOString().split('T')[0];

    const courseName = entry.modules?.courses?.name || 'Unknown';
    courseNames.add(courseName);

    if (!weeks[weekKey]) weeks[weekKey] = {};
    if (!weeks[weekKey][courseName]) weeks[weekKey][courseName] = 0;
    weeks[weekKey][courseName] += entry.minutes;
  });

  const sortedWeeks = Object.keys(weeks).sort();
  const colors = ['#4f46e5', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  const datasets = [...courseNames].map((name, i) => ({
    label: name,
    data: sortedWeeks.map(w => Math.round((weeks[w]?.[name] || 0) / 60 * 10) / 10),
    backgroundColor: colors[i % colors.length],
    borderRadius: 4
  }));

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sortedWeeks.map(w => {
        const d = new Date(w + 'T00:00:00');
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }),
      datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
          ticks: { color: '#6b7280' }
        },
        y: {
          stacked: true,
          grid: { color: '#e2e5ea' },
          ticks: { color: '#6b7280', callback: v => v + 'h' }
        }
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#1a1d27', boxWidth: 12, padding: 16 }
        },
        tooltip: {
          callbacks: { label: ctx => ctx.dataset.label + ': ' + ctx.parsed.y + ' hrs' }
        }
      }
    }
  });

  ctx.parentElement.style.height = '250px';
}

async function handleAddCourse() {
  const name = document.getElementById('courseName').value.trim();
  if (!name) return;

  const desc = document.getElementById('courseDesc').value.trim();
  const url = document.getElementById('courseUrl').value.trim();

  await addCourse(name, desc || null, url || null);

  document.getElementById('courseName').value = '';
  document.getElementById('courseDesc').value = '';
  document.getElementById('courseUrl').value = '';
  toggleForm('addCourseForm');

  loadDashboard();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Init
loadDashboard();
