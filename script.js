// ── Auth Guard ────────────────────────────────────────────────────────────────
const token = localStorage.getItem('token');
const userName = localStorage.getItem('userName');

if (!token) window.location.href = 'login.html';

document.getElementById('navName').textContent = userName || 'User';

function logout() {
  localStorage.clear();
  window.location.href = 'login.html';
}

// ── File Drop Zone ────────────────────────────────────────────────────────────
const dropZone = document.getElementById('dropZone');

dropZone.addEventListener('dragover', e => {
  e.preventDefault();
  dropZone.classList.add('active');
});

dropZone.addEventListener('dragleave', () => dropZone.classList.remove('active'));

dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('active');
  const file = e.dataTransfer.files[0];
  if (file) {
    document.getElementById('resumeFile').files = e.dataTransfer.files;
    showFileName(file.name);
  }
});

function onFileSelect(input) {
  if (input.files[0]) showFileName(input.files[0].name);
}

function showFileName(name) {
  document.getElementById('fileName').textContent = '📎 ' + name;
}

// ── Analyze ───────────────────────────────────────────────────────────────────
async function analyzeResume() {
  const fileInput = document.getElementById('resumeFile');
  const role = document.getElementById('jobRole').value;
  const errorMsg = document.getElementById('errorMsg');
  const loader = document.getElementById('loader');
  const resultCard = document.getElementById('resultCard');

  errorMsg.classList.remove('show');
  resultCard.classList.remove('show');

  if (!fileInput.files[0]) {
    errorMsg.textContent = 'Please upload a resume file (PDF or DOCX).';
    return errorMsg.classList.add('show');
  }

  if (!role) {
    errorMsg.textContent = 'Please select a job role.';
    return errorMsg.classList.add('show');
  }

  const formData = new FormData();
  formData.append('resume', fileInput.files[0]);
  formData.append('role', role);

  loader.classList.add('show');

  try {
    const res = await fetch('/analyze', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token },
      body: formData
    });

    if (res.status === 401) {
      localStorage.clear();
      return window.location.href = 'login.html';
    }

    const data = await res.json();
    loader.classList.remove('show');

    if (!res.ok) {
      errorMsg.textContent = data.error || 'Analysis failed.';
      return errorMsg.classList.add('show');
    }

    renderResult(data, role);

  } catch {
    loader.classList.remove('show');
    errorMsg.textContent = 'Network error. Is the server running?';
    errorMsg.classList.add('show');
  }
}

// ── Render Result ─────────────────────────────────────────────────────────────
function renderResult(data, role) {
  const { score, matched_skills, missing_skills, recommendations } = data;

  // Score circle
  const circle = document.getElementById('scoreCircle');
  circle.className = 'score-circle';
  if (score >= 70) circle.classList.add('score-high');
  else if (score >= 40) circle.classList.add('score-mid');
  else circle.classList.add('score-low');

  document.getElementById('scoreNum').textContent = score + '%';

  // Heading
  let heading = score >= 70 ? '🎉 Great Match!' : score >= 40 ? '👍 Decent Match' : '⚠️ Low Match';
  document.getElementById('scoreHeading').textContent = heading;
  document.getElementById('scoreRole').textContent = 'Role: ' + role.charAt(0).toUpperCase() + role.slice(1);

  // Skills
  document.getElementById('matchedTags').innerHTML =
    (matched_skills.length ? matched_skills : ['None found'])
      .map(s => `<span class="tag tag-green">${s}</span>`).join('');

  document.getElementById('missingTags').innerHTML =
    (missing_skills.length ? missing_skills : ['All matched! 🎉'])
      .map(s => `<span class="tag tag-red">${s}</span>`).join('');

  // Recommendations
  document.getElementById('recList').innerHTML =
    recommendations.map(r => `<li>${r}</li>`).join('');

  // Show card
  document.getElementById('resultCard').classList.add('show');
  document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
