

/* 
   CURSOR
 */
const cursor = document.getElementById('cursor');
const ring   = document.getElementById('cursor-ring');
let mx = 0, my = 0, rx = 0, ry = 0;

document.addEventListener('mousemove', e => {
  mx = e.clientX; my = e.clientY;
  cursor.style.left = mx + 'px';
  cursor.style.top  = my + 'px';
});
(function lerpRing() {
  rx += (mx - rx) * 0.08;
  ry += (my - ry) * 0.08;
  ring.style.left = rx + 'px';
  ring.style.top  = ry + 'px';
  requestAnimationFrame(lerpRing);
})();

document.querySelectorAll('a,button,.mood-tile,.pillar,.pattern-btn,.thought-chip').forEach(el => {
  el.addEventListener('mouseenter', () => document.body.classList.add('cursor-big'));
  el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-big'));
});

/* 
   PROGRESS + NAV
 */
const progressBar = document.getElementById('progress-bar');
const nav         = document.getElementById('nav');
window.addEventListener('scroll', () => {
  const pct = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight) * 100;
  progressBar.style.width = pct + '%';
  nav.classList.toggle('raised', window.scrollY > 50);
}, { passive: true });

/* 
   SCROLL REVEAL
\ */
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal,.reveal-fade,.reveal-up').forEach(el => io.observe(el));

/* 
   SMOOTH SCROLL
 */
function smoothTo(sel) {
  const el = document.querySelector(sel);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const h = a.getAttribute('href');
    if (h && h.length > 1) { e.preventDefault(); smoothTo(h); }
  });
});

/*   FLOATING PETALS
 */
(function initPetals() {
  const canvas = document.getElementById('petals');
  const ctx    = canvas.getContext('2d');
  let W, H;
  function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
  window.addEventListener('resize', resize); resize();

  const cols = [
    'rgba(168,191,173,.45)', 'rgba(200,194,220,.4)',
    'rgba(184,152,90,.32)',  'rgba(212,184,148,.38)',
    'rgba(107,140,114,.38)',
  ];
  class Petal {
    constructor(initial) {
      this.x     = Math.random() * W;
      this.y     = initial ? Math.random() * H : -20;
      this.size  = 3 + Math.random() * 5;
      this.vy    = 0.22 + Math.random() * 0.38;
      this.vx    = (Math.random() - 0.5) * 0.28;
      this.rot   = Math.random() * Math.PI * 2;
      this.rotV  = (Math.random() - 0.5) * 0.007;
      this.sway  = Math.random() * Math.PI * 2;
      this.swayV = 0.005 + Math.random() * 0.006;
      this.swayA = 0.35 + Math.random() * 0.5;
      this.col   = cols[Math.floor(Math.random() * cols.length)];
      this.alpha = 0.3 + Math.random() * 0.45;
    }
    update() {
      this.sway += this.swayV;
      this.x    += this.vx + Math.sin(this.sway) * this.swayA;
      this.y    += this.vy;
      this.rot  += this.rotV;
      if (this.y > H + 20) { this.y = -20; this.x = Math.random() * W; }
    }
    draw() {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rot);
      ctx.globalAlpha = this.alpha;
      ctx.beginPath();
      ctx.ellipse(0, 0, this.size * .45, this.size, 0, 0, Math.PI * 2);
      ctx.fillStyle = this.col;
      ctx.fill();
      ctx.restore();
    }
  }
  const petals = Array.from({ length: 36 }, (_, i) => new Petal(true));
  (function loop() {
    ctx.clearRect(0, 0, W, H);
    petals.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(loop);
  })();
})();

/* 
   HERO ORB idle labels
 */
const orbText = document.getElementById('orbText');
let orbIdle   = true;
const idleLabels = ['breathe', 'be here', 'return', 'rest'];
let labelIdx = 0;
setInterval(() => {
  if (!orbIdle) return;
  labelIdx = (labelIdx + 1) % idleLabels.length;
  orbText.style.opacity = '0';
  setTimeout(() => { orbText.textContent = idleLabels[labelIdx]; orbText.style.opacity = '1'; }, 600);
}, 5000);

/* 
   GUIDED BREATH TIMER
\ */
let breathRunning = false, cycles = 0;
let P = { inhale: 4, hold: 4, exhale: 4, holde: 4 };
const CIRC = 628;
const orbEl     = document.getElementById('orb');
const bcPhase   = document.getElementById('bcPhase');
const bcCount   = document.getElementById('bcCount');
const bcSub     = document.getElementById('bcSub');
const cycleEl   = document.getElementById('cycleCount');
const startBtn  = document.getElementById('breathStart');
const stopBtn   = document.getElementById('breathStop');
const bTrack    = document.getElementById('breathTrack');

