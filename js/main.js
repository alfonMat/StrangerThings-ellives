// MENU MOBILE
const menuToggle = document.getElementById('menu-toggle');
const navList = document.getElementById('nav-list');
menuToggle.addEventListener('click', () => {
  const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!expanded));
  navList.style.display = expanded ? '' : 'flex';
  navList.style.flexDirection = 'column';
  navList.style.gap = '0.6rem';
});

// LIGHTBOX GALLERY
const gallery = document.getElementById('gallery');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const closeLightbox = document.getElementById('close-lightbox');

gallery.addEventListener('click', (e) => {
  const target = e.target;
  if (target.classList.contains('gallery-item')) {
    lightboxImg.src = target.src;
    lightbox.classList.remove('hidden');
    lightbox.setAttribute('aria-hidden','false');
  }
});
closeLightbox.addEventListener('click', () => {
  lightbox.classList.add('hidden');
  lightboxImg.src = '';
  lightbox.setAttribute('aria-hidden','true');
});
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) {
    lightbox.classList.add('hidden');
    lightboxImg.src = '';
    lightbox.setAttribute('aria-hidden','true');
  }
});

// LORE expand buttons
document.querySelectorAll('.toggle-more').forEach(btn => {
  btn.addEventListener('click', () => {
    const more = btn.nextElementSibling;
    const isHidden = more.classList.contains('hidden');
    more.classList.toggle('hidden');
    btn.setAttribute('aria-expanded', String(isHidden));
    btn.textContent = isHidden ? 'Leer menos' : 'Leer más';
  });
});

// COUNTDOWN
// Objetivo: 12 de enero de 2026 00:00:00 hora local
const targetDate = new Date(new Date().getFullYear() === 2026 ? '2026-01-12T00:00:00' : '2026-01-12T00:00:00');
const daysEl = document.getElementById('days');
const hoursEl = document.getElementById('hours');
const minutesEl = document.getElementById('minutes');
const secondsEl = document.getElementById('seconds');
const noteEl = document.getElementById('countdown-note');

