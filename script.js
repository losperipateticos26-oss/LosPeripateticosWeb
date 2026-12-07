/* =====================================================
   LOS PERIPATÉTICOS v8 — Sincronización Total, Fixes y UX
   ===================================================== */
const SUPABASE_URL = 'https://xabokyvrtwfbgxqmlnvo.supabase.co';
const SUPABASE_KEY = 'sb_publishable_f7dsq-vGuaAz-29RAC8tzQ_vFZO4G7L';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const ALL_COURSES = [
  'Competencia Comunicativa', 'Aritmética', 'Álgebra', 'Historia', 'Geografía', 
  'Economía', 'Educación Cívica', 'Filosofía y Lógica'
];

const COURSES_BY_GROUP = {
  C: ['Competencia Comunicativa', 'Aritmética', 'Álgebra', 'Historia', 'Geografía', 'Economía', 'Educación Cívica'],
  D: ['Competencia Comunicativa', 'Aritmética', 'Álgebra', 'Historia', 'Geografía', 'Educación Cívica', 'Filosofía y Lógica']
};

const SHARED_COURSES = ['Competencia Comunicativa', 'Aritmética', 'Álgebra', 'Historia', 'Geografía', 'Educación Cívica'];

const state = {
  user: null, role: '', name: '', group: '',
  coursesTaught: [], 
  currentCourse: null, currentTopic: null
};

const DAY_INDEX = { DOMINGO: 0, LUNES: 1, MARTES: 2, MIERCOLES: 3, JUEVES: 4, VIERNES: 5, SABADO: 6 };
const CYCLE_START = new Date(2027, 0, 11);
const SESSIONS_COUNT = 9;

/* =====================================================
   SISTEMA DE NOTIFICACIONES (TOASTS)
   ===================================================== */
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  let icon = type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle';
  toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); }, 4000);
}

/* =====================================================
   UTILIDADES
   ===================================================== */
function generateCycleDates(dayName) {
  const targetDay = DAY_INDEX[dayName];
  const dates = [];
  let cur = new Date(CYCLE_START);
  while (cur.getDay() !== targetDay) cur.setDate(cur.getDate() + 1);
  for (let i = 0; i < SESSIONS_COUNT; i++) {
    dates.push(new Date(cur));
    cur.setDate(cur.getDate() + 7);
  }
  return dates;
}
function fmtDate(d) { return d.toISOString().split('T')[0]; }
function fmtDateES(d) { return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }); }
function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
const sanitizePath = (str) => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase();

/* =====================================================
   ACORDEÓN MANIFIESTO
   ===================================================== */
function toggleManifesto() {
  const content = document.getElementById('manifestoContent');
  const icon = document.getElementById('manifestoIcon');
  
  content.classList.toggle('expanded');
  
  if (content.classList.contains('expanded')) {
    icon.style.transform = 'rotate(180deg)';
  } else {
    icon.style.transform = 'rotate(0deg)';
    document.getElementById('manifiesto').scrollIntoView({ behavior: 'smooth' });
  }
}