const phases = [
  { label:'inhale', cls:'inhaling',   durKey:'inhale', cssVar:'--id'  },
  { label:'hold',   cls:'holding',    durKey:'hold',   cssVar:'--hd'  },
  { label:'exhale', cls:'exhaling',   durKey:'exhale', cssVar:'--ed'  },
  { label:'rest',   cls:'holding-ex', durKey:'holde',  cssVar:'--hed' },
];
let stopFlag = false;

document.querySelectorAll('.pattern-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.pattern-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    P = { inhale: +btn.dataset.inhale, hold: +btn.dataset.hold, exhale: +btn.dataset.exhale, holde: +btn.dataset.holde };
    if (breathRunning) { stopBreath(); setTimeout(startBreath, 400); }
  });
});

function runPhase(idx) {
  if (stopFlag) return;
  const ph  = phases[idx];
  const dur = P[ph.durKey];
  if (dur === 0) {
    const next = (idx + 1) % 4;
    if (next === 0) { cycles++; cycleEl.textContent = cycles + (cycles === 1 ? ' cycle' : ' cycles'); }
    runPhase(next); return;
  }
  bcPhase.textContent = ph.label;
  bcSub.textContent   = 'seconds';
  orbText.textContent = ph.label;
  orbEl.className     = 'orb';
  void orbEl.offsetWidth;
  orbEl.style.setProperty(ph.cssVar, dur + 's');
  orbEl.classList.add(ph.cls);
  bTrack.style.strokeDashoffset = CIRC;
  const start = performance.now();
  const totalMs = dur * 1000;
  (function tick(now) {
    if (stopFlag) return;
    const elapsed = now - start;
    const frac    = Math.min(elapsed / totalMs, 1);
    bTrack.style.strokeDashoffset = CIRC - CIRC * frac;
    bcCount.textContent = Math.max(0, Math.ceil(dur - elapsed / 1000));
    if (frac < 1) { requestAnimationFrame(tick); }
    else {
      if (stopFlag) return;
      const next = (idx + 1) % 4;
      if (next === 0) { cycles++; cycleEl.textContent = cycles + (cycles === 1 ? ' cycle' : ' cycles'); }
      runPhase(next);
    }
  })(start);
}

function startBreath() {
  if (breathRunning) return;
  breathRunning = true; stopFlag = false; orbIdle = false;
  cycles = 0; cycleEl.textContent = '0 cycles';
  startBtn.style.opacity = '.4'; startBtn.style.pointerEvents = 'none';
  stopBtn.style.opacity  = '1';  stopBtn.style.pointerEvents  = 'all';
  runPhase(0);
}

function stopBreath() {
  breathRunning = false; stopFlag = true; orbIdle = true;
  orbEl.className = 'orb'; void orbEl.offsetWidth;
  orbText.textContent = 'breathe'; bcPhase.textContent = 'inhale';
  bcCount.textContent = P.inhale;  bcSub.textContent   = 'seconds';
  bTrack.style.strokeDashoffset = CIRC;
  startBtn.style.opacity = '1';  startBtn.style.pointerEvents = 'all';
  stopBtn.style.opacity  = '.4'; stopBtn.style.pointerEvents  = 'none';
}

/* 
   BUBBLE GARDEN
 */
const bubCanvas = document.getElementById('bubbleCanvas');
const bCtx      = bubCanvas.getContext('2d');
let   bubbles   = [];
let   popCount  = 0;
let   activeThought = null;
let   gardenRAF = null;
const popNumEl  = document.getElementById('popNum');
const gardenHint = document.getElementById('gardenHint');
const popAff    = document.getElementById('popAff');
const paText    = document.getElementById('paText');

const popAffirmations = [
  'It was never as heavy as it felt.',
  'You just created a little more space.',
  'Each release is a small act of courage.',
  'That thought does not define you.',
  'You are not your anxiety. You are the one watching it.',
  'Space is always available. You just made more of it.',
  'Letting go is a practice, not a destination.',
  'You are returning to yourself, one breath at a time.',
  'Nothing is permanent, not even this.',
  'The bubble has gone. You remain.',
];

