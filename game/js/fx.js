// fx.js — feel: particle bursts on a full-screen canvas, floating
// damage numbers, screen shake, hit flashes and win confetti.
// All cosmetic; the engine has already decided what happened.

let canvas = null;
let ctx = null;
let particles = [];
let rafId = null;
let shakeEnabled = true;

export function initFx() {
  canvas = document.getElementById('fx-canvas');
  if (!canvas) return;
  ctx = canvas.getContext('2d');
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);
}

export function setShakeEnabled(on) {
  shakeEnabled = on;
}

function loop() {
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles = particles.filter((p) => p.life > 0);
  for (const p of particles) {
    p.life -= 1;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.vx *= 0.985;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    p.rot += p.vr;
    if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
    else if (p.shape === 'tri') {
      ctx.beginPath();
      ctx.moveTo(0, -p.size / 2);
      ctx.lineTo(p.size / 2, p.size / 2);
      ctx.lineTo(-p.size / 2, p.size / 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (particles.length > 0) rafId = requestAnimationFrame(loop);
  else {
    rafId = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

function kick() {
  if (!rafId && ctx) rafId = requestAnimationFrame(loop);
}

export function burst(x, y, { count = 26, colors = ['#ffd257', '#ff6a3d'], speed = 5, shape = 'circle', size = 7, gravity = 0.12 } = {}) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 1.6,
      gravity, color: colors[i % colors.length], shape,
      size: size * (0.5 + Math.random()),
      life: 34 + Math.random() * 30,
      maxLife: 64,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
    });
  }
  kick();
}

export function confettiRain() {
  const colors = ['#ff6a3d', '#3db8ff', '#57d977', '#c99aff', '#ffd257'];
  for (let i = 0; i < 160; i++) {
    particles.push({
      x: Math.random() * window.innerWidth,
      y: -20 - Math.random() * window.innerHeight * 0.4,
      vx: (Math.random() - 0.5) * 2,
      vy: 1.6 + Math.random() * 2.6,
      gravity: 0.015,
      color: colors[i % colors.length],
      shape: 'rect',
      size: 7 + Math.random() * 7,
      life: 150 + Math.random() * 90,
      maxLife: 240,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.22,
    });
  }
  kick();
}

export function emberDrift() {
  // Slow ambient embers behind the title screen.
  for (let i = 0; i < 40; i++) {
    particles.push({
      x: Math.random() * window.innerWidth,
      y: window.innerHeight + 10 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -(0.4 + Math.random() * 0.9),
      gravity: -0.002,
      color: ['#ffb347', '#ff6a3d', '#ffd257'][i % 3],
      shape: 'circle',
      size: 2.5 + Math.random() * 3.5,
      life: 260 + Math.random() * 160,
      maxLife: 420,
      rot: 0, vr: 0,
    });
  }
  kick();
}

// Floating combat text anchored to an element (damage numbers, +Guard…).
export function floatText(anchorEl, text, kind = 'damage') {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `float-text float-${kind}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 + (Math.random() - 0.5) * 46}px`;
  el.style.top = `${rect.top + rect.height * 0.28}px`;
  document.getElementById('float-layer').appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

export function shake(strength = 1) {
  if (!shakeEnabled) return;
  const app = document.getElementById('app');
  if (!app) return;
  app.classList.remove('shake-small', 'shake-big');
  void app.offsetWidth; // restart the animation
  app.classList.add(strength >= 2 ? 'shake-big' : 'shake-small');
}

export function flashEl(el, className = 'hit-flash') {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
  setTimeout(() => el.classList.remove(className), 450);
}

export function elementCenter(el) {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