/* =====================================================
   INIT & NAVEGACIÓN PÚBLICA
   ===================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const navbar = document.getElementById('navbar');
  const menuToggle = document.getElementById('mobile-menu');
  const navLinks = document.getElementById('navLinks');

  window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 20));
  menuToggle.addEventListener('click', () => navLinks.classList.toggle('active'));
  document.querySelectorAll('.nav-links a').forEach(l => l.addEventListener('click', () => navLinks.classList.remove('active')));

  document.getElementById('leadForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const waText = `¡Hola Los Peripatéticos! Quiero información.%0A%0A*Nombre:* ${document.getElementById('name').value}%0A*Teléfono:* ${document.getElementById('phone').value}%0A*Correo:* ${document.getElementById('email').value}%0A*Interés:* ${document.getElementById('group').value}%0A*Consulta:* ${document.getElementById('message').value}`;
    window.open(`https://wa.me/51944565542?text=${waText}`, '_blank');
    e.target.reset();
  });

  // LIBRO DE RECLAMACIONES
  document.getElementById('complaintsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
    btn.disabled = true;

    const { error } = await supabaseClient.from('complaints').insert([{
      full_name: document.getElementById('compName').value,
      dni: document.getElementById('compDni').value,
      phone: document.getElementById('compPhone').value,
      email: document.getElementById('compEmail').value,
      cycle: document.getElementById('compCycle').value,
      group_name: document.getElementById('compGroup').value,
      type: document.getElementById('compType').value,
      detail: document.getElementById('compDetail').value
    }]);

    btn.innerHTML = 'Enviar Reclamo';
    btn.disabled = false;

    if (error) { showToast('Error al enviar: ' + error.message, 'error'); return; }
    
    showToast('¡Reclamo registrado! Recibirás una respuesta pronto.', 'success');
    e.target.reset();
    closeComplaintsModal();
  });

  document.querySelectorAll('.btn-portal').forEach(btn => btn.addEventListener('click', openPortal));
  
  document.getElementById('newRole').addEventListener('change', toggleRoleFields);
  
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('createUserForm').addEventListener('submit', handleCreateUser);
  document.getElementById('createTopicForm').addEventListener('submit', handleCreateTopic);
  document.getElementById('addMaterialForm').addEventListener('submit', handleAddMaterial);
  document.getElementById('matType').addEventListener('change', toggleMaterialFields);
  document.getElementById('avatarInput').addEventListener('change', handleAvatarUpload);
  
  // Listener para el selector de día de asistencia
  const attendanceDaySelect = document.getElementById('attendanceDaySelect');
  if (attendanceDaySelect) {
    attendanceDaySelect.addEventListener('change', async (e) => {
      await renderAttendanceTable(e.target.value);
    });
  }

  const uploadGroup = document.getElementById('fileUploadGroup');
  if (uploadGroup) {
    const progDiv = document.createElement('div');
    progDiv.id = 'uploadProgressContainer';
    progDiv.className = 'progress-bar-container';
    progDiv.innerHTML = '<div id="uploadProgressFill" class="progress-bar-fill"></div>';
    uploadGroup.appendChild(progDiv);
  }
});

function openComplaintsModal() { document.getElementById('complaintsModal').classList.add('active'); document.body.style.overflow = 'hidden'; }
function closeComplaintsModal() { document.getElementById('complaintsModal').classList.remove('active'); document.body.style.overflow = 'auto'; }

/* =====================================================
   PORTAL & LOGIN
   ===================================================== */
function openPortal() {
  document.getElementById('portalModal').classList.add('active');
  document.getElementById('loginView').classList.add('active');
  document.getElementById('dashboardView').classList.remove('active');
  document.body.style.overflow = 'hidden';
}
function closePortal() {
  document.getElementById('portalModal').classList.remove('active');
  document.body.style.overflow = 'auto';
  document.getElementById('loginForm').reset();
  document.getElementById('loginError').style.display = 'none';
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value;
  const errBox = document.getElementById('loginError');

  const { data: authData, error: authError } = await supabaseClient.auth.signInWithPassword({ email, password: pass });
  if (authError) { errBox.textContent = 'Error: ' + authError.message; errBox.style.display = 'block'; return; }

  const { data: profile, error: profileError } = await supabaseClient.from('profiles').select('*').eq('id', authData.user.id).single();
  if (profileError || !profile) { showToast('No se encontró tu perfil.', 'error'); return; }

  state.user = authData.user;
  state.role = profile.role;
  state.name = profile.full_name;
  state.group = profile.group_assigned || '';
  state.coursesTaught = Array.isArray(profile.courses_taught) ? profile.courses_taught : [];

  errBox.style.display = 'none';
  document.getElementById('loginView').classList.remove('active');
  document.getElementById('dashboardView').classList.add('active');

  document.getElementById('userNameDisplay').textContent = state.name;
  const roleText = state.role === 'admin' ? 'Administrador' : state.role === 'teacher' ? 'Docente' : 'Estudiante';
  document.getElementById('userRoleDisplay').textContent = roleText;

  const groupDisplay = document.getElementById('userGroupDisplay');
  if (state.role !== 'admin' && state.group) {
    groupDisplay.textContent = 'Grupo ' + state.group;
    groupDisplay.style.display = 'inline-block';
  } else groupDisplay.style.display = 'none';

  const avatarEl = document.getElementById('avatarDisplay');
  if (profile.avatar_url) avatarEl.innerHTML = `<img src="${profile.avatar_url}?t=${Date.now()}" alt="avatar">`;
  else avatarEl.innerHTML = '<i class="fas fa-user-circle"></i>';

  document.getElementById('adminArea').style.display = state.role === 'admin' ? 'block' : 'none';
  document.getElementById('generalArea').style.display = state.role === 'admin' ? 'none' : 'block';
  
  if(state.role === 'admin') {
    adminGoHome();
  } else {
    document.getElementById('dashboardHome').style.display = 'block';
    document.getElementById('courseView').style.display = 'none';
    document.getElementById('topicView').style.display = 'none';
    document.getElementById('attendanceView').style.display = 'none';
    renderNotebooks();
  }
}

