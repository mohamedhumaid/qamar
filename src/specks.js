// Canvas particle field: sugar crystals, nut crumbs, seeds and threads drawn in code.
// Each speck has its own depth, drift, spin and shape; bursts outward on a world change.
const R = (a, b) => a + Math.random() * (b - a);

export class Specks {
  constructor(canvas, colors, reduced) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.colors = colors;
    this.reduced = reduced;
    this.running = true;
    this.px = 0; this.py = 0; this.tpx = 0; this.tpy = 0;
    this.resize();
    const count = window.innerWidth < 860 ? 70 : 150;
    this.p = Array.from({ length: count }, () => this.make());
    this.extra = [];
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.c.clientWidth; this.h = this.c.clientHeight;
    this.c.width = this.w * dpr; this.c.height = this.h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  make(x, y) {
    const z = R(0.2, 1);
    const shape = Math.random() < 0.12 ? 'thread' : Math.random() < 0.5 ? 'seed' : 'crumb';
    return {
      x: x ?? R(0, this.w), y: y ?? R(0, this.h), z,
      vx: R(-0.08, 0.08), vy: R(0.05, 0.3) * z,
      bx: 0, by: 0,
      r: R(0, Math.PI * 2), vr: R(-0.02, 0.02),
      size: R(1.6, 4.2) * (0.5 + z),
      shape, col: Math.floor(R(0, 3)), a: R(0.5, 0.95),
    };
  }

  setColors(c) { this.colors = c; }
  parallax(x, y) { this.tpx = x; this.tpy = y; }

  burst(colors) {
    const cx = this.w / 2, cy = this.h * 0.6;
    this.p.forEach((s) => {
      const dx = s.x - cx, dy = s.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const f = R(6, 16) * s.z;
      s.bx += (dx / d) * f; s.by += (dy / d) * f;
      s.vr += R(-0.2, 0.2);
    });
    setTimeout(() => { this.colors = colors; this.p.forEach((s) => { s.col = Math.floor(R(0, 3)); }); }, 350);
  }

  // small fall of crumbs from a point (used by the lift moment)
  drizzle(x, y, n) {
    for (let i = 0; i < n; i++) {
      const s = this.make(x + R(-30, 30), y + R(-10, 10));
      s.z = 1; s.vy = R(1.2, 2.6); s.vx = R(-0.4, 0.4); s.life = 140; s.shape = Math.random() < 0.5 ? 'seed' : 'crumb';
      this.extra.push(s);
    }
  }

  draw(s, ctx) {
    ctx.save();
    ctx.translate(s.x - this.px * 18 * s.z, s.y - this.py * 12 * s.z);
    ctx.rotate(s.r);
    ctx.globalAlpha = s.a * (s.life !== undefined ? Math.min(1, s.life / 40) : 1);
    ctx.fillStyle = this.colors[s.col];
    if (s.shape === 'seed') {
      ctx.beginPath(); ctx.ellipse(0, 0, s.size, s.size * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    } else if (s.shape === 'thread') {
      ctx.strokeStyle = this.colors[s.col]; ctx.lineWidth = Math.max(0.8, s.size * 0.3); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s.size * 2, 0); ctx.quadraticCurveTo(0, s.size, s.size * 2, 0); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-s.size * 0.6, -s.size * 0.4); ctx.lineTo(s.size * 0.5, -s.size * 0.6);
      ctx.lineTo(s.size * 0.7, s.size * 0.4); ctx.lineTo(-s.size * 0.4, s.size * 0.6); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  loop() {
    requestAnimationFrame(this.loop);
    if (!this.running) return;
    const ctx = this.ctx;
    this.px += (this.tpx - this.px) * 0.05; this.py += (this.tpy - this.py) * 0.05;
    ctx.clearRect(0, 0, this.w, this.h);
    const t = performance.now() * 0.001;
    for (const s of this.p) {
      if (!this.reduced) {
        s.x += s.vx + Math.sin(t * 0.6 + s.z * 10) * 0.12 * s.z + s.bx;
        s.y += s.vy + s.by;
        s.r += s.vr;
        s.bx *= 0.93; s.by *= 0.93; s.vr *= 0.995;
        if (Math.abs(s.vr) < 0.004) s.vr = 0.01 * Math.sign(s.vr || 1);
        if (s.y > this.h + 20) { s.y = -20; s.x = R(0, this.w); }
        if (s.y < -40) s.y = this.h + 20;
        if (s.x > this.w + 20) s.x = -20;
        if (s.x < -20) s.x = this.w + 20;
      }
      this.draw(s, ctx);
    }
    this.extra = this.extra.filter((s) => {
      s.x += s.vx; s.y += s.vy; s.vy += 0.03; s.r += 0.1; s.life -= 1;
      this.draw(s, ctx);
      return s.life > 0;
    });
  }
}
