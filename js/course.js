// Course detail page logic

function toggleForm(id) {
  const form = document.getElementById(id);
  form.classList.toggle('active');
}

let currentCourse = null;
let currentModules = [];

async function loadCourse() {
  const courseId = getParam('id');
  if (!courseId) { window.location.href = '/'; return; }

  currentCourse = await getCourse(courseId);
  currentModules = await getModules(courseId);

  // Header
  document.getElementById('courseName').textContent = currentCourse.name;
  document.getElementById('breadcrumbName').textContent = currentCourse.name;
  document.title = currentCourse.name + ' — Learning Dashboard';

  if (currentCourse.description) {
    document.getElementById('courseDesc').textContent = currentCourse.description;
  }

  if (currentCourse.source_url) {
    document.getElementById('courseLink').innerHTML =
      `<a href="${currentCourse.source_url}" target="_blank" rel="noopener">Course website &rarr;</a>`;
  }

  // Print link
  document.getElementById('printLink').href = '/print.html?course_id=' + courseId;

  // Progress
  const total = currentModules.length;
  const complete = currentModules.filter(m => m.is_complete).length;
  const percent = total > 0 ? Math.round((complete / total) * 100) : 0;

  document.querySelector('#courseProgress .fill').style.width = percent + '%';
  if (percent === 100) document.getElementById('courseProgress').classList.add('complete');
  document.getElementById('progressLabel').textContent = `${complete} / ${total} modules`;
  document.getElementById('progressPercent').textContent = percent + '%';

  // Doughnut chart
  renderDoughnut(complete, total - complete);

  // Module list
  renderModules();
}

function renderDoughnut(complete, incomplete) {
  const ctx = document.getElementById('doughnutChart');
  if (!ctx) return;

  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Complete', 'Remaining'],
      datasets: [{
        data: [complete, incomplete],
        backgroundColor: ['#22c55e', '#e2e5ea'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      cutout: '70%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#1a1d27', boxWidth: 12, padding: 12, font: { size: 11 } }
        }
      }
    }
  });
}

function renderModules() {
  const list = document.getElementById('moduleList');

  if (currentModules.length === 0) {
    list.innerHTML = '<div class="empty-state"><p>No modules yet. Add your first module above.</p></div>';
    return;
  }

  list.innerHTML = currentModules.map(mod => {
    const completeClass = mod.is_complete ? 'complete' : '';
    // Count notes indicator
    return `
      <div class="module-item ${completeClass}">
        <div class="checkbox" onclick="handleToggle(${mod.id}, ${mod.is_complete})" title="Toggle completion"></div>
        <a href="/module.html?id=${mod.id}" class="module-name" style="text-decoration: none; color: inherit; flex: 1;">
          ${escapeHtml(mod.name)}
        </a>
        <a href="/module.html?id=${mod.id}" class="module-link">Notes &rarr;</a>
      </div>
    `;
  }).join('');
}

async function handleToggle(moduleId, isComplete) {
  await toggleModule(moduleId, isComplete);
  loadCourse();
}

async function handleAddModule() {
  const name = document.getElementById('moduleName').value.trim();
  if (!name) return;

  const desc = document.getElementById('moduleDesc').value.trim();
  await addModule(currentCourse.id, name, desc || null);

  document.getElementById('moduleName').value = '';
  document.getElementById('moduleDesc').value = '';
  toggleForm('addModuleForm');

  loadCourse();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Init
loadCourse();