async function logout() {
  await supabaseClient.auth.signOut();
  state.user = null;
  closePortal();
  showToast('Sesión cerrada correctamente', 'info');
}

/* =====================================================
   ADMIN — NAVEGACIÓN
   ===================================================== */
function adminGoHome() {
  document.getElementById('adminMainMenu').style.display = 'grid';
  document.getElementById('adminCuadernosView').style.display = 'none';
  document.getElementById('adminRegistroView').style.display = 'none';
  document.getElementById('adminDirectorioView').style.display = 'none';
  document.getElementById('courseView').style.display = 'none';
}

function adminShowCuadernos() {
  document.getElementById('adminMainMenu').style.display = 'none';
  document.getElementById('adminCuadernosView').style.display = 'block';
}

function adminShowRegistro() {
  document.getElementById('adminMainMenu').style.display = 'none';
  document.getElementById('adminRegistroView').style.display = 'block';
}

function adminShowDirectorio() {
  document.getElementById('adminMainMenu').style.display = 'none';
  document.getElementById('adminDirectorioView').style.display = 'block';
  document.getElementById('directorioMenu').style.display = 'grid';
  document.getElementById('directorioTableContainer').style.display = 'none';
}

function adminBackToDirectorioMenu() {
  document.getElementById('directorioMenu').style.display = 'grid';
  document.getElementById('directorioTableContainer').style.display = 'none';
}

async function adminShowGroupCourses(group) {
  document.getElementById('adminCuadernosView').style.display = 'none';
  document.getElementById('courseView').style.display = 'block';
  
  document.getElementById('courseDetailTitle').textContent = `Grupo ${group}`;
  document.getElementById('courseDetailSubtitle').textContent = `Cursos disponibles`;
  document.getElementById('createTopicCard').style.display = 'none';
  document.getElementById('openAttendanceBtn').style.display = 'none';

  const list = document.getElementById('topicsList');
  list.innerHTML = '';
  
  const courses = COURSES_BY_GROUP[group] || [];
  const icons = { 'Competencia Comunicativa': 'fa-feather-alt', 'Aritmética': 'fa-calculator', 'Álgebra': 'fa-square-root-alt', 'Historia': 'fa-landmark', 'Geografía': 'fa-globe-americas', 'Economía': 'fa-chart-line', 'Educación Cívica': 'fa-balance-scale', 'Filosofía y Lógica': 'fa-brain' };

  courses.forEach(c => {
    const isShared = SHARED_COURSES.includes(c);
    const groupLabel = isShared ? 'Grupos C y D' : `Grupo ${group}`;
    const tagClass = isShared ? 'group-tag shared' : 'group-tag';

    list.innerHTML += `
      <div class="notebook-card" onclick="openCourseView('${c.replace(/'/g, "\\'")}', '${group}', 'admin')">
        <div class="notebook-icon"><i class="fas ${icons[c] || 'fa-book'}"></i></div>
        <h3>${c}</h3>
        <span class="${tagClass}">${groupLabel}</span>
        <div class="notebook-meta"><i class="fas fa-layer-group"></i> Ingresar al cuaderno</div>
      </div>`;
  });
}

async function adminShowDocentes() {
  document.getElementById('directorioMenu').style.display = 'none';
  document.getElementById('directorioTableContainer').style.display = 'block';
  document.getElementById('directorioTableTitle').textContent = 'Listado de Docentes';
  const { data: users } = await supabaseClient.from('profiles').select('*').eq('role', 'teacher').order('full_name');
  const tbody = document.querySelector('#adminUsersTable tbody');
  tbody.innerHTML = '';
  users.forEach(u => {
    const coursesText = (u.courses_taught || []).map(c => `${c.course} (${c.group === 'BOTH' ? 'C y D' : c.group}) - ${c.day}`).join('<br>');
    tbody.innerHTML += `<tr><td>${escapeHtml(u.full_name)}</td><td>${escapeHtml(u.email)}</td><td style="font-size:0.85rem">${coursesText}</td></tr>`;
  });
}

