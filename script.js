const arena = document.getElementById('arena');
const boss = document.getElementById('boss');
const bossBar = document.getElementById('boss-bar');
const playerBar = document.getElementById('player-bar');
const phaseTxt = document.getElementById('phase-txt');
const overlay = document.getElementById('overlay-msg');
const startBtn = document.getElementById('start-btn');
const shakeEl = document.getElementById('screen-shake');
const toast = document.getElementById('status-toast');
const fakeCursor = document.getElementById('cursor-fake');

let running = false;
let bossHP = 100, maxBossHP = 100;
let playerHP = 100, maxPlayerHP = 100;
let phase = 1;
let bx = 50, by = 40, bvx = 0.45, bvy = 0.32;
let projectiles = [];
let popups = [];
let shards = [];
let loops = [];
let cursorHijack = false;
let pointerX = innerWidth / 2, pointerY = innerHeight / 2;

const popupMsgs = [
  ['KERNEL PANIC', 'Stop clicking. It hurts my divs.'],
  ['MEMORY LEAK', 'Downloading 400GB of regrets...'],
  ['ERROR 418', 'I am a teapot. You are losing.'],
  ['FATAL EXCEPTION', 'Unexpected skill issue detected.'],
  ['ALERT.EXE', 'Close me or lose HP!']
];

function say(msg) {
  toast.textContent = msg;
  clearTimeout(say._t);
  say._t = setTimeout(() => { if (toast.textContent === msg) toast.textContent = ''; }, 1800);
}

function shake(intensity = 8, ms = 180) {
  const start = Date.now();
  const id = setInterval(() => {
    const elapsed = Date.now() - start;
    if (elapsed > ms) { shakeEl.style.transform = ''; clearInterval(id); return; }
    const dx = (Math.random() - 0.5) * intensity * 2;
    const dy = (Math.random() - 0.5) * intensity * 2;
    shakeEl.style.transform = `translate(${dx}px, ${dy}px)`;
  }, 25);
}

function updateHUD() {
  bossBar.style.width = Math.max(0, (bossHP / maxBossHP) * 100) + '%';
  playerBar.style.width = Math.max(0, (playerHP / maxPlayerHP) * 100) + '%';
  phaseTxt.textContent = `PHASE ${phase}`;
}

function damageBoss(amt) {
  if (!running) return;
  bossHP -= amt;
  shake(4, 90);
  boss.style.borderColor = '#fff';
  setTimeout(() => boss.style.borderColor = 'var(--red)', 80);

  if (bossHP <= 65 && phase === 1) {
    phase = 2;
    say('PHASE 2: ARENA HIJACK!');
    dragArena();
  }
  if (bossHP <= 30 && phase === 2) {
    phase = 3;
    say('PHASE 3: SYSTEM MELTDOWN!');
    cursorHijack = true;
    fakeCursor.style.display = 'block';
    document.body.style.cursor = 'none';
  }
  updateHUD();
  if (bossHP <= 0) endGame(true);
}

function damagePlayer(amt, reason) {
  if (!running) return;
  playerHP -= amt;
  shake(10, 200);
  if (reason) say(reason);
  updateHUD();
  if (playerHP <= 0) endGame(false);
}

boss.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  damageBoss(phase === 3 ? 2.8 : 3.5);
  bx = 12 + Math.random() * 76;
  by = 14 + Math.random() * 72;
  bvx = (Math.random() - 0.5) * (0.9 + phase * 0.35);
  bvy = (Math.random() - 0.5) * (0.9 + phase * 0.35);
});

function spawnPopup() {
  if (!running || popups.length >= (phase === 3 ? 5 : 3)) return;
  const [title, body] = popupMsgs[Math.floor(Math.random() * popupMsgs.length)];
  const el = document.createElement('div');
  el.className = 'popup';
  el.style.left = Math.max(10, Math.random() * (innerWidth - 240)) + 'px';
  el.style.top = Math.max(40, Math.random() * (innerHeight - 130)) + 'px';
  el.innerHTML = `
    <div class="popup-title"><span>${title}</span><button class="popup-close">X</button></div>
    <div class="popup-body">${body}</div>
  `;
  const closeBtn = el.querySelector('.popup-close');
  const obj = { el, timer: null };
  closeBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    clearInterval(obj.timer);
    el.remove();
    popups = popups.filter(p => p !== obj);
    damageBoss(2);
  });
  obj.timer = setInterval(() => {
    if (!running) return;
    damagePlayer(2.5, 'POPUP DRAIN!');
  }, 1500);
  document.body.appendChild(el);
  popups.push(obj);
}

