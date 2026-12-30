/* =====================================================
   LOS PERIPATÉTICOS v10.6
   - Rename: Competencia Comunicativa → Competencia Lingüística
   - Módulo "Mis clases" (class_links + RLS)
   - Asistencia 3-clics (null → present → absent → null)
   ===================================================== */
const SUPABASE_URL = 'https://xabokyvrtwfbgxqmlnvo.supabase.co';
const SUPABASE_KEY = 'sb_publishable_f7dsq-vGuaAz-29RAC8tzQ_vFZO4G7L';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const ALL_COURSES = [
  'Competencia Lingüística', 'Aritmética', 'Álgebra', 'Historia', 'Geografía',
  'Economía', 'Educación Cívica', 'Filosofía y Lógica'
];

const COURSES_BY_GROUP = {
  C: ['Competencia Lingüística', 'Aritmética', 'Álgebra', 'Historia', 'Geografía', 'Economía', 'Educación Cívica'],
  D: ['Competencia Lingüística', 'Aritmética', 'Álgebra', 'Historia', 'Geografía', 'Educación Cívica', 'Filosofía y Lógica']
};

const SHARED_COURSES = ['Competencia Lingüística', 'Aritmética', 'Álgebra', 'Historia', 'Geografía', 'Educación Cívica'];

const ICONS = {
  'Competencia Lingüística': 'fa-feather-alt', 'Aritmética': 'fa-calculator',
  'Álgebra': 'fa-square-root-alt', 'Historia': 'fa-landmark',
  'Geografía': 'fa-globe-americas', 'Economía': 'fa-chart-line',
  'Educación Cívica': 'fa-balance-scale', 'Filosofía y Lógica': 'fa-brain'
};

const GROUP_LABEL = { C: 'Grupo C', D: 'Grupo D', BOTH: 'Grupos C y D', MIXTO: 'Grupos C y D' };
function formatGroup(g) { return GROUP_LABEL[g] || `Grupo ${g || '—'}`; }

const state = {
  user: null, role: '', name: '', group: '',
  coursesTaught: [],
  currentCourse: null, currentTopic: null,
  currentClassCourse: null,        // { course, group } abierto en Mis clases (v10.6)
  adminClassesCurrentGroup: null   // 'C' | 'D' elegido por admin (v10.6)
};

const DAY_INDEX = { DOMINGO: 0, LUNES: 1, MARTES: 2, MIERCOLES: 3, JUEVES: 4, VIERNES: 5, SABADO: 6 };
const CYCLE_START = new Date(2027, 0, 11);
const SESSIONS_COUNT = 8;

/* =====================================================
   DOCENTES REALES — 8 cursos oficiales
   ===================================================== */
const TEACHERS = [
  {
    slug: 'josue', name: 'Josué Tinta Puma', alias: '@Zuri',
    course: 'Álgebra', group: 'BOTH', photo: 'docente-josue.png', fallback: 'profesor-linea.png', specialty: null,
    welcome: '¡Hola a todos! Es un gusto darles la bienvenida. Espero que juntos podamos aprender, compartir conocimientos y superar nuevos retos. ¡Será una bonita experiencia acompañarlos!',
    virtues: ['Paciente y responsable con el ritmo de cada alumno', 'Creativo para explicar y resolver problemas', 'Comprometido con el aprendizaje continuo'],
    flaws: ['Un poco perfeccionista con mi trabajo (estoy aprendiendo a equilibrar exigencia y avance)', 'A veces me gana la impaciencia, pero la canalizo para acompañar mejor a mis estudiantes'],
    hobbies: 'Escuchar música, leer, practicar deportes y aprender cosas nuevas',
    commitment: 'Me comprometo a que el Álgebra se entienda paso a paso, sin memorizar a ciegas y sin miedo a equivocarse.'
  },
  {
    slug: 'yohan', name: 'Yohan Enriquez Cconchuro', alias: '@Sen Sey',
    course: 'Aritmética', group: 'BOTH', photo: 'docente-yohan.png', fallback: 'profesor-linea.png', specialty: null,
    welcome: '¡Hola! Bienvenidos a Aritmética. Sé que a muchos los números les han dado dolor de cabeza antes, y está bien; pero este ciclo vamos a ir paso a paso, sin apuros y sin juzgar a nadie. No vamos a memorizar fórmulas por memoria, sino a entender qué está pasando de verdad. ¡Cuenten conmigo para que este curso se sienta un poco más ligero!',
    virtues: ['Paciente, tranquilo y claro al explicar', 'Pasión genuina por los números', 'Facilidad y vocación para enseñar'],
    flaws: ['A veces me gana la pereza para arrancar o salir fuera de clase (por eso mismo valoro tanto un buen método y la disciplina diaria)'],
    hobbies: 'Tocar guitarra',
    commitment: 'Me comprometo a que la Aritmética se entienda paso a paso, sin miedo a equivocarse y sin memorizar a ciegas.'
  },
  {
    slug: 'milagros', name: 'Milagros Chuquipura Quispe', alias: '@Milu',
    course: 'Competencia Lingüística', group: 'BOTH', photo: 'docente-milagros.png', fallback: 'profesor-linea.png', specialty: null,
    welcome: '¡Hola! Bienvenidos a Competencia Lingüística. Soy Milu y estoy muy feliz de compartir este ciclo con ustedes. Espero que juntos podamos aprender, expresarnos con confianza y descubrir lo maravilloso que es comunicarnos. ¡Hagamos de este espacio una experiencia dinámica, creativa y divertida!',
    virtues: ['Paciencia, alegría y responsabilidad en el aula', 'Escucha atenta y detalle por cada estudiante', 'Pasión por enseñar y seguir aprendiendo'],
    flaws: ['A veces me distraigo o me gana un poco la pereza (por eso valoro un buen método y orden)', 'Soy algo perfeccionista con mis trabajos, aprendiendo a equilibrar exigencia y ritmo'],
    hobbies: 'Leer, bordar, escribir, escuchar música, disfrutar de la naturaleza, voluntariado y compartir tiempo con niños',
    commitment: 'Me comprometo a que cada estudiante aprenda a expresarse con confianza y criterio propio, no solo a aprobar un examen.'
  },
  {
    slug: 'maria-jose', name: 'María José Gutiérrez Tunquipa', alias: '@Magu',
    course: 'Historia', group: 'BOTH', photo: 'docente-maria-jose.png', fallback: 'profesor-linea.png', specialty: 'Licenciada en Historia',
    welcome: '¡Hola, bienvenidos! Conmigo llevarán el curso de Historia. Soy la licenciada en Historia María José, más conocida como Magu. Juntos recorreremos toda la historia y descubrirán lo hermosa y apasionante que es; además, aplicaremos el análisis crítico para comprender mejor cada proceso y acontecimiento. Estoy muy emocionada de empezar este ciclo verano con ustedes.',
    virtues: ['Paciente y didáctica: explica los temas de forma clara', 'Serena: mantiene la calma y compostura ante cualquier situación', 'Ágil para aprender: procesa y asimila nueva información con rapidez'],
    flaws: ['Muy perfeccionista: suelo exigirme mucho en cada detalle (estoy aprendiendo a equilibrar excelencia y disfrute)', 'Tiendo a guardarme mucho lo que siento hasta acumularlo; estoy trabajando en expresar mis emociones a tiempo'],
    hobbies: 'Leer, tejer y viajar',
    commitment: 'Me comprometo a que la Historia se comprenda con análisis crítico y contexto, no como una lista de fechas para memorizar.'
  },
  {
    slug: 'celesthe', name: 'Celesthe Milagros Abanto Pérez', alias: '@Celesthe',
    course: 'Geografía', group: 'BOTH', photo: 'docente-celesthe.png', fallback: 'profesor-linea.png', specialty: null,
    welcome: '¡Hola! Bienvenidos a este nuevo ciclo. Espero que podamos compartir buenos momentos, aprender mucho y disfrutar de esta etapa. ¡Que sea un ciclo lleno de experiencias, aprendizajes y éxitos para todos!',
    virtues: ['Paciente y sociable con los estudiantes', 'Responsable y comprometida con el curso', 'Cercana y abierta al diálogo'],
    flaws: ['A veces tiendo a procrastinar, así que me apoyo en metas claras y organización para no dejarlo para después', 'Soy un poco indecisa y distraída, pero estoy entrenando la concentración y la toma de decisiones día a día'],
    hobbies: 'Dibujar y leer sobre economía',
    commitment: 'Me comprometo a que la Geografía se entienda como un espacio vivo y conectado con la realidad, no como datos sueltos para memorizar.'
  },
  {
    slug: 'keyko', name: 'Keyko Gabriela Huamán Loaiza', alias: '@Profesora K',
    course: 'Educación Cívica', group: 'BOTH', photo: 'docente-keyko.png', fallback: 'profesor-linea.png', specialty: null,
    welcome: '¡Hola a todos! Estoy muy contenta de iniciar este ciclo y de tener la oportunidad de acompañarlos en su aprendizaje. Mi compromiso es brindarles una enseñanza clara y de calidad, pero también despertar en cada uno de ustedes el sentido de la responsabilidad, la participación y el pensamiento crítico. Espero de cada uno esfuerzo y dedicación para aprender, así como yo daré lo mejor de mí en cada clase. Estoy segura de que lograremos grandes cosas juntos. ¡Bienvenidos!',
    virtues: ['Cercana, versátil y con excelente trato humano', 'Exigente y metódica con el desarrollo del curso', 'Explicaciones con ejemplos actuales y cercanos para facilitar la comprensión'],
    flaws: ['A veces me extiendo explicando porque quiero que todo quede absolutamente claro (prefiero pecar de detallista que dejar dudas)', 'Me cuesta trabajar con la desidia o falta de compromiso, así que pongo mucho empeño en despertar el interés de todos'],
    hobbies: 'Leer novelas negras y literatura existencial, escuchar podcasts y ver series',
    commitment: 'Me comprometo a formar estudiantes con pensamiento crítico, responsabilidad y criterio propio, no solo a prepararlos para un examen.'
  },
  {
    slug: 'adriana', name: 'Adriana Anahí Jancco Champi', alias: '@Nanis',
    course: 'Economía', group: 'C', photo: 'docente-adriana.png', fallback: 'profesor-linea.png', specialty: null,
    welcome: '¡Hola! Bienvenidos al curso de Economía. Estoy emocionada de trabajar con ustedes este ciclo; juntos haremos que el aprendizaje sea más fácil, entretenido y comprensible. Estaré ahí para ayudarlos a lograr esta meta.',
    virtues: ['Alegría y carisma en clase', 'Facilidad para enseñar y adaptarse', 'Aprendizaje rápido y cercanía con el alumno'],
    flaws: ['A veces me gana la pereza (por eso valoro un buen método y organización)', 'Me da un poco de nervios hablar en público, pero cada clase es un paso para soltarme más'],
    hobbies: 'Leer, cantar, bailar y escuchar música',
    commitment: 'Me comprometo a que la Economía se entienda desde la lógica y la vida real, no desde la memoria.'
  },
  {
    slug: 'jhon', name: 'Jhon Elvis Achahui Yana', alias: '@El Peripatético',
    course: 'Filosofía y Lógica', group: 'D', photo: 'docente-jhon.png', fallback: 'profesor-linea.png', specialty: null,
    welcome: '¡Hola! Bienvenidos al curso de Filosofía y Lógica. Me encuentro muy feliz de poder compartir este espacio con ustedes. Daremos un recorrido por los grandes pensadores y sus aportes, pero no solo los estudiaremos: también cuestionaremos sus ideas para construir nuestro propio criterio. Además, nos adentraremos en el fascinante mundo de la lógica y descubriremos lo entretenidas y reveladoras que pueden ser las falacias. Gracias por formar parte de nuestra academia. Verán que lo difícil deja de serlo cuando se estudia en un entorno seguro y con el acompañamiento correcto. Mi filosofía es sencilla: aprender divirtiéndonos, saber escuchar y cuestionarlo todo.',
    virtues: ['Alegría y pasión por aprender (gran enfoque y asimilación)', 'Serenidad y calma ante cualquier situación', 'Pensamiento analítico y profundo'],
    flaws: ['Necesito estructura y retos claros; adaptarme a lo imprevisto me exige energía extra, por eso trabajo la espontaneidad', 'Cuando me apasiona un tema, pierdo la noción del tiempo explicando', 'Me entrego mucho al escuchar y ayudar, así que tras socializar intensamente necesito recargar energías'],
    hobbies: 'Aprender constantemente, leer, viajar y observar la naturaleza',
    commitment: 'Me comprometo a enseñar a pensar, cuestionar y argumentar con criterio propio, no solo a memorizar autores.'
  }
];