async function adminShowEstudiantes(group) {
  document.getElementById('directorioMenu').style.display = 'none';
  document.getElementById('directorioTableContainer').style.display = 'block';
  document.getElementById('directorioTableTitle').textContent = `Listado de Estudiantes - Grupo ${group}`;
  const { data: users } = await supabaseClient.from('profiles').select('*').eq('role', 'student').eq('group_assigned', group).order('full_name');
  const tbody = document.querySelector('#adminUsersTable tbody');
  tbody.innerHTML = '';
  users.forEach(u => {
    tbody.innerHTML += `<tr><td>${escapeHtml(u.full_name)}</td><td>${escapeHtml(u.email)}</td><td>${escapeHtml(u.group_assigned)}</td></tr>`;
  });
}

/* =====================================================
   FORMULARIO CREAR USUARIO
   ===================================================== */
function toggleRoleFields() {
  const role = document.getElementById('newRole').value;
  document.getElementById('studentGroupContainer').style.display = role === 'student' ? 'block' : 'none';
  document.getElementById('guardianSection').style.display = role === 'student' ? 'block' : 'none';
  document.getElementById('teacherCoursesContainer').style.display = role === 'teacher' ? 'block' : 'none';
  
  if (role === 'teacher' && document.getElementById('teacherCoursesList').innerHTML === '') {
    addTeacherCourseRow();
  }
}

function addTeacherCourseRow() {
  const list = document.getElementById('teacherCoursesList');
  const row = document.createElement('div');
  row.className = 'teacher-course-row';
  
  const options = ALL_COURSES.map(c => `<option value="${c}">${c}</option>`).join('');
  
  row.innerHTML = `
    <select class="t-course">${options}</select>
    <select class="t-group">
      <option value="BOTH">Ambos (C y D)</option>
      <option value="C">Solo Grupo C</option>
      <option value="D">Solo Grupo D</option>
    </select>
    <select class="t-day">
      <option value="LUNES">Lunes</option>
      <option value="MARTES">Martes</option>
      <option value="MIERCOLES">Miércoles</option>
      <option value="JUEVES">Jueves</option>
      <option value="VIERNES">Viernes</option>
      <option value="SABADO">Sábado</option>
      <option value="DOMINGO">Domingo</option>
    </select>
    <button type="button" onclick="this.parentElement.remove()"><i class="fas fa-trash"></i></button>
  `;
  list.appendChild(row);
}

async function handleCreateUser(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';
  btn.disabled = true;

  const role = document.getElementById('newRole').value;
  const name = document.getElementById('newName').value.trim();
  const dob = document.getElementById('newDob').value;
  const email = document.getElementById('newEmail').value.trim();
  const phone = document.getElementById('newPhone').value.trim();
  const pass = document.getElementById('newPass').value;

  let group_assigned = '';
  let coursesTaught = [];
  let g1Name = '', g1Phone = '';

  if (role === 'student') {
    group_assigned = document.getElementById('newGroupStudent').value;
    g1Name = document.getElementById('newGuardian1Name').value.trim();
    g1Phone = document.getElementById('newGuardian1Phone').value.trim();
    if (!g1Name || !g1Phone) { 
      showToast('El Apoderado 1 es obligatorio.', 'error'); 
      btn.innerHTML = 'Crear Cuenta'; btn.disabled = false; return; 
    }
  } else {
    const rows = document.querySelectorAll('.teacher-course-row');
    rows.forEach(row => {
      const course = row.querySelector('.t-course').value;
      const group = row.querySelector('.t-group').value;
      const day = row.querySelector('.t-day').value;
      if (course) coursesTaught.push({ course, group, day });
    });
    if (coursesTaught.length === 0) { 
      showToast('Asigna al menos un curso al docente.', 'error'); 
      btn.innerHTML = 'Crear Cuenta'; btn.disabled = false; return; 
    }
    group_assigned = coursesTaught.length === 1 ? coursesTaught[0].group : 'MIXTO';
  }

  const metadata = {
    full_name: name, role, group_assigned, birth_date: dob, phone,
    courses_taught: coursesTaught,
    guardian1_name: g1Name, guardian1_phone: g1Phone
  };

  // CORRECCIÓN: Usar un cliente temporal para no perder la sesión del admin actual
  const tempClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const { error: authError } = await tempClient.auth.signUp({ email, password: pass, options: { data: metadata } });
  
  btn.innerHTML = 'Crear Cuenta';
  btn.disabled = false;

  if (authError) { showToast('Error: ' + authError.message, 'error'); return; }

  showToast('¡Usuario creado exitosamente!', 'success');
  e.target.reset();
  document.getElementById('teacherCoursesList').innerHTML = '';
}

/* =====================================================
   CUADERNOS Y TEMAS
   ===================================================== */
