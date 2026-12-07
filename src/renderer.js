/**
 * Custom vector artifact renderer, cadence pump animator & confetti VFX
 * for Stone Paper Scissors Royale.
 */
import { MOVE_META } from './engine.js';

const ARTIFACT_SVGS = {
  stone: `
    <svg viewBox="0 0 120 120" class="artifact-svg" aria-hidden="true">
      <defs>
        <linearGradient id="st-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#7dd3fc"/>
          <stop offset="55%" stop-color="#0284c7"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
      </defs>
      <polygon points="34,20 82,16 102,48 92,90 48,104 18,76 22,42" fill="url(#st-g)" stroke="#bae6fd" stroke-width="3" stroke-linejoin="round"/>
      <polyline points="34,20 56,52 102,48" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2.5"/>
      <polyline points="56,52 48,104" fill="none" stroke="rgba(15,23,42,0.45)" stroke-width="2.5"/>
    </svg>`,
  paper: `
    <svg viewBox="0 0 120 120" class="artifact-svg" aria-hidden="true">
      <defs>
        <linearGradient id="pa-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#cbd5e1"/>
        </linearGradient>
      </defs>
      <path d="M26 18h48l22 22v62a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6z" fill="url(#pa-g)" stroke="#e2e8f0" stroke-width="2.5"/>
      <path d="M74 18v22h22" fill="#94a3b8" opacity="0.65"/>
      <line x1="34" y1="54" x2="82" y2="54" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/>
      <line x1="34" y1="69" x2="76" y2="69" stroke="#64748b" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="34" y1="84" x2="66" y2="84" stroke="#64748b" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`,
  scissors: `
    <svg viewBox="0 0 120 120" class="artifact-svg" aria-hidden="true">
      <defs>
        <linearGradient id="sc-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fda4af"/>
          <stop offset="55%" stop-color="#f43f5e"/>
          <stop offset="100%" stop-color="#881337"/>
        </linearGradient>
      </defs>
      <circle cx="34" cy="88" r="14" fill="none" stroke="url(#sc-g)" stroke-width="6"/>
      <circle cx="86" cy="88" r="14" fill="none" stroke="url(#sc-g)" stroke-width="6"/>
      <path d="M42 78L88 22l8 6-46 56z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>
      <path d="M78 78L32 22l-8 6 46 56z" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>
      <circle cx="60" cy="56" r="4.5" fill="#fbbf24"/>
    </svg>`,
  flame: `
    <svg viewBox="0 0 120 120" class="artifact-svg" aria-hidden="true">
      <defs>
        <linearGradient id="fl-g" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#dc2626"/>
          <stop offset="50%" stop-color="#f97316"/>
          <stop offset="100%" stop-color="#fde047"/>
        </linearGradient>
      </defs>
      <path d="M62 12c8 22 28 30 28 54a30 30 0 1 1-60 0c0-17 11-28 19-39 2 10 8 15 12 15-1-12 0-21 1-30z" fill="url(#fl-g)" stroke="#fed7aa" stroke-width="2.5"/>
      <path d="M61 52c4 10 13 15 13 26a13 13 0 1 1-26 0c0-9 6-16 13-26z" fill="#fef08a" opacity="0.88"/>
    </svg>`,
  wave: `
    <svg viewBox="0 0 120 120" class="artifact-svg" aria-hidden="true">
      <defs>
        <linearGradient id="wv-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#67e8f9"/>
          <stop offset="60%" stop-color="#06b6d4"/>
          <stop offset="100%" stop-color="#1d4ed8"/>
        </linearGradient>
      </defs>
      <path d="M18 76c0-28 22-48 48-48 16 0 28 8 28 20 0 9-9 14-18 10-7-3-8-10-14-10-12 0-18 11-16 21 2 10 12 13 28 11 10-1 22-4 28-8v18c-14 8-34 12-52 10-20-2-32-11-32-24z" fill="url(#wv-g)" stroke="#cffafe" stroke-width="2.5"/>
    </svg>`
};

export const IDLE_READY_SVG = `
  <svg viewBox="0 0 120 120" class="artifact-svg idle-sigil" aria-hidden="true">
    <circle cx="60" cy="60" r="38" fill="none" stroke="rgba(148,163,184,0.4)" stroke-width="3" stroke-dasharray="8 6"/>
    <circle cx="60" cy="60" r="18" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="2.5"/>
    <text x="60" y="66" text-anchor="middle" fill="#e2e8f0" font-size="22" font-weight="800">?</text>
  </svg>`;