/* =====================================================
   TOASTS
   ===================================================== */
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle';
  toast.innerHTML = `<i class="fas ${icon}"></i><span>${escapeHtml(message)}</span>`;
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
  for (let i = 0; i < SESSIONS_COUNT; i++) { dates.push(new Date(cur)); cur.setDate(cur.getDate() + 7); }
  return dates;
}
function fmtDate(d) { return d.toISOString().split('T')[0]; }
function fmtDateES(d) { return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }); }
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
const sanitizePath = (str) => String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase();

/* Helpers de semana (v10.6) */
function getWeekDateRange(weekNumber) {
  const start = new Date(CYCLE_START);
  start.setDate(start.getDate() + (weekNumber - 1) * 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { start, end };
}
function formatWeekDateRange(weekNumber) {
  const { start, end } = getWeekDateRange(weekNumber);
  const fmt = (d) => d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
  return `${fmt(start)} – ${fmt(end)}`;
}

/* Borradores localStorage */
const FORM_DRAFTS = {
  leadForm: ['name', 'phone', 'email', 'group', 'message'],
  complaintsForm: ['compName', 'compDni', 'compPhone', 'compEmail', 'compGroup', 'compType', 'compDetail'],
  createUserForm: ['newName', 'newDob', 'newEmail', 'newPhone', 'newGuardian1Name', 'newGuardian1Phone']
};
function saveFormDraft(formId) {
  const fields = FORM_DRAFTS[formId]; if (!fields) return;
  const data = {};
  fields.forEach(f => { const el = document.getElementById(f); if (el) data[f] = el.value; });
  try { localStorage.setItem(`draft_${formId}`, JSON.stringify(data)); } catch (_) {}
}
function restoreFormDraft(formId) {
  const fields = FORM_DRAFTS[formId]; if (!fields) return;
  try {
    const raw = localStorage.getItem(`draft_${formId}`); if (!raw) return;
    const data = JSON.parse(raw);
    fields.forEach(f => {
      const el = document.getElementById(f);
      if (el && data[f] !== undefined && data[f] !== '') el.value = data[f];
    });
  } catch (_) {}
}
function clearFormDraft(formId) { try { localStorage.removeItem(`draft_${formId}`); } catch (_) {} }
function attachDraftListeners(formId) {
  const fields = FORM_DRAFTS[formId]; if (!fields) return;
  let timer;
  fields.forEach(f => {
    const el = document.getElementById(f); if (!el) return;
    el.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => saveFormDraft(formId), 500); });
  });
}

/* "Nuevo" por cuaderno */
function getSeenKey(course, group) { return `seen_${state.user?.id || 'anon'}_${course}_${group}`; }
function getSeenCount(course, group) {
  const val = localStorage.getItem(getSeenKey(course, group));
  return val === null ? -1 : parseInt(val, 10);
}
function markSeen(course, group, count) { try { localStorage.setItem(getSeenKey(course, group), String(count)); } catch (_) {} }

/* Manifiesto */
function toggleManifesto() {
  const content = document.getElementById('manifestoContent');
  const icon = document.getElementById('manifestoIcon');
  content.classList.toggle('expanded');
  icon.style.transform = content.classList.contains('expanded') ? 'rotate(180deg)' : 'rotate(0deg)';
  if (!content.classList.contains('expanded')) document.getElementById('manifiesto').scrollIntoView({ behavior: 'smooth' });
}

/* =====================================================
   RENDER DOCENTES
   ===================================================== */
function renderTeachersGrid() {
  const grid = document.getElementById('teachersGrid');
  if (!grid) return;
  grid.innerHTML = TEACHERS.map((t, i) => `
    <article class="teacher-card">
      <img src="${t.photo}" alt="${escapeHtml(t.name)}" class="teacher-photo"
           onerror="this.onerror=null;this.src='${t.fallback}';this.classList.add('is-fallback');">
      <h3 class="teacher-name">${escapeHtml(t.name)}</h3>
      <p class="teacher-alias">${escapeHtml(t.alias)}</p>
      <div class="teacher-course-line">
        <span>${escapeHtml(t.course)}</span>
        <span class="group-badge">${formatGroup(t.group)}</span>
      </div>
      ${t.specialty ? `<p class="teacher-specialty">${escapeHtml(t.specialty)}</p>` : ''}
      <ul class="teacher-virtues">${t.virtues.slice(0, 3).map(v => `<li><i class="fas fa-star"></i> ${escapeHtml(v)}</li>`).join('')}</ul>
      <button class="btn-outline teacher-btn" onclick="openTeacherModal(${i})">Ver perfil completo <i class="fas fa-arrow-right"></i></button>
    </article>`).join('');
}