async function renderNotebooks() {
  const grid = document.getElementById('notebooksGrid');
  grid.innerHTML = '<p class="empty-msg">Cargando cuadernos...</p>';

  let notebooks = [];
  if (state.role === 'teacher') {
    notebooks = state.coursesTaught.map(c => ({ course: c.course, group: c.group, day: c.day }));
  } else {
    const studentCourses = COURSES_BY_GROUP[state.group] || [];
    notebooks = studentCourses.map(c => {
      const isBoth = SHARED_COURSES.includes(c);
      return { course: c, group: isBoth ? 'BOTH' : state.group };
    });
  }

  if (notebooks.length === 0) { grid.innerHTML = '<p class="empty-msg">No hay cuadernos asignados.</p>'; return; }

  const icons = { 'Competencia Comunicativa': 'fa-feather-alt', 'Aritmética': 'fa-calculator', 'Álgebra': 'fa-square-root-alt', 'Historia': 'fa-landmark', 'Geografía': 'fa-globe-americas', 'Economía': 'fa-chart-line', 'Educación Cívica': 'fa-balance-scale', 'Filosofía y Lógica': 'fa-brain' };

  grid.innerHTML = '';
  for (const nb of notebooks) {
    const { count } = await supabaseClient.from('topics').select('id', { count: 'exact', head: true }).eq('course_name', nb.course).eq('group_name', nb.group);
    
    const isShared = nb.group === 'BOTH';
    const groupLabel = isShared ? 'Grupos C y D' : `Grupo ${nb.group}`;
    const tagClass = isShared ? 'group-tag shared' : 'group-tag';

    grid.innerHTML += `
      <div class="notebook-card" onclick="openCourseView('${nb.course.replace(/'/g, "\\'")}', '${nb.group}', 'general')">
        <div class="notebook-icon"><i class="fas ${icons[nb.course] || 'fa-book'}"></i></div>
        <h3>${nb.course}</h3>
        <span class="${tagClass}">${groupLabel}</span>
        <div class="notebook-meta"><i class="fas fa-layer-group"></i> ${count || 0} tema(s)</div>
      </div>`;
  }
}

async function openCourseView(course, group, context = 'general') {
  state.currentCourse = { course, group };
  
  document.getElementById('dashboardHome').style.display = 'none';
  document.getElementById('courseView').style.display = 'block';
  document.getElementById('topicView').style.display = 'none';
  document.getElementById('attendanceView').style.display = 'none';

  document.getElementById('courseDetailTitle').textContent = course;
  document.getElementById('courseDetailSubtitle').textContent = `Grupo ${group === 'BOTH' ? 'C y D' : group} · Ciclo Verano 2027`;

  const canEdit = state.role === 'admin' || state.role === 'teacher';
  document.getElementById('createTopicCard').style.display = canEdit ? 'block' : 'none';
  document.getElementById('openAttendanceBtn').style.display = canEdit ? 'inline-flex' : 'none';

  const { count } = await supabaseClient.from('topics').select('id', { count: 'exact', head: true }).eq('course_name', course).eq('group_name', group);
  document.getElementById('topicSession').value = (count || 0) + 1;

  await loadTopics();
}

function closeCourseView() {
  state.currentCourse = null;
  document.getElementById('courseView').style.display = 'none';
  document.getElementById('dashboardHome').style.display = 'block';
  if (state.role === 'admin') adminShowCuadernos();
  else renderNotebooks();
}

async function loadTopics() {
  const list = document.getElementById('topicsList');
  list.innerHTML = '<p class="empty-msg">Cargando temas...</p>';
  
  let query = supabaseClient.from('topics')
    .select('*')
    .eq('course_name', state.currentCourse.course)
    .or(`group_name.eq.${state.currentCourse.group},group_name.eq.BOTH`);

  const { data: topics, error } = await query.order('session_number', { ascending: true });

  if (error || !topics || topics.length === 0) {
    list.innerHTML = '<p class="empty-msg">Aún no hay temas publicados.</p>'; return;
  }

  const canEdit = state.role === 'admin' || state.role === 'teacher';
  list.innerHTML = '';
  topics.forEach(t => {
    list.innerHTML += `
      <div class="topic-card" onclick="openTopicView('${t.id}')">
        <div>
          <h4>Tema ${t.session_number}: ${escapeHtml(t.title)}</h4>
          <div class="topic-meta">
            <span><i class="fas fa-calendar"></i> ${t.session_date || 'Sin fecha'}</span>
            ${t.description ? `<span><i class="fas fa-align-left"></i> ${escapeHtml(t.description.substring(0, 60))}...</span>` : ''}
          </div>
        </div>
        ${canEdit ? `<div class="topic-actions" onclick="event.stopPropagation();">
          <button class="delete" onclick="deleteTopic('${t.id}')" title="Eliminar"><i class="fas fa-trash"></i></button>
        </div>` : ''}
      </div>`;
  });
}