export function getArtifactSvg(moveId) {
  return ARTIFACT_SVGS[moveId] || IDLE_READY_SVG;
}

export class ArenaRenderer {
  constructor(p1Stage, p2Stage, duelZone, calloutEl, confettiCanvas) {
    this.p1Stage = p1Stage;
    this.p2Stage = p2Stage;
    this.duelZone = duelZone;
    this.calloutEl = calloutEl;
    this.confettiCanvas = confettiCanvas;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  setIdle(p1Text = 'Ready', p2Text = 'Waiting') {
    this.p1Stage.innerHTML = `${IDLE_READY_SVG}<span class="fighter-move-label">${p1Text}</span>`;
    this.p2Stage.innerHTML = `${IDLE_READY_SVG}<span class="fighter-move-label">${p2Text}</span>`;
    this.p1Stage.className = 'fighter-stage glass-surface';
    this.p2Stage.className = 'fighter-stage glass-surface is-flipped';
  }

  async animateCadence(speedMode, onBeat) {
    if (this.reducedMotion || speedMode === 'instant') {
      return;
    }
    const beatMs = speedMode === 'fast' ? 120 : 230;
    const words = ['Stone…', 'Paper…', 'Scissors!'];
    this.p1Stage.innerHTML = `${ARTIFACT_SVGS.stone}<span class="fighter-move-label">Charging</span>`;
    this.p2Stage.innerHTML = `${ARTIFACT_SVGS.stone}<span class="fighter-move-label">Charging</span>`;

    for (let i = 0; i < 3; i++) {
      this.calloutEl.textContent = words[i];
      this.calloutEl.className = 'clash-callout is-active';
      this.p1Stage.classList.remove('pump');
      this.p2Stage.classList.remove('pump');
      void this.p1Stage.offsetWidth;
      this.p1Stage.classList.add('pump');
      this.p2Stage.classList.add('pump');
      if (onBeat) onBeat(i);
      await new Promise((r) => setTimeout(r, beatMs));
    }
  }

  revealClash(result) {
    const m1 = MOVE_META[result.p1];
    const m2 = MOVE_META[result.p2];
    this.p1Stage.innerHTML = `${getArtifactSvg(result.p1)}<span class="fighter-move-label">${m1.emoji} ${m1.name}</span>`;
    this.p2Stage.innerHTML = `${getArtifactSvg(result.p2)}<span class="fighter-move-label">${m2.emoji} ${m2.name}</span>`;

    this.p1Stage.className = 'fighter-stage glass-surface';
    this.p2Stage.className = 'fighter-stage glass-surface is-flipped';

    if (result.winner === 1) {
      this.p1Stage.classList.add('is-winner');
      this.p2Stage.classList.add('is-loser');
      this.calloutEl.textContent = result.surgedWin ? `⚡ 2× CRIT · ${result.text}` : `🏆 ${result.text}`;
      this.calloutEl.className = 'clash-callout is-win';
    } else if (result.winner === 2) {
      this.p2Stage.classList.add('is-winner');
      this.p1Stage.classList.add('is-loser');
      this.calloutEl.textContent = `💥 ${result.text}`;
      this.calloutEl.className = 'clash-callout is-loss';
      this.shakeArena();
    } else {
      this.p1Stage.classList.add('is-tie');
      this.p2Stage.classList.add('is-tie');
      this.calloutEl.textContent = result.shieldedLoss ? result.text : `🤝 ${result.text}`;
      this.calloutEl.className = 'clash-callout is-tie';
    }
  }

  shakeArena() {
    if (this.reducedMotion || !this.duelZone) return;
    this.duelZone.classList.remove('arena-shake');
    void this.duelZone.offsetWidth;
    this.duelZone.classList.add('arena-shake');
  }

  launchConfetti() {
    const canvas = this.confettiCanvas;
    if (!canvas || this.reducedMotion) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.hidden = false;

    const colors = ['#38bdf8', '#f43f5e', '#fbbf24', '#34d399', '#a78bfa'];
    const particles = Array.from({ length: 130 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 180,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 3 + Math.random() * 4.4,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.rot += p.vRot;
        if (p.y < canvas.height + 30) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      frame += 1;
      if (alive && frame < 220) requestAnimationFrame(tick);
      else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.hidden = true;
      }
    };
    requestAnimationFrame(tick);
  }
}