function openTeacherModal(idx) {
  const t = TEACHERS[idx]; if (!t) return;
  const modal = document.getElementById('teacherModal'), body = document.getElementById('teacherModalBody');
  if (!modal || !body) return;
  body.innerHTML = `
    <div class="teacher-modal-header">
      <img src="${t.photo}" alt="${escapeHtml(t.name)}" class="teacher-modal-photo"
           onerror="this.onerror=null;this.src='${t.fallback}';this.classList.add('is-fallback');">
      <div>
        <h3>${escapeHtml(t.name)}</h3>
        <p class="teacher-modal-alias">${escapeHtml(t.alias)}</p>
        <p class="teacher-modal-course">${escapeHtml(t.course)} · <span class="group-badge">${formatGroup(t.group)}</span></p>
        ${t.specialty ? `<p class="teacher-modal-specialty">${escapeHtml(t.specialty)}</p>` : ''}
      </div>
    </div>
    <div class="teacher-modal-section"><h4><i class="fas fa-comment-dots"></i> Bienvenida</h4><p><em>"${escapeHtml(t.welcome)}"</em></p></div>
    <div class="teacher-modal-section"><h4><i class="fas fa-star"></i> Virtudes</h4><ul>${t.virtues.map(v => `<li>${escapeHtml(v)}</li>`).join('')}</ul></div>
    <div class="teacher-modal-section"><h4><i class="fas fa-seedling"></i> Mi lado humano</h4><ul>${t.flaws.map(f => `<li>${escapeHtml(f)}</li>`).join('')}</ul></div>
    <div class="teacher-modal-section"><h4><i class="fas fa-book"></i> Fuera del aula</h4><p>${escapeHtml(t.hobbies)}</p></div>
    <div class="teacher-modal-section"><h4><i class="fas fa-bullseye"></i> Mi compromiso</h4><p><em>"${escapeHtml(t.commitment)}"</em></p></div>`;
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeTeacherModal() {
  const modal = document.getElementById('teacherModal');
  if (modal) modal.classList.remove('active');
  document.body.style.overflow = '';
}

/* =====================================================
   COUNTDOWN + FAQ
   ===================================================== */
function initCountdown() {
  const targets = document.querySelectorAll('.countdown');
  if (targets.length === 0) return;
  const targetDate = new Date('2027-01-11T20:00:00-05:00').getTime();
  function render(el) {
    const diff = targetDate - Date.now();
    if (diff <= 0) { el.innerHTML = '<span>¡Hoy inicia el Ciclo Verano 2027!</span>'; return; }
    const d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000),
          m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
    el.innerHTML = `
      <div class="countdown-box"><strong>${d}</strong><span>días</span></div>
      <div class="countdown-box"><strong>${h}</strong><span>horas</span></div>
      <div class="countdown-box"><strong>${m}</strong><span>min</span></div>
      <div class="countdown-box"><strong>${s}</strong><span>seg</span></div>`;
  }
  targets.forEach(el => { render(el); setInterval(() => render(el), 1000); });
}
function initFAQ() {
  document.querySelectorAll('.faq-item .faq-question').forEach(btn => {
    btn.addEventListener('click', () => btn.parentElement.classList.toggle('open'));
  });
}

/* =====================================================
   INIT
   ===================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const navbar = document.getElementById('navbar');
  const menuToggle = document.getElementById('mobile-menu');
  const navLinks = document.getElementById('navLinks');

  window.addEventListener('scroll', () => navbar?.classList.toggle('scrolled', window.scrollY > 20), { passive: true });
  menuToggle?.addEventListener('click', (e) => { e.stopPropagation(); navLinks?.classList.toggle('active'); });
  document.querySelectorAll('.nav-links a, .nav-links button').forEach(l => l.addEventListener('click', () => navLinks?.classList.remove('active')));
  document.addEventListener('click', (e) => {
    if (navLinks?.classList.contains('active') && !e.target.closest('#navLinks') && !e.target.closest('#mobile-menu')) {
      navLinks.classList.remove('active');
    }
  });

  const leadForm = document.getElementById('leadForm');
  attachDraftListeners('leadForm');
  leadForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const g = (id) => document.getElementById(id)?.value || '';
    const waText = `¡Hola Los Peripatéticos! Quiero información.%0A%0A*Nombre:* ${g('name')}%0A*Teléfono:* ${g('phone')}%0A*Correo:* ${g('email')}%0A*Interés:* ${g('group')}%0A*Consulta:* ${g('message')}`;
    window.open(`https://wa.me/51944565542?text=${waText}`, '_blank');
    e.target.reset(); clearFormDraft('leadForm');
    showToast('Abriendo WhatsApp con tu solicitud…', 'success');
  });

  const complaintsForm = document.getElementById('complaintsForm');
  attachDraftListeners('complaintsForm');
  complaintsForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]'), originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...'; btn.disabled = true;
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
    btn.innerHTML = originalText; btn.disabled = false;
    if (error) { showToast('Error al enviar: ' + error.message, 'error'); return; }
    showToast('¡Reclamo registrado! Recibirás una respuesta pronto.', 'success');
    e.target.reset(); clearFormDraft('complaintsForm'); closeComplaintsModal();
  });

  document.querySelectorAll('.btn-portal').forEach(btn => btn.addEventListener('click', openPortal));
  document.getElementById('newRole')?.addEventListener('change', toggleRoleFields);
  document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
  document.getElementById('createUserForm')?.addEventListener('submit', handleCreateUser);
  attachDraftListeners('createUserForm');
  document.getElementById('createTopicForm')?.addEventListener('submit', handleCreateTopic);
  document.getElementById('addMaterialForm')?.addEventListener('submit', handleAddMaterial);
  document.getElementById('matType')?.addEventListener('change', toggleMaterialFields);
  document.getElementById('avatarInput')?.addEventListener('change', handleAvatarUpload);
  document.getElementById('createExamForm')?.addEventListener('submit', handleCreateExam);
  document.getElementById('attendanceDaySelect')?.addEventListener('change', async (e) => await renderAttendanceTable(e.target.value));
  document.getElementById('notebookSearch')?.addEventListener('input', filterNotebooks);
  document.getElementById('directorySearch')?.addEventListener('input', filterDirectory);

  const uploadGroup = document.getElementById('fileUploadGroup');
  if (uploadGroup) {
    const progDiv = document.createElement('div');
    progDiv.id = 'uploadProgressContainer'; progDiv.className = 'progress-bar-container';
    progDiv.innerHTML = '<div id="uploadProgressFill" class="progress-bar-fill"></div>';
    uploadGroup.appendChild(progDiv);
  }

  renderTeachersGrid(); initCountdown(); initFAQ();
  document.getElementById('teacherModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'teacherModal' || e.target.classList.contains('modal-close')) closeTeacherModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeTeacherModal(); closeComplaintsModal(); closePortal(); }
  });
});

function openComplaintsModal() {
  restoreFormDraft('complaintsForm');
  document.getElementById('complaintsModal').classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeComplaintsModal() {
  document.getElementById('complaintsModal').classList.remove('active');
  document.body.style.overflow = '';
}

/* =====================================================
   PORTAL & LOGIN
   ===================================================== */