async function handleCreateTopic(e) {
  e.preventDefault();
  const title = document.getElementById('topicTitle').value.trim();
  const session = parseInt(document.getElementById('topicSession').value);
  const date = document.getElementById('topicDate').value;
  const desc = document.getElementById('topicDesc').value.trim();

  // Validar que no exista la sesión
  const { count } = await supabaseClient.from('topics')
    .select('id', { count: 'exact', head: true })
    .eq('course_name', state.currentCourse.course)
    .eq('group_name', state.currentCourse.group)
    .eq('session_number', session);

  if (count > 0) {
    showToast('Ya existe un tema con este número de sesión en este curso.', 'error');
    return;
  }

  const { error } = await supabaseClient.from('topics').insert([{ 
    course_name: state.currentCourse.course, 
    group_name: state.currentCourse.group, 
    title, session_number: session, session_date: date, description: desc, created_by: state.user.id 
  }]);
  
  if (error) { showToast('Error al crear tema: ' + error.message, 'error'); return; }
  
  e.target.reset();
  showToast('Tema creado exitosamente', 'success');
  document.getElementById('topicSession').value = session + 1;
  loadTopics();
}

async function deleteTopic(id) {
  if (!confirm('¿Eliminar este tema y todos sus recursos permanentemente?')) return;
  await supabaseClient.from('materials').delete().eq('topic_id', id);
  const { error } = await supabaseClient.from('topics').delete().eq('id', id);
  if (error) { showToast('Error al eliminar tema: ' + error.message, 'error'); return; }
  showToast('Tema eliminado', 'info');
  loadTopics();
}

/* =====================================================
   VISTA TEMA Y MATERIALES
   ===================================================== */
async function openTopicView(topicId) {
  const { data: t } = await supabaseClient.from('topics').select('*').eq('id', topicId).single();
  if (!t) return;
  state.currentTopic = t;
  document.getElementById('courseView').style.display = 'none';
  document.getElementById('topicView').style.display = 'block';

  document.getElementById('topicViewTitle').textContent = `Tema ${t.session_number}: ${t.title}`;
  document.getElementById('topicViewMeta').textContent = `Sesión del ${t.session_date || 'sin fecha'} · ${state.currentCourse.course} · Grupo ${state.currentCourse.group === 'BOTH' ? 'C y D' : state.currentCourse.group}`;
  document.getElementById('topicViewDesc').textContent = t.description || '';

  const canEdit = state.role === 'admin' || state.role === 'teacher';
  document.getElementById('addMaterialCard').style.display = canEdit ? 'block' : 'none';
  await loadMaterials();
}

function closeTopicView() {
  state.currentTopic = null;
  document.getElementById('topicView').style.display = 'none';
  document.getElementById('courseView').style.display = 'block';
}

function toggleMaterialFields() {
  const t = document.getElementById('matType').value;
  document.getElementById('fileUploadGroup').style.display = ['pdf', 'word', 'ppt'].includes(t) ? 'block' : 'none';
  document.getElementById('urlGroup').style.display = t === 'link' ? 'block' : 'none';
  document.getElementById('textGroup').style.display = t === 'text' ? 'block' : 'none';
}