const bubbleColours = [
  { fill: 'rgba(168,191,173,', stroke: 'rgba(107,140,114,' },
  { fill: 'rgba(200,194,220,', stroke: 'rgba(155,145,184,' },
  { fill: 'rgba(212,204,168,', stroke: 'rgba(184,152,90,'  },
  { fill: 'rgba(195,210,200,', stroke: 'rgba(107,140,114,' },
  { fill: 'rgba(220,214,230,', stroke: 'rgba(155,145,184,' },
];

function resizeBubCanvas() {
  const wrap = bubCanvas.parentElement;
  bubCanvas.width  = wrap.clientWidth;
  bubCanvas.height = 420;
}
window.addEventListener('resize', () => { resizeBubCanvas(); });
resizeBubCanvas();

class Bubble {
  constructor(x, y, thought) {
    this.x       = x;
    this.y       = y;
    this.r       = 0;
    this.targetR = 28 + Math.random() * 44;
    this.vx      = (Math.random() - 0.5) * 0.38;
    this.vy      = -(0.28 + Math.random() * 0.38);
    this.col     = bubbleColours[Math.floor(Math.random() * bubbleColours.length)];
    this.thought = thought || null;
    this.alpha   = 0;
    this.growing = true;
    this.popping = false;
    this.popProgress = 0;
    this.alive  = true;
    this.wobble = Math.random() * Math.PI * 2;
    this.wobbleV = 0.02 + Math.random() * 0.02;
    this.ripples = [];
  }
  update() {
    if (this.popping) {
      this.popProgress += 0.055;
      this.alpha = Math.max(0, 1 - this.popProgress);
      if (this.popProgress >= 1) this.alive = false;
      return;
    }
    if (this.growing) {
      this.r += (this.targetR - this.r) * 0.09;
      this.alpha = Math.min(1, this.alpha + 0.05);
      if (Math.abs(this.r - this.targetR) < 0.5) { this.r = this.targetR; this.growing = false; }
    }
    this.wobble += this.wobbleV;
    this.x += this.vx + Math.sin(this.wobble) * 0.18;
    this.y += this.vy;
    if (this.y < -this.r - 20) this.alive = false;
    this.ripples = this.ripples.filter(rp => rp.alpha > 0);
    this.ripples.forEach(rp => { rp.r += 1.8; rp.alpha -= 0.04; });
  }
  pop() {
    if (this.popping) return;
    this.popping = true;
    // spawn ripples
    for (let i = 0; i < 5; i++) {
      this.ripples.push({ r: this.r * 0.6, alpha: 0.7, x: this.x, y: this.y });
    }
    // play sound
    playPopSound(this.r);
  }
  draw(ctx) {
    if (!this.alive) return;
    // ripples
    this.ripples.forEach(rp => {
      ctx.save();
      ctx.globalAlpha = rp.alpha * this.alpha;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = this.col.stroke + '.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    });
    if (this.popping) {
      const scale = 1 + this.popProgress * 0.4;
      ctx.save();
      ctx.globalAlpha = this.alpha * 0.6;
      ctx.translate(this.x, this.y);
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.arc(0, 0, this.r, 0, Math.PI * 2);
      ctx.strokeStyle = this.col.stroke + '0.7)';
      ctx.lineWidth   = 1.5;
      ctx.stroke();
      ctx.restore();
      return;
    }
    const wobbleX = Math.sin(this.wobble) * (this.r * 0.04);
    ctx.save();
    ctx.globalAlpha = this.alpha;
    // Shadow glow
    ctx.shadowColor = this.col.stroke + '0.15)';
    ctx.shadowBlur  = 12;
    // Fill
    const grad = ctx.createRadialGradient(
      this.x - this.r * 0.28 + wobbleX, this.y - this.r * 0.28, this.r * 0.1,
      this.x, this.y, this.r
    );
    grad.addColorStop(0,   this.col.fill + '0.55)');
    grad.addColorStop(0.6, this.col.fill + '0.25)');
    grad.addColorStop(1,   this.col.fill + '0.08)');
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowBlur = 0;
    // Stroke
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.strokeStyle = this.col.stroke + '0.45)';
    ctx.lineWidth   = 1.2;
    ctx.stroke();
    // Highlight shine
    ctx.beginPath();
    ctx.ellipse(
      this.x - this.r * 0.28 + wobbleX, this.y - this.r * 0.28,
      this.r * 0.22, this.r * 0.13, -0.5, 0, Math.PI * 2
    );
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fill();
    // Thought label
    if (this.thought && this.r > 24) {
      ctx.font = `500 ${Math.max(10, this.r * 0.2)}px Inter, sans-serif`;
      ctx.fillStyle = this.col.stroke + '0.85)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.letterSpacing = '0.05em';
      ctx.fillText(this.thought, this.x, this.y);
    }
    ctx.restore();
  }
  contains(px, py) {
    return Math.hypot(px - this.x, py - this.y) < this.r;
  }
}

function bubbleLoop() {
  bCtx.clearRect(0, 0, bubCanvas.width, bubCanvas.height);
  bubbles.forEach(b => { b.update(); b.draw(bCtx); });
  bubbles = bubbles.filter(b => b.alive);
  gardenRAF = requestAnimationFrame(bubbleLoop);
}
bubbleLoop();

bubCanvas.addEventListener('click', e => {
  const rect  = bubCanvas.getBoundingClientRect();
  const scaleX = bubCanvas.width  / rect.width;
  const scaleY = bubCanvas.height / rect.height;
  const px = (e.clientX - rect.left) * scaleX;
  const py = (e.clientY - rect.top)  * scaleY;

  // Check if clicking existing bubble
  let popped = false;
  for (let i = bubbles.length - 1; i >= 0; i--) {
    if (!bubbles[i].popping && bubbles[i].contains(px, py)) {
      bubbles[i].pop();
      popCount++;
      popNumEl.textContent = popCount;
      showAffirmation();
      popped = true;
      break;
    }
  }
  // Otherwise spawn new
  if (!popped && bubbles.length < 60) {
    spawnBubble(px, py);
    // Dim hint after first interaction
    if (gardenHint) gardenHint.style.opacity = '0';
  }
});

bubCanvas.addEventListener('mousemove', e => {
  const rect  = bubCanvas.getBoundingClientRect();
  const scaleX = bubCanvas.width  / rect.width;
  const px = (e.clientX - rect.left) * scaleX;
  const py = (e.clientY - rect.top) * (bubCanvas.height / rect.height);
  let onBubble = bubbles.some(b => !b.popping && b.contains(px, py));
  bubCanvas.style.cursor = onBubble ? 'none' : 'none';
  if (onBubble) {
    cursor.style.width    = '28px';
    cursor.style.height   = '28px';
    cursor.style.background = 'rgba(155,145,184,.7)';
    ring.style.transform  = 'translate(-50%,-50%) scale(1.8)';
    ring.style.borderColor = 'rgba(155,145,184,.6)';
  } else {
    cursor.style.width    = '';
    cursor.style.height   = '';
    cursor.style.background = '';
    ring.style.transform  = '';
    ring.style.borderColor = '';
  }
});

function spawnBubble(x, y) {
  bubbles.push(new Bubble(x, y, activeThought));
}

function spawnBurst() {
  const count = 16 + Math.floor(Math.random() * 8);
  const w = bubCanvas.width; const h = bubCanvas.height;
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const x = 60 + Math.random() * (w - 120);
      const y = 60 + Math.random() * (h - 80);
      bubbles.push(new Bubble(x, y, null));
    }, i * 80);
  }
  if (gardenHint) gardenHint.style.opacity = '0';
}