function openPortal() {
  document.getElementById('portalModal').classList.add('active');
  document.getElementById('loginView').classList.add('active');
  document.getElementById('dashboardView').classList.remove('active');
  document.body.style.overflow = 'hidden';
  restoreFormDraft('leadForm');
}
function closePortal() {
  document.getElementById('portalModal').classList.remove('active');
  document.body.style.overflow = '';
  document.getElementById('loginForm').reset();
  const errBox = document.getElementById('loginError');
  if (errBox) errBox.style.display = 'none';
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value;
  const errBox = document.getElementById('loginError');
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const originalText = submitBtn.innerHTML;
  submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Ingresando...';
  submitBtn.disabled = true;

  try {
    const { data: authData, error: authError } = await supabaseClient.auth.signInWithPassword({ email, password: pass });
    if (authError) {
      const msg = authError.message.toLowerCase().includes('fetch')
        ? 'No pudimos conectar. Revisa tu internet o intenta en unos minutos.'
        : 'Correo o contraseña incorrectos.';
      errBox.textContent = msg; errBox.style.display = 'block';
      return;
    }
    const { data: profile, error: profileError } = await supabaseClient.from('profiles').select('*').eq('id', authData.user.id).single();
    if (profileError || !profile) {
      await supabaseClient.auth.signOut();
      errBox.textContent = 'Tu cuenta existe pero falta configurarla. Contacta al administrador.';
      errBox.style.display = 'block'; return;
    }

    // Estado v10.6
    state.user = authData.user;
    state.role = profile.role;
    state.name = profile.full_name;
    state.group = profile.group_assigned || '';
    state.coursesTaught = Array.isArray(profile.courses_taught) ? profile.courses_taught : [];
    state.currentClassCourse = null;
    state.adminClassesCurrentGroup = null;

    errBox.style.display = 'none';
    document.getElementById('loginView').classList.remove('active');
    document.getElementById('dashboardView').classList.add('active');
    document.getElementById('userNameDisplay').textContent = state.name;
    document.getElementById('userRoleDisplay').textContent =
      state.role === 'admin' ? 'Administrador' : state.role === 'teacher' ? 'Docente' : 'Estudiante';

    const groupDisplay = document.getElementById('userGroupDisplay');
    if (state.role !== 'admin' && state.group) {
      groupDisplay.textContent = formatGroup(state.group);
      groupDisplay.style.display = 'inline-block';
    } else groupDisplay.style.display = 'none';

    const avatarEl = document.getElementById('avatarDisplay');
    avatarEl.innerHTML = profile.avatar_url
      ? `<img src="${profile.avatar_url}?t=${Date.now()}" alt="avatar" loading="lazy">`
      : '<i class="fas fa-user-circle"></i>';

    document.getElementById('adminArea').style.display = state.role === 'admin' ? 'block' : 'none';
    document.getElementById('generalArea').style.display = state.role === 'admin' ? 'none' : 'block';

    if (state.role === 'admin') {
      adminGoHome();
    } else {
      // Reset de vistas v10.6
      ['courseView','topicView','attendanceView','classesCoursesView','classCourseView','adminClassesView'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
      document.getElementById('dashboardHome').style.display = 'block';

      const studentHome = document.getElementById('studentHomeMenu');
      const paymentsCard = document.getElementById('paymentsMenuCard');
      const examsCard = document.getElementById('examsMenuCard');
      studentHome.style.display = 'grid';

      if (state.role === 'teacher') {
        if (paymentsCard) paymentsCard.style.display = 'none';
        if (examsCard) examsCard.style.display = 'none';
      } else {
        if (paymentsCard) paymentsCard.style.display = 'block';
        if (examsCard) examsCard.style.display = 'block';
      }

      document.getElementById('studentNotebooksView').style.display = 'none';
      document.getElementById('studentPaymentsView').style.display = 'none';
      document.getElementById('studentExamsView').style.display = 'none';

      renderNotebooks();
      if (state.role === 'student') renderPayments();
    }
  } finally {
    submitBtn.innerHTML = originalText;
    submitBtn.disabled = false;
  }
}

async function logout() {
  await supabaseClient.auth.signOut();
  state.user = null; state.role = ''; state.name = ''; state.group = '';
  state.coursesTaught = [];
  state.currentCourse = null; state.currentTopic = null;
  state.currentClassCourse = null; state.adminClassesCurrentGroup = null;
  closePortal();
  showToast('Sesión cerrada correctamente', 'info');
}

/* =====================================================
   NAVEGACIÓN ESTUDIANTE / DOCENTE
   ===================================================== */
function showStudentView(viewName) {
  document.getElementById('studentHomeMenu').style.display = 'none';
  document.getElementById('studentNotebooksView').style.display = 'none';
  document.getElementById('studentPaymentsView').style.display = 'none';
  document.getElementById('studentExamsView').style.display = 'none';

  if (viewName === 'notebooks') {
    document.getElementById('studentNotebooksView').style.display = 'block';
    renderNotebooks();
  } else if (viewName === 'payments') {
    document.getElementById('studentPaymentsView').style.display = 'block';
    renderPayments();
  } else if (viewName === 'exams') {
    document.getElementById('studentExamsView').style.display = 'block';
    renderStudentExams();
  }
}
function backToStudentHome() {
  document.getElementById('studentNotebooksView').style.display = 'none';
  document.getElementById('studentPaymentsView').style.display = 'none';
  document.getElementById('studentExamsView').style.display = 'none';
  document.getElementById('studentHomeMenu').style.display = 'grid';
}

/* =====================================================
   ADMIN — NAVEGACIÓN (v10.6: incluye vistas de Mis clases)
   ===================================================== */
function hideAdminViews() {
  [
    'adminMainMenu','adminCuadernosView','adminRegistroView','adminDirectorioView',
    'adminExamsView','courseView','topicView','attendanceView',
    'adminClassesView','classesCoursesView','classCourseView'
  ].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}
function adminGoHome() {
  hideAdminViews();
  document.getElementById('adminArea').style.display = 'block'; // fix v10.6: re-mostrar container
  document.getElementById('adminMainMenu').style.display = 'grid';
}
function adminShowCuadernos() { hideAdminViews(); document.getElementById('adminCuadernosView').style.display = 'block'; }
function adminShowRegistro() { hideAdminViews(); document.getElementById('adminRegistroView').style.display = 'block'; }
function adminShowDirectorio() {
  hideAdminViews();
  document.getElementById('adminDirectorioView').style.display = 'block';
  document.getElementById('directorioMenu').style.display = 'grid';
  document.getElementById('directorioTableContainer').style.display = 'none';
}
function adminBackToDirectorioMenu() {
  document.getElementById('directorioMenu').style.display = 'grid';
  document.getElementById('directorioTableContainer').style.display = 'none';
}
function adminShowExams() {
  hideAdminViews();
  document.getElementById('adminExamsView').style.display = 'block';
  renderAdminExams();
}

async function adminShowGroupCourses(group) {
  hideAdminViews();
  document.getElementById('courseView').style.display = 'block';
  document.getElementById('courseDetailTitle').textContent = `Grupo ${group}`;
  document.getElementById('courseDetailSubtitle').textContent = 'Cursos disponibles';
  document.getElementById('createTopicCard').style.display = 'none';
  document.getElementById('openAttendanceBtn').style.display = 'none';

  const list = document.getElementById('topicsList');
  const courses = COURSES_BY_GROUP[group] || [];
  list.innerHTML = courses.map(c => {
    const isShared = SHARED_COURSES.includes(c);
    const label = isShared ? 'Grupos C y D' : `Grupo ${group}`;
    const tagClass = isShared ? 'group-tag shared' : 'group-tag';
    return `<div class="notebook-card" onclick="openCourseView('${c.replace(/'/g, "\\'")}', '${group}', 'admin')">
      <div class="notebook-icon"><i class="fas ${ICONS[c] || 'fa-book'}"></i></div>
      <h3>${escapeHtml(c)}</h3>
      <span class="${tagClass}">${label}</span>
      <div class="notebook-meta"><i class="fas fa-layer-group"></i> Ingresar al cuaderno</div>
    </div>`;
  }).join('');
}

async function adminShowDocentes() {
  document.getElementById('directorioMenu').style.display = 'none';
  document.getElementById('directorioTableContainer').style.display = 'block';
  document.getElementById('directorioTableTitle').textContent = 'Listado de Docentes';
  const { data: users } = await supabaseClient.from('profiles').select('*').eq('role', 'teacher').order('full_name');
  const tbody = document.querySelector('#adminUsersTable tbody');
  tbody.innerHTML = (users || []).map(u => {
    const courses = (u.courses_taught || []).map(c =>
      `${escapeHtml(c.course)} (${formatGroup(c.group)}) - ${escapeHtml(c.day)}`
    ).join('<br>');
    return `<tr><td>${escapeHtml(u.full_name)}</td><td>${escapeHtml(u.email)}</td><td style="font-size:.85rem">${courses || '—'}</td></tr>`;
  }).join('') || '<tr><td colspan="3" style="text-align:center;color:var(--text-muted)">Sin docentes registrados</td></tr>';
}

async function adminShowEstudiantes(group) {
  document.getElementById('directorioMenu').style.display = 'none';
  document.getElementById('directorioTableContainer').style.display = 'block';
  document.getElementById('directorioTableTitle').textContent = `Listado de Estudiantes — Grupo ${group}`;
  const { data: users } = await supabaseClient.from('profiles').select('*').eq('role', 'student').eq('group_assigned', group).order('full_name');
  const tbody = document.querySelector('#adminUsersTable tbody');
  tbody.innerHTML = (users || []).map(u =>
    `<tr><td>${escapeHtml(u.full_name)}</td><td>${escapeHtml(u.email)}</td><td>${escapeHtml(u.group_assigned)}</td></tr>`
  ).join('') || '<tr><td colspan="3" style="text-align:center;color:var(--text-muted)">Sin estudiantes en este grupo</td></tr>';
}

function filterDirectory(e) {
  const q = e.target.value.toLowerCase().trim();
  document.querySelectorAll('#adminUsersTable tbody tr').forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

/* =====================================================
   MIS CLASES — v10.6 (NUEVO)
   Flujo: Admin → grupo → curso → 8 semanas
          Estudiante → curso(s) → 8 semanas (solo lectura)
          Docente → curso(s) → 8 semanas (solo lectura)
   ===================================================== */

/* --- Entradas admin --- */
function adminShowClasses() {
  hideAdminViews();
  document.getElementById('adminClassesView').style.display = 'block';
}
function adminShowClassesForGroup(group) {
  state.adminClassesCurrentGroup = group;
  document.getElementById('adminClassesView').style.display = 'none';
  openClassesCoursesView();
}

/* --- Entrada estudiante / docente --- */
function showClasses() {
  document.getElementById('studentHomeMenu').style.display = 'none';
  openClassesCoursesView();
}

/* --- Listado de cursos --- */
async function openClassesCoursesView() {
  document.getElementById('studentHomeMenu').style.display = 'none';
  document.getElementById('adminArea').style.display = 'none';
  document.getElementById('generalArea').style.display = 'none';
  document.getElementById('adminClassesView').style.display = 'none';
  document.getElementById('classesCoursesView').style.display = 'block';

  let courses = [];
  let title = 'Mis clases virtuales';

  if (state.role === 'admin') {
    const group = state.adminClassesCurrentGroup;
    const groupCourses = COURSES_BY_GROUP[group] || [];
    courses = groupCourses.map(c => ({
      course: c,
      group: SHARED_COURSES.includes(c) ? 'BOTH' : group
    }));
    title = `Mis clases — Grupo ${group}`;
  } else if (state.role === 'teacher') {
    courses = state.coursesTaught.map(c => ({ course: c.course, group: c.group }));
    title = 'Mis clases';
  } else {
    const studentCourses = COURSES_BY_GROUP[state.group] || [];
    courses = studentCourses.map(c => ({
      course: c,
      group: SHARED_COURSES.includes(c) ? 'BOTH' : state.group
    }));
    title = `Mis clases — ${formatGroup(state.group)}`;
  }

  document.getElementById('classesCoursesTitle').textContent = title;
  const grid = document.getElementById('classesCoursesGrid');

  if (courses.length === 0) {
    grid.innerHTML = '<p class="empty-msg">No hay cursos disponibles.</p>';
    return;
  }

  grid.innerHTML = courses.map(c => {
    const isShared = c.group === 'BOTH';
    const groupLabel = formatGroup(c.group);
    const tagClass = isShared ? 'group-tag shared' : 'group-tag';
    return `
      <div class="notebook-card" onclick="openClassCourseView('${c.course.replace(/'/g, "\\'")}', '${c.group}')">
        <div class="notebook-icon"><i class="fas ${ICONS[c.course] || 'fa-video'}"></i></div>
        <h3>${escapeHtml(c.course)}</h3>
        <span class="${tagClass}">${groupLabel}</span>
        <div class="notebook-meta"><i class="fas fa-video"></i> 8 semanas</div>
      </div>
    `;
  }).join('');
}

function closeClassesCoursesView() {
  document.getElementById('classesCoursesView').style.display = 'none';
  if (state.role === 'admin') {
    document.getElementById('adminClassesView').style.display = 'block';
  } else {
    document.getElementById('generalArea').style.display = 'block';
    document.getElementById('studentHomeMenu').style.display = 'grid';
  }
}

/* --- Vista semanas del curso --- */
async function openClassCourseView(course, group) {
  state.currentClassCourse = { course, group };
  document.getElementById('classesCoursesView').style.display = 'none';
  document.getElementById('dashboardHome').style.display = 'none';
  document.getElementById('classCourseView').style.display = 'block';

  document.getElementById('classCourseTitle').textContent = course;
  document.getElementById('classCourseSubtitle').textContent = `${formatGroup(group)} · Ciclo Verano 2027`;

  // Admin pre-crea las 8 semanas (ignoreDuplicates: no toca filas existentes)
  if (state.role === 'admin') {
    try {
      const upserts = [];
      for (let week = 1; week <= SESSIONS_COUNT; week++) {
        upserts.push({
          course_name: course,
          group_name: group,
          week_number: week,
          updated_by: state.user.id
        });
      }
      const { error } = await supabaseClient.from('class_links').upsert(upserts, {
        onConflict: 'course_name,group_name,week_number',
        ignoreDuplicates: true
      });
      if (error) console.warn('No se pudieron pre-crear semanas:', error);
    } catch (err) {
      console.warn('Error pre-creando semanas:', err);
    }
  }

  await loadClassWeeks();
}

function closeClassCourseView() {
  state.currentClassCourse = null;
  document.getElementById('classCourseView').style.display = 'none';
  document.getElementById('dashboardHome').style.display = 'block';
  openClassesCoursesView();
}

/* --- Carga y render de semanas --- */
async function loadClassWeeks() {
  if (!state.currentClassCourse) return;
  const { course, group } = state.currentClassCourse;
  const list = document.getElementById('classWeeksList');
  list.innerHTML = '<p class="empty-msg">Cargando semanas...</p>';

  const { data: links, error } = await supabaseClient
    .from('class_links')
    .select('*')
    .eq('course_name', course)
    .eq('group_name', group)
    .order('week_number', { ascending: true });

  if (error) {
    list.innerHTML = '<p class="empty-msg">Error al cargar las semanas.</p>';
    return;
  }

  const linkMap = {};
  (links || []).forEach(l => { linkMap[l.week_number] = l; });

  const isAdmin = state.role === 'admin';
  let maxWeek = SESSIONS_COUNT;
  (links || []).forEach(l => { if (l.week_number > maxWeek) maxWeek = l.week_number; });

  let html = '';
  for (let week = 1; week <= maxWeek; week++) {
    const link = linkMap[week];
    const dateRange = formatWeekDateRange(week);
    const meetUrl = link?.meet_url || '';

    if (isAdmin) {
      html += `
        <div class="week-item">
          <div class="week-header">
            <span class="week-badge">Semana ${week}</span>
            <span class="week-date">${dateRange}</span>
          </div>
          <div class="week-input-row">
            <input type="url" class="meet-input" id="meet-${week}"
                   placeholder="https://meet.google.com/..."
                   value="${escapeHtml(meetUrl)}">
            <button class="btn-primary" onclick="saveMeetLink(${week})">
              <i class="fas fa-save"></i> Guardar
            </button>
          </div>
        </div>
      `;
    } else {
      html += `
        <div class="week-item ${meetUrl ? '' : 'is-empty'}">
          <div class="week-header">
            <span class="week-badge">Semana ${week}</span>
            <span class="week-date">${dateRange}</span>
          </div>
          ${meetUrl
            ? `<div class="week-link-actions">
                 <a href="${escapeHtml(meetUrl)}" target="_blank" rel="noopener" class="btn-primary">
                   <i class="fas fa-video"></i> Unirse a la clase
                 </a>
                 <button class="btn-outline" data-url="${escapeHtml(meetUrl)}"
                         onclick="copyMeetLink(this.dataset.url)">
                   <i class="fas fa-copy"></i> Copiar enlace
                 </button>
               </div>`
            : `<p class="week-empty">Aún no hay enlace publicado para esta semana.</p>`
          }
        </div>
      `;
    }
  }
  list.innerHTML = html;
}

/* --- Guardar enlace (admin) — v10.6: usa UPSERT (no UPDATE) --- */
async function saveMeetLink(week) {
  if (!state.currentClassCourse) return;
  const { course, group } = state.currentClassCourse;
  const input = document.getElementById(`meet-${week}`);
  if (!input) return;
  const url = input.value.trim();

  if (url && !/^https?:\/\//i.test(url)) {
    showToast('Ingresa una URL válida (http o https).', 'error');
    return;
  }

  const { error } = await supabaseClient
    .from('class_links')
    .upsert({
      course_name: course,
      group_name: group,
      week_number: week,
      meet_url: url || null,
      updated_by: state.user.id,
      updated_at: new Date().toISOString()
    }, { onConflict: 'course_name,group_name,week_number' });

  if (error) {
    showToast('Error al guardar: ' + error.message, 'error');
    return;
  }
  showToast(`Semana ${week} ${url ? 'actualizada' : 'limpiada'}`, 'success');
}

/* --- Copiar enlace al portapapeles --- */
function copyMeetLink(url) {
  if (!url) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => {
      showToast('Enlace copiado al portapapeles', 'success');
    }).catch(() => {
      showToast('No se pudo copiar. Selecciona manualmente.', 'error');
    });
  } else {
    showToast('Tu navegador no permite copiar automáticamente.', 'info');
  }
}