function updateCountdown() {
  const now = new Date();
  const diff = targetDate - now;
  if (diff <= 0) {
    daysEl.textContent = '0';
    hoursEl.textContent = '00';
    minutesEl.textContent = '00';
    secondsEl.textContent = '00';
    noteEl.textContent = '¡La cuenta atrás ha terminado!';
    clearInterval(countdownInterval);
    // Acción opcional al terminar: mostrar modal o animación
    document.body.classList.add('countdown-finished');
    return;
  }
  const sec = Math.floor(diff / 1000);
  const days = Math.floor(sec / (3600 * 24));
  const hours = Math.floor((sec % (3600 * 24)) / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;

  daysEl.textContent = days;
  hoursEl.textContent = String(hours).padStart(2,'0');
  minutesEl.textContent = String(minutes).padStart(2,'0');
  secondsEl.textContent = String(seconds).padStart(2,'0');
}
updateCountdown();
const countdownInterval = setInterval(updateCountdown, 1000);

// BACKGROUND MUSIC with persistence and autoplay attempt
const audio = document.getElementById('bg-audio');
const btnMusic = document.getElementById('music-toggle');
const chkAuto = document.getElementById('music-autoplay');
const volRange = document.getElementById('music-volume');
const banner = document.getElementById('music-banner');

function setVolume(v){
  audio.volume = v;
  localStorage.setItem('st_music_volume', String(v));
}
volRange.addEventListener('input', (e) => setVolume(e.target.value));

// Start audio with user gesture
function startAudio() {
  // Resume AudioContext if suspended
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch(e){}
  audio.play().then(()=> {
    btnMusic.textContent = '⏸ Pausar música';
    btnMusic.setAttribute('aria-pressed','true');
    localStorage.setItem('st_music_allowed','1');
    localStorage.setItem('st_music_autoplay', chkAuto.checked ? '1' : '0');
  }).catch(err=>{
    console.warn('Autoplay bloqueado', err);
  });
}
function stopAudio(){
  audio.pause();
  btnMusic.textContent = '▶ Escuchar música';
  btnMusic.setAttribute('aria-pressed','false');
}

btnMusic.addEventListener('click', () => {
  if (audio.paused) startAudio(); else stopAudio();
});

// Load saved settings
const savedAllowed = localStorage.getItem('st_music_allowed');
const savedAuto = localStorage.getItem('st_music_autoplay');
const savedVol = localStorage.getItem('st_music_volume');
if (savedVol !== null) {
  volRange.value = savedVol;
  audio.volume = Number(savedVol);
} else {
  audio.volume = Number(volRange.value);
}
if (savedAllowed === '1') {
  chkAuto.checked = savedAuto === '1';
  if (chkAuto.checked) {
    // Intentar reanudar; puede fallar si el navegador lo bloquea
    audio.play().then(()=> {
      btnMusic.textContent = '⏸ Pausar música';
      btnMusic.setAttribute('aria-pressed','true');
    }).catch(()=>{ /* queda el botón para que el usuario pulse */ });
  }
}

// Accessibility: keyboard shortcut M para pausar/reproducir
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'm') {
    if (audio.paused) startAudio(); else stopAudio();
  }
});
/* Feed interactivo de teorías con localStorage */
(function(){
  const STORAGE_KEY = 'st_theories_v1';
  const RATE_LIMIT_KEY = 'st_theory_rate';
  const MAX_LENGTH = 200;
  const MAX_PER_SESSION = 5;

  const input = document.getElementById('theory-input');
  const addBtn = document.getElementById('add-theory');
  const listEl = document.getElementById('theories-list');
  const sortSelect = document.getElementById('sort-select');
  const feedNote = document.getElementById('feed-note');

  // Estructura de ejemplo si no hay nada guardado
  const defaultTheories = [
    { id: genId(), text: 'El Upside Down es una capa temporal que se alimenta de recuerdos.', votes: 12, created: Date.now() - 86400000 },
    { id: genId(), text: 'Los símbolos en la ciudad son marcadores de anclaje usados por la Red.', votes: 7, created: Date.now() - 3600000 }
  ];

  // Carga inicial
  let theories = load();
  render();

  // Eventos
  addBtn.addEventListener('click', handleAdd);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAdd(); });
  sortSelect.addEventListener('change', render);

  // Helpers
  function genId(){ return 't_' + Math.random().toString(36).slice(2,9); }

  function load(){
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultTheories));
        return defaultTheories.slice();
      }
      return JSON.parse(raw);
    } catch(e){
      console.error('Error leyendo teorías:', e);
      return defaultTheories.slice();
    }
  }

  function save(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(theories));
  }

  function render(){
    // Ordenar
    const mode = sortSelect.value;
    let items = theories.slice();
    if (mode === 'top') items.sort((a,b) => b.votes - a.votes || b.created - a.created);
    else items.sort((a,b) => b.created - a.created);

    // Limpiar y renderizar
    listEl.innerHTML = '';
    if (items.length === 0) {
      listEl.innerHTML = '<li class="theory-item"><div class="theory-main"><p class="theory-text">No hay teorías aún. Sé el primero en añadir una.</p></div></li>';
      return;
    }

    items.forEach(t => {
      const li = document.createElement('li');
      li.className = 'theory-item';
      li.setAttribute('data-id', t.id);

      const main = document.createElement('div');
      main.className = 'theory-main';
      const p = document.createElement('p');
      p.className = 'theory-text';
      p.textContent = t.text;
      const meta = document.createElement('div');
      meta.className = 'theory-meta';
      const date = new Date(t.created);
      meta.textContent = `Añadida ${date.toLocaleString()}`;

      main.appendChild(p);
      main.appendChild(meta);

      const votes = document.createElement('div');
      votes.className = 'vote-controls';
      const up = document.createElement('button');
      up.className = 'vote-btn';
      up.setAttribute('aria-label','Votar a favor');
      up.textContent = '▲';
      const count = document.createElement('div');
      count.className = 'vote-count';
      count.textContent = t.votes;
      const down = document.createElement('button');
      down.className = 'vote-btn';
      down.setAttribute('aria-label','Votar en contra');
      down.textContent = '▼';

      // Eventos de voto
      up.addEventListener('click', () => handleVote(t.id, +1, count));
      down.addEventListener('click', () => handleVote(t.id, -1, count));

      votes.appendChild(up);
      votes.appendChild(count);
      votes.appendChild(down);

      li.appendChild(main);
      li.appendChild(votes);
      listEl.appendChild(li);
    });
  }

  function handleVote(id, delta, countEl){
    // Previene votos múltiples rápidos por sesión usando sessionStorage
    const key = `vote_${id}`;
    if (sessionStorage.getItem(key) === '1' && delta === +1) {
      flashTemporary('Ya votaste a favor en esta sesión.');
      return;
    }
    if (sessionStorage.getItem(key) === '-1' && delta === -1) {
      flashTemporary('Ya votaste en contra en esta sesión.');
      return;
    }

    const idx = theories.findIndex(t => t.id === id);
    if (idx === -1) return;
    theories[idx].votes = Math.max(-9999, theories[idx].votes + delta);
    save();
    countEl.textContent = theories[idx].votes;
    // Marcar en sessionStorage para evitar doble voto en la misma dirección
    sessionStorage.setItem(key, String(delta));
  }

  function handleAdd(){
    const text = (input.value || '').trim();
    if (!text) { flashTemporary('Escribe una teoría antes de añadir.'); return; }
    if (text.length > MAX_LENGTH) { flashTemporary(`Máximo ${MAX_LENGTH} caracteres.`); return; }

    // Rate limit simple: máximo MAX_PER_SESSION por sesión
    const addedThisSession = Number(sessionStorage.getItem(RATE_LIMIT_KEY) || '0');
    if (addedThisSession >= MAX_PER_SESSION) {
      flashTemporary('Has alcanzado el límite de teorías por sesión.');
      return;
    }

    // Evitar duplicados exactos
    const exists = theories.some(t => t.text.toLowerCase() === text.toLowerCase());
    if (exists) { flashTemporary('Esa teoría ya existe.'); return; }

    const newTheory = { id: genId(), text, votes: 0, created: Date.now() };
    theories.unshift(newTheory); // añadir al principio
    save();
    sessionStorage.setItem(RATE_LIMIT_KEY, String(addedThisSession + 1));
    input.value = '';
    render();
    flashTemporary('Teoría añadida. Gracias por contribuir.');
  }

  // Mensajes temporales (pequeño toast)
  function flashTemporary(msg, ms = 2200){
    const el = document.createElement('div');
    el.className = 'feed-toast';
    el.textContent = msg;
    el.style.position = 'fixed';
    el.style.bottom = '18px';
    el.style.left = '18px';
    el.style.background = 'rgba(0,0,0,0.8)';
    el.style.color = '#fff';
    el.style.padding = '8px 12px';
    el.style.borderRadius = '8px';
    el.style.zIndex = 1200;
    document.body.appendChild(el);
    setTimeout(()=> el.style.opacity = '0.01', ms - 300);
    setTimeout(()=> el.remove(), ms);
  }

})();