function clearBubbles() {
  bubbles.forEach(b => { if (!b.popping) b.pop(); });
}

function attachThought(btn) {
  document.querySelectorAll('.thought-chip').forEach(c => c.classList.remove('active'));
  if (activeThought === btn.dataset.thought) {
    activeThought = null;
  } else {
    btn.classList.add('active');
    activeThought = btn.dataset.thought;
    // auto-spawn a bubble with this thought
    const w = bubCanvas.width; const h = bubCanvas.height;
    const x = w * 0.3 + Math.random() * w * 0.4;
    const y = h * 0.5 + Math.random() * h * 0.2;
    bubbles.push(new Bubble(x, y, activeThought));
    if (gardenHint) gardenHint.style.opacity = '0';
  }
}

let affirmTimer = null;
function showAffirmation() {
  const msg = popAffirmations[Math.floor(Math.random() * popAffirmations.length)];
  paText.textContent = msg;
  popAff.classList.add('show');
  clearTimeout(affirmTimer);
  affirmTimer = setTimeout(() => popAff.classList.remove('show'), 5000);
}

/* ── Soft pop sound via Web Audio ── */
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}
function playPopSound(radius) {
  try {
    const ctx  = getAudioCtx();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    const freq = 400 + (1 - radius / 80) * 500;
    osc.type   = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.6, ctx.currentTime + 0.04);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.25);
  } catch (e) {}
}

/* 
   MUSIC PLAYER
 */