/* =====================================================
   CREAR USUARIO
   ===================================================== */
function toggleRoleFields() {
  const role = document.getElementById('newRole').value;
  document.getElementById('studentGroupContainer').style.display = role === 'student' ? 'block' : 'none';
  document.getElementById('guardianSection').style.display = role === 'student' ? 'block' : 'none';
  document.getElementById('teacherCoursesContainer').style.display = role === 'teacher' ? 'block' : 'none';
  if (role === 'teacher' && document.getElementById('teacherCoursesList').innerHTML === '') addTeacherCourseRow();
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
      <option value="LUNES">Lunes</option><option value="MARTES">Martes</option>
      <option value="MIERCOLES">Miércoles</option><option value="JUEVES">Jueves</option>
      <option value="VIERNES">Viernes</option><option value="SABADO">Sábado</option>
      <option value="DOMINGO">Domingo</option>
    </select>
    <button type="button" onclick="this.parentElement.remove()" aria-label="Eliminar curso"><i class="fas fa-trash"></i></button>`;
  list.appendChild(row);
}
async function handleCreateUser(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]'), originalText = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...'; btn.disabled = true;
  try {
    const role = document.getElementById('newRole').value;
    const name = document.getElementById('newName').value.trim();
    const dob = document.getElementById('newDob').value;
    const email = document.getElementById('newEmail').value.trim();
    const phone = document.getElementById('newPhone').value.trim();
    const pass = document.getElementById('newPass').value;
    let group_assigned = '', coursesTaught = [], g1Name = '', g1Phone = '';
    if (role === 'student') {
      group_assigned = document.getElementById('newGroupStudent').value;
      g1Name = document.getElementById('newGuardian1Name').value.trim();
      g1Phone = document.getElementById('newGuardian1Phone').value.trim();
      if (!g1Name || !g1Phone) { showToast('El Apoderado 1 es obligatorio.', 'error'); return; }
    } else {
      document.querySelectorAll('.teacher-course-row').forEach(row => {
        const course = row.querySelector('.t-course').value;
        const group = row.querySelector('.t-group').value;
        const day = row.querySelector('.t-day').value;
        if (course) coursesTaught.push({ course, group, day });
      });
      if (coursesTaught.length === 0) { showToast('Asigna al menos un curso al docente.', 'error'); return; }
      group_assigned = coursesTaught.length === 1 ? coursesTaught[0].group : 'MIXTO';
    }
    const metadata = {
      full_name: name, role, group_assigned, birth_date: dob, phone,
      courses_taught: coursesTaught, guardian1_name: g1Name, guardian1_phone: g1Phone
    };
    const tempClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const { error: authError } = await tempClient.auth.signUp({ email, password: pass, options: { data: metadata } });
    if (authError) { showToast('Error: ' + authError.message, 'error'); return; }
    showToast('¡Usuario creado exitosamente!', 'success');
    e.target.reset(); clearFormDraft('createUserForm');
    document.getElementById('teacherCoursesList').innerHTML = '';
  } finally { btn.innerHTML = originalText; btn.disabled = false; }
}

/* =====================================================
   CUADERNOS
   ===================================================== */
async function renderNotebooks() {
  const grid = document.getElementById('notebooksGrid'); if (!grid) return;
  let notebooks = [];
  if (state.role === 'teacher') {
    notebooks = state.coursesTaught.map(c => ({ course: c.course, group: c.group, day: c.day }));
  } else {
    const studentCourses = COURSES_BY_GROUP[state.group] || [];
    notebooks = studentCourses.map(c => ({ course: c, group: SHARED_COURSES.includes(c) ? 'BOTH' : state.group }));
  }
  const descEl = document.getElementById('homeNotebooksDesc');
  if (descEl) descEl.innerHTML = `Accede a tus <strong>${notebooks.length}</strong> asignaturas, temas y materiales de estudio.`;
  grid.innerHTML = '<p class="empty-msg">Cargando cuadernos...</p>';
  if (notebooks.length === 0) { grid.innerHTML = '<p class="empty-msg">El docente está preparando el próximo tema. Vuelve pronto.</p>'; return; }
  grid.innerHTML = '';
  for (const nb of notebooks) {
    const { count } = await supabaseClient.from('topics').select('id', { count: 'exact', head: true })
      .eq('course_name', nb.course).eq('group_name', nb.group);
    const seenCount = getSeenCount(nb.course, nb.group);
    const hasNew = (count || 0) > 0 && ((count || 0) > seenCount);
    const isShared = nb.group === 'BOTH', groupLabel = formatGroup(nb.group);
    const tagClass = isShared ? 'group-tag shared' : 'group-tag';
    grid.innerHTML += `<div class="notebook-card" data-course="${escapeHtml(nb.course)}" onclick="openCourseView('${nb.course.replace(/'/g, "\\'")}', '${nb.group}', 'general')">
      ${hasNew ? '<span class="badge-new">Nuevo</span>' : ''}
      <div class="notebook-icon"><i class="fas ${ICONS[nb.course] || 'fa-book'}"></i></div>
      <h3>${escapeHtml(nb.course)}</h3>
      <span class="${tagClass}">${groupLabel}</span>
      <div class="notebook-meta"><i class="fas fa-layer-group"></i> ${count || 0} tema(s)</div>
    </div>`;
  }
}
function filterNotebooks(e) {
  const q = e.target.value.toLowerCase().trim();
  document.querySelectorAll('#notebooksGrid .notebook-card').forEach(card => {
    const course = (card.dataset.course || '').toLowerCase();
    card.style.display = course.includes(q) ? '' : 'none';
  });
}

async function openCourseView(course, group, context = 'general') {
  state.currentCourse = { course, group };
  hideAdminViews();
  document.getElementById('dashboardHome').style.display = 'none';
  document.getElementById('courseView').style.display = 'block';
  document.getElementById('topicView').style.display = 'none';
  document.getElementById('attendanceView').style.display = 'none';
  document.getElementById('classCourseView').style.display = 'none';
  document.getElementById('courseDetailTitle').textContent = course;
  document.getElementById('courseDetailSubtitle').textContent = `${formatGroup(group)} · Ciclo Verano 2027`;
  const canEdit = state.role === 'admin' || state.role === 'teacher';
  document.getElementById('createTopicCard').style.display = canEdit ? 'block' : 'none';
  document.getElementById('openAttendanceBtn').style.display = canEdit ? 'inline-flex' : 'none';

  const teacherBanner = document.getElementById('teacherBanner');
  if (teacherBanner) {
    const t = TEACHERS.find(x => x.course === course);
    if (t) {
      const idx = TEACHERS.indexOf(t);
      teacherBanner.innerHTML = `<div class="teacher-banner-inner">
        <img src="${t.photo}" alt="${escapeHtml(t.name)}" onerror="this.onerror=null;this.src='${t.fallback}';this.classList.add('is-fallback')">
        <div><strong>Tu docente: ${escapeHtml(t.name)} (${escapeHtml(t.alias)})</strong><p><em>"${escapeHtml(t.welcome.substring(0, 150))}..."</em></p></div>
        <button class="btn-outline" onclick="openTeacherModal(${idx})">Ver perfil</button>
      </div>`;
      teacherBanner.style.display = 'block';
    } else teacherBanner.style.display = 'none';
  }

  const { count } = await supabaseClient.from('topics').select('id', { count: 'exact', head: true })
    .eq('course_name', course).eq('group_name', group);
  document.getElementById('topicSession').value = (count || 0) + 1;
  markSeen(course, group, count || 0);
  await loadTopics();
}
function closeCourseView() {
  state.currentCourse = null;
  document.getElementById('courseView').style.display = 'none';
  document.getElementById('dashboardHome').style.display = 'block';
  if (state.role === 'admin') adminShowCuadernos();
  else {
    document.getElementById('studentNotebooksView').style.display = 'block';
    document.getElementById('studentHomeMenu').style.display = 'none';
    renderNotebooks();
  }
}

async function loadTopics() {
  const list = document.getElementById('topicsList');
  list.innerHTML = '<p class="empty-msg">Cargando temas...</p>';
  const { data: topics, error } = await supabaseClient.from('topics').select('*')
    .eq('course_name', state.currentCourse.course)
    .or(`group_name.eq.${state.currentCourse.group},group_name.eq.BOTH`)
    .order('session_number', { ascending: true });
  if (error || !topics || topics.length === 0) {
    list.innerHTML = '<p class="empty-msg">Aún no hay temas publicados. El docente los preparará pronto.</p>';
    return;
  }
  const canEdit = state.role === 'admin' || state.role === 'teacher';
  list.innerHTML = topics.map(t => `<div class="topic-card" onclick="openTopicView('${t.id}')">
    <div>
      <h4>Tema ${t.session_number}: ${escapeHtml(t.title)}</h4>
      <div class="topic-meta">
        <span><i class="fas fa-calendar"></i> ${t.session_date || 'Sin fecha'}</span>
        ${t.description ? `<span><i class="fas fa-align-left"></i> ${escapeHtml(t.description.substring(0, 60))}…</span>` : ''}
      </div>
    </div>
    ${canEdit ? `<div class="topic-actions" onclick="event.stopPropagation();"><button class="delete" onclick="deleteTopic('${t.id}')" aria-label="Eliminar tema"><i class="fas fa-trash"></i></button></div>` : ''}
  </div>`).join('');
}

async function handleCreateTopic(e) {
  e.preventDefault();
  const title = document.getElementById('topicTitle').value.trim();
  const session = parseInt(document.getElementById('topicSession').value, 10);
  const date = document.getElementById('topicDate').value;
  const desc = document.getElementById('topicDesc').value.trim();
  const { count } = await supabaseClient.from('topics').select('id', { count: 'exact', head: true })
    .eq('course_name', state.currentCourse.course).eq('group_name', state.currentCourse.group).eq('session_number', session);
  if (count > 0) { showToast('Ya existe un tema con este número de sesión en este curso.', 'error'); return; }
  const { error } = await supabaseClient.from('topics').insert([{
    course_name: state.currentCourse.course, group_name: state.currentCourse.group,
    title, session_number: session, session_date: date, description: desc, created_by: state.user.id
  }]);
  if (error) { showToast('Error al crear tema: ' + error.message, 'error'); return; }
  e.target.reset(); showToast('Tema creado exitosamente', 'success');
  document.getElementById('topicSession').value = session + 1;
  markSeen(state.currentCourse.course, state.currentCourse.group, session);
  loadTopics();
}

async function deleteTopic(id) {
  if (!confirm('¿Eliminar este tema y todos sus recursos permanentemente?')) return;
  await supabaseClient.from('materials').delete().eq('topic_id', id);
  const { error } = await supabaseClient.from('topics').delete().eq('id', id);
  if (error) { showToast('Error al eliminar tema: ' + error.message, 'error'); return; }
  showToast('Tema eliminado', 'info'); loadTopics();
}

/* =====================================================
   TEMA Y MATERIALES
   ===================================================== */
async function openTopicView(topicId) {
  const { data: t } = await supabaseClient.from('topics').select('*').eq('id', topicId).single();
  if (!t) return;
  state.currentTopic = t;
  document.getElementById('courseView').style.display = 'none';
  document.getElementById('topicView').style.display = 'block';
  document.getElementById('topicViewTitle').textContent = `Tema ${t.session_number}: ${t.title}`;
  document.getElementById('topicViewMeta').textContent =
    `Sesión del ${t.session_date || 'sin fecha'} · ${state.currentCourse.course} · ${formatGroup(state.currentCourse.group)}`;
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
  list.innerHTML = mats.map(m => {
    const isText = m.type === 'text', hasUrl = !!(m.file_url || m.content);
    return `<div class="material-item">
      <div class="material-info">
        <h6>${escapeHtml(m.title)}</h6>
        <div class="meta"><i class="fas ${typeIcon[m.type] || 'fa-file'}"></i> ${typeLabel[m.type] || escapeHtml(m.type)}</div>
        ${isText && m.content ? `<p style="margin-top:8px;color:var(--text-muted);font-size:.9rem;">${escapeHtml(m.content)}</p>` : ''}
      </div>
      <div class="material-actions">
        ${hasUrl && !isText ? `<a href="${escapeHtml(m.file_url)}" target="_blank" rel="noopener" aria-label="Abrir recurso"><i class="fas fa-external-link-alt"></i></a>` : ''}
        ${canEdit ? `<button class="delete" onclick="deleteMaterial('${m.id}', '${escapeHtml(m.file_url || '')}')" aria-label="Eliminar recurso"><i class="fas fa-trash"></i></button>` : ''}
      </div>
    </div>`;
  }).join('');
}

async function handleAddMaterial(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]'), originalText = btn.innerHTML;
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
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Subiendo...'; btn.disabled = true;
      progContainer.style.display = 'block'; progFill.style.width = '40%';
      const path = `${sanitizePath(state.currentCourse.group)}/${sanitizePath(state.currentCourse.course)}/${Date.now()}-${sanitizePath(file.name)}`;
      const { error: upErr } = await supabaseClient.storage.from('materials').upload(path, file);
      if (upErr) throw new Error('Error de Storage: ' + upErr.message);
      progFill.style.width = '70%';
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
    e.target.reset(); toggleMaterialFields(); loadMaterials();
    showToast('Recurso publicado exitosamente', 'success');
  } catch (err) { showToast(err.message, 'error'); } finally {
    setTimeout(() => {
      btn.innerHTML = originalText; btn.disabled = false;
      progContainer.style.display = 'none'; progFill.style.width = '0%';
    }, 800);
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
    showToast('Recurso eliminado', 'info'); loadMaterials();
  } catch (err) { showToast('Error al eliminar: ' + err.message, 'error'); }
}

/* =====================================================
   EXÁMENES
   ===================================================== */
async function renderStudentExams() {
  const list = document.getElementById('studentExamsList'), title = document.getElementById('examsViewTitle');
  if (!list) return;
  if (state.role !== 'student' || !['C','D'].includes(state.group)) {
    list.innerHTML = '<p class="empty-msg">Aún no hay exámenes publicados.</p>'; return;
  }
  if (title) title.textContent = `Exámenes — ${formatGroup(state.group)} · Ciclo Verano 2027`;
  list.innerHTML = '<p class="empty-msg">Cargando exámenes...</p>';
  const { data: exams, error } = await supabaseClient.from('exams').select('*')
    .eq('group_name', state.group).order('session_number', { ascending: true });
  if (error || !exams || exams.length === 0) {
    list.innerHTML = '<p class="empty-msg">Aún no hay exámenes publicados para tu grupo.</p>'; return;
  }
  list.innerHTML = exams.map(ex => `<div class="material-item">
    <div class="material-info">
      <h6><span class="exam-badge group-${ex.group_name.toLowerCase()}">${formatGroup(ex.group_name)}</span><span class="exam-badge session">Sesión ${ex.session_number}</span>${escapeHtml(ex.title)}</h6>
      <div class="meta"><i class="fas fa-calendar"></i> ${ex.exam_date || 'Sin fecha'}</div>
      ${ex.description ? `<p class="exam-desc">${escapeHtml(ex.description)}</p>` : ''}
    </div>
    <div class="exam-actions">
      ${ex.file_url ? `<a href="${escapeHtml(ex.file_url)}" target="_blank" rel="noopener" class="exam-link"><i class="fas fa-file-download"></i> Archivo</a>` : ''}
      ${ex.link_url ? `<a href="${escapeHtml(ex.link_url)}" target="_blank" rel="noopener" class="exam-link"><i class="fas fa-external-link-alt"></i> Enlace</a>` : ''}
    </div>
  </div>`).join('');
}
async function renderAdminExams() {
  const list = document.getElementById('adminExamsList'); if (!list) return;
  list.innerHTML = '<p class="empty-msg">Cargando exámenes...</p>';
  const { data: exams, error } = await supabaseClient.from('exams').select('*')
    .order('group_name', { ascending: true }).order('session_number', { ascending: true });
  if (error || !exams || exams.length === 0) {
    list.innerHTML = '<p class="empty-msg">Aún no hay exámenes publicados.</p>'; return;
  }
  list.innerHTML = exams.map(ex => `<div class="material-item">
    <div class="material-info">
      <h6><span class="exam-badge group-${ex.group_name.toLowerCase()}">${formatGroup(ex.group_name)}</span><span class="exam-badge session">Sesión ${ex.session_number}</span>${escapeHtml(ex.title)}</h6>
      <div class="meta"><i class="fas fa-calendar"></i> ${ex.exam_date || 'Sin fecha'}</div>
      ${ex.description ? `<p class="exam-desc">${escapeHtml(ex.description)}</p>` : ''}
    </div>
    <div class="exam-actions">
      ${ex.file_url ? `<a href="${escapeHtml(ex.file_url)}" target="_blank" rel="noopener" class="exam-link"><i class="fas fa-file-download"></i> Ver</a>` : ''}
      ${ex.link_url ? `<a href="${escapeHtml(ex.link_url)}" target="_blank" rel="noopener" class="exam-link"><i class="fas fa-external-link-alt"></i> Link</a>` : ''}
      <button class="delete" onclick="deleteExam('${ex.id}')" aria-label="Eliminar examen"><i class="fas fa-trash"></i></button>
    </div>
  </div>`).join('');
}
async function handleCreateExam(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]'), originalText = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Publicando...'; btn.disabled = true;
  try {
    const group = document.getElementById('examGroup').value;
    if (!['C','D'].includes(group)) { showToast('Selecciona un grupo válido (C o D).', 'error'); return; }
    const title = document.getElementById('examTitle').value.trim();
    const session = parseInt(document.getElementById('examSession').value, 10);
    const date = document.getElementById('examDate').value;
    const desc = document.getElementById('examDesc').value.trim();
    const linkUrl = document.getElementById('examUrl').value.trim() || null;
    const fileInput = document.getElementById('examFile');
    let file_url = null;
    if (fileInput.files && fileInput.files[0]) {
      const file = fileInput.files[0];
      if (file.size > 20 * 1024 * 1024) { showToast('El archivo excede los 20MB.', 'error'); return; }
      const path = `${group}/${Date.now()}-${sanitizePath(file.name)}`;
      const { error: upErr } = await supabaseClient.storage.from('exams').upload(path, file);
      if (upErr) throw new Error('Error de Storage: ' + upErr.message);
      const { data: urlData } = supabaseClient.storage.from('exams').getPublicUrl(path);
      file_url = urlData.publicUrl;
    }
    const { error } = await supabaseClient.from('exams').insert([{
      group_name: group, title, session_number: session, exam_date: date,
      description: desc, file_url, link_url: linkUrl, created_by: state.user.id
    }]);
    if (error) throw new Error('Error de Base de Datos: ' + error.message);
    showToast('Examen publicado exitosamente', 'success');
    e.target.reset(); renderAdminExams();
  } catch (err) { showToast(err.message, 'error'); } finally { btn.innerHTML = originalText; btn.disabled = false; }
}
async function deleteExam(id) {
  if (!confirm('¿Eliminar este examen permanentemente?')) return;
  try {
    const { data: rec } = await supabaseClient.from('exams').select('file_url').eq('id', id).single();
    if (rec?.file_url && rec.file_url.includes('/exams/')) {
      const filePath = decodeURIComponent(rec.file_url.split('/exams/')[1]);
      await supabaseClient.storage.from('exams').remove([filePath]);
    }
    const { error } = await supabaseClient.from('exams').delete().eq('id', id);
    if (error) throw new Error(error.message);
    showToast('Examen eliminado', 'info'); renderAdminExams();
  } catch (err) { showToast('Error al eliminar: ' + err.message, 'error'); }
}

/* =====================================================
   ASISTENCIA (v10.6: 3 estados — null → present → absent → null)
   ===================================================== */
async function openAttendanceView() {
  document.getElementById('courseView').style.display = 'none';
  document.getElementById('attendanceView').style.display = 'block';
  document.getElementById('attendanceTitle').textContent =
    `Asistencia — ${state.currentCourse.course} (${formatGroup(state.currentCourse.group)})`;
  const selector = document.getElementById('attendanceDaySelector'), select = document.getElementById('attendanceDaySelect');
  if (state.role === 'teacher') {
    selector.style.display = 'none';
    const match = state.coursesTaught.find(c => c.course === state.currentCourse.course);
    await renderAttendanceTable(match?.day || 'LUNES');
  } else {
    selector.style.display = 'block';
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
  if (!DAY_INDEX.hasOwnProperty(day)) { wrapper.innerHTML = '<p class="empty-msg">Día inválido.</p>'; return; }
  const dates = generateCycleDates(day);
  const sessionsToUpsert = dates.map(d => ({
    course_name: state.currentCourse.course, group_name: state.currentCourse.group,
    session_date: fmtDate(d), teacher_id: state.user.id
  }));
  await supabaseClient.from('attendance_sessions').upsert(sessionsToUpsert, { onConflict: 'course_name,group_name,session_date' });
  const { data: sessions } = await supabaseClient.from('attendance_sessions').select('*')
    .eq('course_name', state.currentCourse.course).eq('group_name', state.currentCourse.group)
    .in('session_date', dates.map(fmtDate)).order('session_date');
  if (!sessions || sessions.length === 0) { wrapper.innerHTML = '<p class="empty-msg">No se pudieron crear las sesiones.</p>'; return; }
  const targetGroups = state.currentCourse.group === 'BOTH' ? ['C', 'D'] : [state.currentCourse.group];
  const { data: students } = await supabaseClient.from('profiles').select('id, full_name')
    .eq('role', 'student').in('group_assigned', targetGroups).order('full_name');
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
      html += `<td><span class="dot ${cls}" data-session="${s.id}" data-student="${st.id}" onclick="toggleAttendance(this)" role="button" aria-label="Cambiar asistencia"></span></td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table>';
  wrapper.innerHTML = html;
}