async function loadMaterials() {
  const list = document.getElementById('materialsList');
  list.innerHTML = '<p class="empty-msg">Cargando recursos...</p>';
  const { data: mats, error } = await supabaseClient.from('materials').select('*').eq('topic_id', state.currentTopic.id).order('created_at', { ascending: true });

  if (error || !mats || mats.length === 0) { list.innerHTML = '<p class="empty-msg">Este tema aún no tiene recursos publicados.</p>'; return; }

  const canEdit = state.role === 'admin' || state.role === 'teacher';
  const typeIcon = { pdf: 'fa-file-pdf', word: 'fa-file-word', ppt: 'fa-file-powerpoint', link: 'fa-link', text: 'fa-align-left' };
  const typeLabel = { pdf: 'PDF', word: 'Word', ppt: 'PowerPoint', link: 'Enlace', text: 'Aviso' };

  list.innerHTML = '';
  mats.forEach(m => {
    const hasUrl = m.file_url || m.content;
    const isText = m.type === 'text';
    list.innerHTML += `
      <div class="material-item">
        <div class="material-info">
          <h6>${escapeHtml(m.title)}</h6>
          <div class="meta"><i class="fas ${typeIcon[m.type] || 'fa-file'}"></i> ${typeLabel[m.type] || m.type}</div>
          ${isText && m.content ? `<p style="margin-top:8px;color:var(--text-muted);font-size:.9rem;">${escapeHtml(m.content)}</p>` : ''}
        </div>
        <div class="material-actions">
          ${hasUrl && !isText ? `<a href="${m.file_url}" target="_blank" title="Abrir"><i class="fas fa-external-link-alt"></i></a>` : ''}
          ${canEdit ? `<button class="delete" onclick="deleteMaterial('${m.id}', '${m.file_url || ''}')" title="Eliminar"><i class="fas fa-trash"></i></button>` : ''}
        </div>
      </div>`;
  });
}

async function handleAddMaterial(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  const originalText = btn.innerHTML;
  const progContainer = document.getElementById('uploadProgressContainer');
  const progFill = document.getElementById('uploadProgressFill');
  
  const title = document.getElementById('matTitle').value.trim();
  const type = document.getElementById('matType').value;
  let file_url = null, content = null;

  try {
    if (['pdf', 'word', 'ppt'].includes(type)) {
      const fileInput = document.getElementById('matFile');
      if (!fileInput.files[0]) { showToast('Selecciona un archivo.', 'error'); return; }
      const file = fileInput.files[0];
      
      if (file.size > 20 * 1024 * 1024) { showToast('El archivo excede los 20MB.', 'error'); return; }

      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Subiendo...';
      btn.disabled = true;
      progContainer.style.display = 'block';
      progFill.style.width = '30%';

      const safeGroup = sanitizePath(state.currentCourse.group);
      const safeCourse = sanitizePath(state.currentCourse.course);
      const cleanName = sanitizePath(file.name);
      const path = `${safeGroup}/${safeCourse}/${Date.now()}-${cleanName}`;
      
      const { error: upErr } = await supabaseClient.storage.from('materials').upload(path, file);
      if (upErr) throw new Error('Error de Storage: ' + upErr.message);
      
      progFill.style.width = '80%';
      const { data: urlData } = supabaseClient.storage.from('materials').getPublicUrl(path);
      file_url = urlData.publicUrl;

    } else if (type === 'link') {
      file_url = document.getElementById('matUrl').value.trim();
      if (!file_url) throw new Error('Ingresa una URL válida.');
    } else if (type === 'text') {
      content = document.getElementById('matContent').value.trim();
      if (!content) throw new Error('Ingresa el contenido del aviso.');
    }

    const { error } = await supabaseClient.from('materials').insert([{
      topic_id: state.currentTopic.id, title, type, file_url, content,
      course_name: state.currentCourse.course, target_group: state.currentCourse.group, created_by: state.user.id
    }]);

    if (error) throw new Error('Error de Base de Datos: ' + error.message);

    progFill.style.width = '100%';
    e.target.reset();
    toggleMaterialFields();
    loadMaterials();
    showToast('Recurso publicado exitosamente', 'success');

  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setTimeout(() => {
      btn.innerHTML = originalText;
      btn.disabled = false;
      progContainer.style.display = 'none';
      progFill.style.width = '0%';
    }, 500);
  }
}

async function deleteMaterial(id, fileUrl) {
  if (!confirm('¿Eliminar este recurso permanentemente?')) return;
  try {
    if (fileUrl && fileUrl.includes('/materials/')) {
      const filePath = decodeURIComponent(fileUrl.split('/materials/')[1]);
      await supabaseClient.storage.from('materials').remove([filePath]);
    }
    const { error } = await supabaseClient.from('materials').delete().eq('id', id);
    if (error) throw new Error(error.message);
    showToast('Recurso eliminado', 'info');
    loadMaterials();
  } catch (err) {
    showToast('Error al eliminar: ' + err.message, 'error');
  }
}

/* =====================================================
   ASISTENCIA
   ===================================================== */