function spawnShard() {
  if (!running || shards.length >= 2) return;
  const el = document.createElement('div');
  el.className = 'shard';
  el.textContent = 'FIX';
  el.style.left = (10 + Math.random() * 80) + '%';
  el.style.top = (10 + Math.random() * 80) + '%';
  el.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    damageBoss(8);
    playerHP = Math.min(maxPlayerHP, playerHP + 6);
    say('SHARD SHATTERED! -8 BOSS');
    el.remove();
    shards = shards.filter(s => s !== el);
    updateHUD();
  });
  arena.appendChild(el);
  shards.push(el);
  setTimeout(() => {
    if (shards.includes(el)) { el.remove(); shards = shards.filter(s => s !== el); }
  }, 3800);
}

function fireProjectile() {
  if (!running) return;
  const el = document.createElement('div');
  el.className = 'projectile';
  const rect = arena.getBoundingClientRect();
  const sx = (bx / 100) * rect.width;
  const sy = (by / 100) * rect.height;
  el.style.left = sx + 'px';
  el.style.top = sy + 'px';
  const angle = Math.random() * Math.PI * 2;
  const speed = 2.6 + phase * 1.1;
  const p = { el, x: sx, y: sy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
  arena.appendChild(el);
  projectiles.push(p);
}

function dragArena() {
  if (!running) return;
  const ox = 38 + Math.random() * 24;
  const oy = 38 + Math.random() * 24;
  const w = Math.min(92, 68 + Math.random() * 24);
  const h = Math.min(76, 52 + Math.random() * 24);
  arena.style.left = ox + '%';
  arena.style.top = oy + '%';
  arena.style.width = w + 'vw';
  arena.style.height = h + 'vh';
  if (phase === 3) {
    arena.style.transform = `translate(-50%, -50%) rotate(${(Math.random() - 0.5) * 6}deg)`;
  }
}

addEventListener('pointermove', (e) => {
  pointerX = e.clientX;
  pointerY = e.clientY;
  if (cursorHijack) {
    const wobX = Math.sin(Date.now() * 0.015) * 18;
    const wobY = Math.cos(Date.now() * 0.015) * 18;
    fakeCursor.style.left = (pointerX + wobX) + 'px';
    fakeCursor.style.top = (pointerY + wobY) + 'px';
  }
});

arena.addEventListener('pointerdown', (e) => {
  if (e.target === arena && running) {
    damagePlayer(2, 'MISCLICK!');
  }
});

function tick() {
  if (!running) return;
  bx += bvx; by += bvy;
  if (bx < 10 || bx > 90) bvx *= -1;
  if (by < 14 || by > 86) bvy *= -1;
  boss.style.left = bx + '%';
  boss.style.top = by + '%';

  const rect = arena.getBoundingClientRect();
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx; p.y += p.vy;
    p.el.style.left = p.x + 'px';
    p.el.style.top = p.y + 'px';

    const px = rect.left + p.x;
    const py = rect.top + p.y;
    if (Math.hypot(px - pointerX, py - pointerY) < 18) {
      damagePlayer(5, 'HIT BY GLITCH!');
      p.el.remove(); projectiles.splice(i, 1); continue;
    }
    if (p.x < -20 || p.x > rect.width + 20 || p.y < -20 || p.y > rect.height + 20) {
      p.el.remove(); projectiles.splice(i, 1);
    }
  }
  requestAnimationFrame(tick);
}

function clearEntities() {
  popups.forEach(p => { clearInterval(p.timer); p.el.remove(); });
  popups = [];
  shards.forEach(s => s.remove());
  shards = [];
  projectiles.forEach(p => p.el.remove());
  projectiles = [];
  loops.forEach(clearInterval);
  loops = [];
  cursorHijack = false;
  fakeCursor.style.display = 'none';
  document.body.style.cursor = '';
  arena.style.left = '50%';
  arena.style.top = '50%';
  arena.style.transform = 'translate(-50%, -50%)';
}

function endGame(win) {
  running = false;
  clearEntities();
  overlay.style.display = 'flex';
  overlay.querySelector('h1').textContent = win ? '200: YOU WON' : '500: YOU CRASHED';
  overlay.querySelector('h1').style.color = win ? 'var(--cyan)' : 'var(--red)';
  overlay.querySelector('p').textContent = win
    ? 'You reclaimed your browser from the 404 entity.'
    : 'The UI won. Reboot and try again.';
  startBtn.textContent = 'REBOOT';
}

startBtn.addEventListener('click', () => {
  clearEntities();
  bossHP = maxBossHP; playerHP = maxPlayerHP; phase = 1;
  bx = 50; by = 40; bvx = 0.45; bvy = 0.32;
  running = true;
  overlay.style.display = 'none';
  updateHUD();
  say('FIGHT STARTED!');
  loops.push(setInterval(spawnPopup, 3200));
  loops.push(setInterval(spawnShard, 4200));
  loops.push(setInterval(fireProjectile, 850));
  loops.push(setInterval(() => { if (phase >= 2) dragArena(); }, 3400));
  requestAnimationFrame(tick);
});