/* Ciclo de 3 clics: sin marcar → presente → ausente → sin marcar (borra en DB) */
async function toggleAttendance(el) {
  const sessionId = el.dataset.session;
  const studentId = el.dataset.student;
  const currentState = el.classList.contains('present') ? 'present'
                     : el.classList.contains('absent') ? 'absent'
                     : null;
  const nextState = currentState === null ? 'present'
                  : currentState === 'present' ? 'absent'
                  : null;

  // UI optimista
  el.classList.remove('present', 'absent');
  if (nextState) el.classList.add(nextState);

  if (nextState === null) {
    const { error } = await supabaseClient.from('attendance_records')
      .delete().eq('session_id', sessionId).eq('student_id', studentId);
    if (error) {
      if (currentState) el.classList.add(currentState);
      showToast('No se pudo limpiar la asistencia. Reintenta.', 'error');
    }
  } else {
    const { error } = await supabaseClient.from('attendance_records')
      .upsert([{ session_id: sessionId, student_id: studentId, status: nextState }],
              { onConflict: 'session_id,student_id' });
    if (error) {
      el.classList.remove(nextState);
      if (currentState) el.classList.add(currentState);
      showToast('No se pudo guardar la asistencia. Reintenta.', 'error');
    }
  }
}

/* =====================================================
   AVATAR
   ===================================================== */