async function openAttendanceView() {
  document.getElementById('courseView').style.display = 'none';
  document.getElementById('attendanceView').style.display = 'block';
  document.getElementById('attendanceTitle').textContent = `Asistencia — ${state.currentCourse.course} (Grupo ${state.currentCourse.group === 'BOTH' ? 'C y D' : state.currentCourse.group})`;

  const selector = document.getElementById('attendanceDaySelector');
  const select = document.getElementById('attendanceDaySelect');

  if (state.role === 'teacher') {
    selector.style.display = 'none';
    const match = state.coursesTaught.find(c => c.course === state.currentCourse.course);
    const day = match?.day || 'LUNES';
    await renderAttendanceTable(day);
  } else {
    selector.style.display = 'block';
    // Si no hay valor seleccionado, poner uno por defecto
    if (!select.value) select.value = 'LUNES';
    await renderAttendanceTable(select.value);
  }
}

function closeAttendanceView() {
  document.getElementById('attendanceView').style.display = 'none';
  document.getElementById('courseView').style.display = 'block';
}

async function renderAttendanceTable(day) {
  const wrapper = document.getElementById('attendanceTableWrapper');
  wrapper.innerHTML = '<p class="empty-msg">Cargando...</p>';
  
  if (!DAY_INDEX.hasOwnProperty(day)) {
    wrapper.innerHTML = '<p class="empty-msg">Día inválido.</p>';
    return;
  }

  const dates = generateCycleDates(day);

  for (const d of dates) {
    await supabaseClient.from('attendance_sessions').upsert([{
      course_name: state.currentCourse.course, group_name: state.currentCourse.group,
      session_date: fmtDate(d), teacher_id: state.user.id
    }], { onConflict: 'course_name,group_name,session_date' });
  }

  const { data: sessions } = await supabaseClient.from('attendance_sessions').select('*').eq('course_name', state.currentCourse.course).eq('group_name', state.currentCourse.group).in('session_date', dates.map(fmtDate)).order('session_date');
  if (!sessions || sessions.length === 0) { wrapper.innerHTML = '<p class="empty-msg">No se pudieron crear las sesiones.</p>'; return; }

  const targetGroups = state.currentCourse.group === 'BOTH' ? ['C', 'D'] : [state.currentCourse.group];
  const { data: students } = await supabaseClient.from('profiles').select('id, full_name').eq('role', 'student').in('group_assigned', targetGroups).order('full_name');
  
  if (!students || students.length === 0) { wrapper.innerHTML = '<p class="empty-msg">Aún no hay estudiantes en este grupo.</p>'; return; }

  const sessionIds = sessions.map(s => s.id);
  const { data: records } = await supabaseClient.from('attendance_records').select('*').in('session_id', sessionIds);
  const recMap = {};
  (records || []).forEach(r => { recMap[`${r.session_id}_${r.student_id}`] = r.status; });

  let html = '<table class="attendance-table"><thead><tr><th>Apellidos y Nombres</th>';
  dates.forEach(d => { html += `<th class="date-header">${fmtDateES(d)}</th>`; });
  html += '</tr></thead><tbody>';

  students.forEach(st => {
    html += `<tr><td>${escapeHtml(st.full_name)}</td>`;
    sessions.forEach(s => {
      const status = recMap[`${s.id}_${st.id}`] || null;
      const cls = status === 'present' ? 'present' : status === 'absent' ? 'absent' : '';
      html += `<td><span class="dot ${cls}" data-session="${s.id}" data-student="${st.id}" onclick="toggleAttendance(this)"></span></td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table>';
  wrapper.innerHTML = html;
}

async function toggleAttendance(el) {
  const sessionId = el.dataset.session;
  const studentId = el.dataset.student;
  let status = el.classList.contains('present') ? 'absent' : 'present';
  el.classList.remove('present', 'absent');
  el.classList.add(status);
  await supabaseClient.from('attendance_records').upsert([{ session_id: sessionId, student_id: studentId, status }], { onConflict: 'session_id,student_id' });
}

async function handleAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) { showToast('La foto es muy grande (Máximo 2MB)', 'error'); return; }
  
  const path = `${state.user.id}/avatar.${file.name.split('.').pop()}`;
  const { error } = await supabaseClient.storage.from('avatars').upload(path, file, { upsert: true });
  if (error) { showToast('Error al subir foto: ' + error.message, 'error'); return; }
  
  const { data: urlData } = supabaseClient.storage.from('avatars').getPublicUrl(path);
  await supabaseClient.from('profiles').update({ avatar_url: urlData.publicUrl }).eq('id', state.user.id);
  document.getElementById('avatarDisplay').innerHTML = `<img src="${urlData.publicUrl}?t=${Date.now()}" alt="avatar">`;
  showToast('Foto de perfil actualizada', 'success');
}