const audio    = document.getElementById('ambientAudio');
const mpPlay   = document.getElementById('mpPlay');
const mpIconP  = document.getElementById('mpIconPlay');
const mpIconPa = document.getElementById('mpIconPause');
const mpFill   = document.getElementById('mpFill');
const mpThumb  = document.getElementById('mpThumb');
const mpTime   = document.getElementById('mpTime');
const mpVol    = document.getElementById('mpVol');
const mpWave   = document.getElementById('mpWaveform');

audio.volume = 0.45;
let musicPlaying = false;

function toggleMusic() {
  if (!musicPlaying) {
    audio.play().then(() => {
      musicPlaying = true;
      mpIconP.style.display  = 'none';
      mpIconPa.style.display = 'block';
      mpPlay.style.background = 'var(--gold)';
      mpWave.classList.add('playing');
    }).catch(() => {});
  } else {
    audio.pause();
    musicPlaying = false;
    mpIconP.style.display  = 'block';
    mpIconPa.style.display = 'none';
    mpPlay.style.background = 'var(--sage)';
    mpWave.classList.remove('playing');
  }
}

function setVol(v) { audio.volume = v; }

function seekAudio(e) {
  if (!audio.duration) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  audio.currentTime = frac * audio.duration;
}

audio.addEventListener('timeupdate', () => {
  if (!audio.duration) return;
  const frac = audio.currentTime / audio.duration;
  const pct  = (frac * 100).toFixed(1) + '%';
  mpFill.style.width  = pct;
  mpThumb.style.left  = pct;
  const m = Math.floor(audio.currentTime / 60);
  const s = Math.floor(audio.currentTime % 60).toString().padStart(2, '0');
  mpTime.textContent = m + ':' + s;
});

/* 
   MOOD CHECK-IN
 */
const moodMap = {
  tender:    'When you feel tender, the kindest practice is simply to sit. Try Equal Breath — 5 in, 5 out. Let your body be the teacher. Nothing needs to be resolved.',
  heavy:     'Heaviness asks to be carried with both hands. Try 4-7-8 breath: a long exhale loosens what the body has been holding. Even one cycle creates a little more space.',
  scattered: "Scatter is aliveness that hasn't found its centre yet. Box breathing was made for this: four equal sides, four equal pauses. A square of breath to come home to.",
  quiet:     "Quietness is a gift. Honour it with Coherent breathing — slow, even, unhurried. You don't need to arrive anywhere. You are already exactly where you should be.",
  hopeful:   'Hope is a kind of breath already taken. Honour it with the Equal pattern — balanced, open, ready. Let this feeling be held gently, not gripped.',
};

function selectMood(tile) {
  document.querySelectorAll('.mood-tile').forEach(t => t.classList.remove('selected'));
  tile.classList.add('selected');
  const resp = document.getElementById('moodResponse');
  const text = document.getElementById('mrSuggestion');
  text.textContent = moodMap[tile.dataset.mood] || '';
  resp.style.opacity = '0'; resp.style.pointerEvents = 'none';
  setTimeout(() => { resp.style.transition = 'opacity .8s ease'; resp.style.opacity = '1'; resp.style.pointerEvents = 'all'; }, 200);
}

/* 
   COUNTER ANIMATION
 */
const cio = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { animNum(e.target, +e.target.dataset.target); cio.unobserve(e.target); }
  });
}, { threshold: 0.5 });
document.querySelectorAll('.stat-num[data-target]').forEach(el => cio.observe(el));

function animNum(el, target) {
  const s = performance.now();
  (function t(now) {
    const frac = Math.min((now - s) / 1800, 1);
    const ease = 1 - Math.pow(1 - frac, 3);
    el.textContent = Math.round(ease * target);
    if (frac < 1) requestAnimationFrame(t); else el.textContent = target;
  })(s);
}

/* 
   SOFT RIPPLE ON CLICK
 */
document.addEventListener('click', e => {
  const r = document.createElement('div');
  Object.assign(r.style, {
    position:'fixed', left:e.clientX+'px', top:e.clientY+'px',
    width:'6px', height:'6px', borderRadius:'50%',
    background:'rgba(107,140,114,.5)', pointerEvents:'none', zIndex:'8000',
    transform:'translate(-50%,-50%) scale(1)', opacity:'1',
    transition:'transform .7s cubic-bezier(.16,1,.3,1),opacity .7s ease',
  });
  document.body.appendChild(r);
  requestAnimationFrame(() => { r.style.transform = 'translate(-50%,-50%) scale(7)'; r.style.opacity = '0'; });
  setTimeout(() => r.remove(), 800);
});