async function handleAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) { showToast('La foto es muy grande (máximo 2MB)', 'error'); return; }
  const path = `${state.user.id}/avatar.${file.name.split('.').pop()}`;
  const { error } = await supabaseClient.storage.from('avatars').upload(path, file, { upsert: true });
  if (error) { showToast('Error al subir foto: ' + error.message, 'error'); return; }
  const { data: urlData } = supabaseClient.storage.from('avatars').getPublicUrl(path);
  const { error: dbError } = await supabaseClient.from('profiles').update({ avatar_url: urlData.publicUrl }).eq('id', state.user.id);
  if (dbError) { showToast('Foto subida, pero no se pudo guardar en el perfil. Reintenta.', 'error'); return; }
  document.getElementById('avatarDisplay').innerHTML = `<img src="${urlData.publicUrl}?t=${Date.now()}" alt="avatar">`;
  showToast('Foto de perfil actualizada', 'success');
}

/* =====================================================
   MIS PAGOS
   ===================================================== */
function renderPayments() {
  const card = document.getElementById('paymentsCard');
  if (!card) return;
  if (state.role !== 'student') { card.style.display = 'none'; return; }
  card.style.display = 'block';
  card.innerHTML = `
    <div class="payment-info">
      <div class="payment-row"><span style="text-transform: uppercase;">Plan mensual (promo apertura)</span><strong>S/ 60.00</strong></div>
      <div class="payment-row"><span style="text-transform: uppercase;">Total Ciclo Verano 2027 (2 meses)</span><strong>S/ 120.00</strong></div>
      <div class="payment-row"><span>Precio regular mensual</span><strong>S/ 120.00</strong></div>
      <div class="payment-row"><span>Inicio de ciclo</span><strong>11 de enero 2027</strong></div>
      <div class="payment-row"><span>Duración</span><strong>2 meses</strong></div>
    </div>
    <p style="font-size:.85rem;color:var(--text-muted);margin-top:12px;">
      *El 50% de descuento es válido únicamente por el Ciclo Verano 2027.<br>
      Realiza tu pago por Yape o transferencia. Envía tu comprobante por WhatsApp para validarlo.
    </p>
    <a href="https://wa.me/51944565542?text=Hola%2C%20quiero%20confirmar%20mi%20pago%20del%20Ciclo%20Verano%202027."
       target="_blank" rel="noopener" class="btn-primary btn-full mt-3">
      <i class="fab fa-whatsapp"></i> Confirmar pago por WhatsApp
    </a>`;
}